package handlers

import (
	"context"
	"log"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
)

// Тиммейты, «встречались ли», пик карт по матчу и ТОП по регионам.
// Всё — из официального Data API v4: история матчей, комната матча, рейтинг.

// GET /api/player/{nick}/teammates — с кем игрок играет и против кого (последние 100 матчей).
// Отдельно от профиля: это ещё один запрос к FACEIT, профиль не должен его ждать.
func (h *Handler) Teammates(w http.ResponseWriter, r *http.Request) {
	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	history, err := h.client.GetHistory(r.Context(), p.ID, faceit.HistoryLimit)
	if err != nil {
		writeError(w, err)
		return
	}
	t := stats.FindTeammates(history, p.ID)
	for _, list := range [][]stats.Mate{t.Mates, t.Opponents} {
		for i := range list {
			list[i].Avatar = safeURL(list[i].Avatar)
		}
	}
	if t.BestDuo != nil {
		t.BestDuo.Avatar = safeURL(t.BestDuo.Avatar)
	}
	writeJSON(w, http.StatusOK, t)
}

// GET /api/met?a=&b= — играли ли A и B вместе или друг против друга (в последних 100 матчах A).
func (h *Handler) Met(w http.ResponseWriter, r *http.Request) {
	a, b := r.URL.Query().Get("a"), r.URL.Query().Get("b")
	if a == "" || b == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "a and b are required"})
		return
	}
	pa, err := h.client.GetPlayer(r.Context(), a)
	if err != nil {
		writeError(w, err)
		return
	}
	pb, err := h.client.GetPlayer(r.Context(), b)
	if err != nil {
		writeError(w, err)
		return
	}
	history, err := h.client.GetHistory(r.Context(), pa.ID, faceit.HistoryLimit)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, stats.FindMet(history, pa.ID, pb.ID))
}

// roomIDPattern вынимает id матча из ссылки на комнату FACEIT:
// https://www.faceit.com/ru/cs2/room/1-0b3c...-.../scoreboard → 1-0b3c...
var roomIDPattern = regexp.MustCompile(`(?:room/)?(1-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})`)

// PickerPlayer — игрок в пике карт.
type PickerPlayer struct {
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Level    int    `json:"level"`
}

type PickerTeam struct {
	Name    string         `json:"name"`
	Players []PickerPlayer `json:"players"`
}

type PickerResponse struct {
	MatchID   string          `json:"match_id"`
	Status    string          `json:"status"`
	A         PickerTeam      `json:"a"`
	B         PickerTeam      `json:"b"`
	Maps      []stats.PickMap `json:"maps"`
	Picked    []string        `json:"picked"`     // карта уже выбрана (вето закончилось)
	MatchPool bool            `json:"match_pool"` // true — карты из пула матча; false — все карты игроков
}

// GET /api/picker?match=<ссылка или id> — винрейт обеих команд на картах матча.
// 1 запрос за комнатой + 10 за статистикой игроков (параллельно).
func (h *Handler) Picker(w http.ResponseWriter, r *http.Request) {
	m := roomIDPattern.FindStringSubmatch(r.URL.Query().Get("match"))
	if m == nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "bad match link"})
		return
	}
	room, err := h.client.GetRoom(r.Context(), m[1])
	if err != nil {
		writeError(w, err)
		return
	}
	sideA, sideB := room.Teams["faction1"], room.Teams["faction2"]
	if len(sideA.Players) == 0 || len(sideB.Players) == 0 {
		writeJSON(w, http.StatusUnprocessableEntity, map[string]string{"error": "teams not ready"})
		return
	}

	mapsA := h.playersMaps(r.Context(), sideA.Players)
	mapsB := h.playersMaps(r.Context(), sideB.Players)

	// Пока идёт вето, FACEIT отдаёт весь пул карт матча. После вето — часто только выбранную карту:
	// тогда сравниваем по всем картам, на которых играли игроки (pool = nil).
	var pool []string
	if len(room.Maps) >= 3 {
		for _, mp := range room.Maps {
			pool = append(pool, mp.Name)
		}
	}
	writeJSON(w, http.StatusOK, PickerResponse{
		MatchID:   room.ID,
		Status:    room.Status,
		A:         pickerTeam(sideA),
		B:         pickerTeam(sideB),
		Maps:      stats.PickMaps(mapsA, mapsB, pool),
		Picked:    room.Picked,
		MatchPool: pool != nil,
	})
}

// playersMaps — карты каждого игрока. Запросы к FACEIT идут параллельно: каждая горутина пишет
// в свою ячейку слайса, поэтому Mutex не нужен. Не загрузилась статистика игрока — считаем без него.
func (h *Handler) playersMaps(ctx context.Context, players []faceit.TeamPlayer) [][]faceit.MapStats {
	out := make([][]faceit.MapStats, len(players))
	var wg sync.WaitGroup
	for i, p := range players {
		wg.Add(1)
		go func() {
			defer wg.Done()
			st, err := h.client.GetStats(ctx, p.ID)
			if err != nil {
				log.Println("picker: stats:", err)
				return
			}
			out[i] = st.Maps()
		}()
	}
	wg.Wait()
	return out
}

func pickerTeam(t faceit.RoomTeam) PickerTeam {
	pt := PickerTeam{Name: t.Name, Players: make([]PickerPlayer, 0, len(t.Players))}
	for _, p := range t.Players {
		pt.Players = append(pt.Players, PickerPlayer{Nickname: p.Nickname, Avatar: safeURL(p.Avatar), Level: p.Level})
	}
	return pt
}

// Рейтинг меняется медленно, а страницу ТОП-100 открывают часто — держим ответ 10 минут.
// (Профиль, ELO и статистика игрока — по-прежнему всегда свежие.)
const rankingTTL = 10 * time.Minute

type rankingCache struct {
	mu      sync.Mutex
	entries map[string]rankingEntry
}

type rankingEntry struct {
	players []faceit.RankedPlayer
	expires time.Time
}

var countryPattern = regexp.MustCompile(`^[a-z]{2}$`)

// GET /api/top?region=EU&country=uz — первые 100 игроков региона (или страны в регионе).
func (h *Handler) Top(w http.ResponseWriter, r *http.Request) {
	region := strings.ToUpper(r.URL.Query().Get("region"))
	if region == "" {
		region = "EU"
	}
	country := strings.ToLower(r.URL.Query().Get("country"))
	if !slices.Contains(faceit.Regions, region) || (country != "" && !countryPattern.MatchString(country)) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "bad region or country"})
		return
	}

	key := region + ":" + country
	h.ranking.mu.Lock()
	e, ok := h.ranking.entries[key]
	h.ranking.mu.Unlock()
	if !ok || time.Now().After(e.expires) {
		players, err := h.client.GetRanking(r.Context(), region, country, 100)
		if err != nil {
			writeError(w, err)
			return
		}
		e = rankingEntry{players: players, expires: time.Now().Add(rankingTTL)}
		h.ranking.mu.Lock()
		h.ranking.entries[key] = e
		h.ranking.mu.Unlock()
	}
	writeJSON(w, http.StatusOK, map[string]any{"region": region, "country": country, "players": e.players})
}
