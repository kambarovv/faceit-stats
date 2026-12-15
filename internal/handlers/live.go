package handlers

import (
	"log"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"faceit-stats/internal/faceit"
)

// Виджет для стримеров: GET /api/player/{nick}/live?tz=300
// Страницу /overlay/<ник> стример вставляет в OBS, и она спрашивает этот адрес раз в минуту.
// tz — часовой пояс стримера в минутах от UTC: от него зависит, что такое «сегодня».

// liveTTL — виджет открыт часами, иногда у нескольких зрителей сразу. 30 секунд — ELO почти свежий,
// а к FACEIT идёт не больше 2 запросов в минуту на игрока.
const liveTTL = 30 * time.Second

// liveMaxEntries — сколько ответов держим в памяти, чтобы кэш не рос бесконечно.
const liveMaxEntries = 1000

// liveMatches — сколько последних матчей смотрим, чтобы посчитать «сегодня».
const liveMatches = 30

type liveCache struct {
	mu      sync.Mutex
	entries map[string]liveEntry
}

type liveEntry struct {
	data    LiveResponse
	expires time.Time
}

type LiveResponse struct {
	Nickname string     `json:"nickname"`
	Avatar   string     `json:"avatar"`
	Level    int        `json:"level"`
	Elo      int        `json:"elo"`
	Wins     int        `json:"wins"`   // побед сегодня
	Losses   int        `json:"losses"` // поражений сегодня
	Last     *LiveMatch `json:"last"`   // последний матч (любого дня); nil — матчей нет или не загрузились
}

type LiveMatch struct {
	Win      bool      `json:"win"`
	Map      string    `json:"map"`
	Score    string    `json:"score"`
	Kills    int       `json:"kills"`
	Deaths   int       `json:"deaths"`
	PlayedAt time.Time `json:"played_at"`
}

func (h *Handler) Live(w http.ResponseWriter, r *http.Request) {
	tz, _ := strconv.Atoi(r.URL.Query().Get("tz"))
	tz = min(max(tz, -12*60), 14*60)
	nick := r.PathValue("nick")

	key := strings.ToLower(nick) + ":" + strconv.Itoa(tz)
	h.live.mu.Lock()
	e, ok := h.live.entries[key]
	h.live.mu.Unlock()
	if ok && time.Now().Before(e.expires) {
		writeJSON(w, http.StatusOK, e.data)
		return
	}

	p, err := h.client.GetPlayer(r.Context(), nick)
	if err != nil {
		writeError(w, err)
		return
	}
	resp := LiveResponse{
		Nickname: p.Nickname,
		Avatar:   safeURL(p.Avatar),
		Level:    p.Games.CS2.Level,
		Elo:      p.Games.CS2.Elo,
	}
	// Матчи — дополнительная информация: не загрузились — ELO всё равно показываем.
	matches, err := h.client.GetRecentMatches(r.Context(), p.ID, liveMatches)
	if err != nil {
		log.Println("live: matches:", err)
	} else {
		resp.Wins, resp.Losses, resp.Last = today(matches, time.Now(), time.FixedZone("", tz*60))
	}

	h.live.mu.Lock()
	if len(h.live.entries) >= liveMaxEntries {
		h.live.entries = map[string]liveEntry{} // проще всего: начать заново
	}
	h.live.entries[key] = liveEntry{data: resp, expires: time.Now().Add(liveTTL)}
	h.live.mu.Unlock()
	writeJSON(w, http.StatusOK, resp)
}

// today считает победы и поражения за сегодня (в поясе loc) и берёт последний матч.
// matches — сначала самые новые, как отдаёт FACEIT.
func today(matches []faceit.Match, now time.Time, loc *time.Location) (wins, losses int, last *LiveMatch) {
	y, m, d := now.In(loc).Date()
	start := time.Date(y, m, d, 0, 0, 0, 0, loc)
	for _, mt := range matches {
		if !mt.PlayedAt.Before(start) {
			if mt.Result {
				wins++
			} else {
				losses++
			}
		}
	}
	if len(matches) > 0 {
		mt := matches[0]
		last = &LiveMatch{Win: mt.Result, Map: mt.Map, Score: mt.Score, Kills: mt.Kills, Deaths: mt.Deaths, PlayedAt: mt.PlayedAt}
	}
	return wins, losses, last
}
