package handlers

import (
	"cmp"
	"log"
	"net/http"
	"slices"
	"sync"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
)

const maxFriends = 20

// POST /api/friends/{nick}
func (h *Handler) AddFriend(w http.ResponseWriter, r *http.Request) {
	userID, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	friends, err := h.store.ListFriends(r.Context(), userID)
	if err != nil {
		log.Println("add friend: list:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}
	if len(friends) >= maxFriends {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "friends limit reached (20)"})
		return
	}

	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}

	if err := h.store.AddFriend(r.Context(), userID, p.ID, p.Nickname); err != nil {
		log.Println("add friend:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	// друга сразу ставим в трекер истории ELO
	if err := h.store.AddTracked(r.Context(), p.ID, p.Nickname); err != nil {
		log.Println("add friend: track:", err)
	}

	writeJSON(w, http.StatusCreated, map[string]string{"added": p.Nickname})
}

// DELETE /api/friends/{nick}
func (h *Handler) RemoveFriend(w http.ResponseWriter, r *http.Request) {
	userID, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	removed, err := h.store.RemoveFriend(r.Context(), userID, r.PathValue("nick"))
	if err != nil {
		log.Println("remove friend:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}
	if !removed {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "friend not found"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"removed": r.PathValue("nick")})
}

type rankEntry struct {
	Nickname string  `json:"nickname"`
	Value    float64 `json:"value"`
	// Adj — значение в лобби самого сильного из друзей (stats/compare.go). Места — по нему.
	// nil — показатель не зависит от уровня соперников (доля AWP, гранаты, рост ELO).
	Adj *float64 `json:"adj,omitempty"`
}

// GET /api/friends/leaderboard
func (h *Handler) FriendsLeaderboard(w http.ResponseWriter, r *http.Request) {
	userID, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	user, err := h.store.GetUserByID(r.Context(), userID)
	if err != nil {
		log.Println("leaderboard: user:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}
	friends, err := h.store.ListFriends(r.Context(), userID)
	if err != nil {
		log.Println("leaderboard: friends:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	nicks := []string{}
	if user.FaceitNickname != "" {
		nicks = append(nicks, user.FaceitNickname)
	}
	for _, f := range friends {
		nicks = append(nicks, f.Nickname)
	}
	if len(nicks) == 0 {
		writeJSON(w, http.StatusOK, map[string]any{"players": []PlayerResponse{}, "rankings": map[string][]rankEntry{}})
		return
	}

	// загружаем всех одновременно
	results := make([]PlayerResponse, len(nicks))
	errs := make([]error, len(nicks))
	var wg sync.WaitGroup
	for i, nick := range nicks {
		wg.Add(1)
		go func() {
			defer wg.Done()
			results[i], errs[i] = h.load(r.Context(), nick)
		}()
	}
	wg.Wait()

	players := []PlayerResponse{}
	for i := range results {
		if errs[i] != nil {
			log.Println("leaderboard: load:", errs[i])
			continue
		}
		players = append(players, results[i])
	}

	// Друзья бывают разного уровня, а FACEIT подбирает соперников по ELO: K/D 1.3 на 5 уровне
	// и K/D 1.0 на 9-м — не одно и то же. Поэтому K/D, первые дуэли и клатчи пересчитываем
	// в лобби самого сильного из друзей (как в сравнении) и места даём по пересчитанным значениям.
	ref := 0
	for _, p := range players {
		ref = max(ref, p.Elo)
	}
	// adjust — как пересчитать показатель в лобби ref; nil — не пересчитывать.
	type adjust func(v float64, elo, ref int) float64

	sortEntries := func(entries []rankEntry) {
		key := func(e rankEntry) float64 {
			if e.Adj != nil {
				return *e.Adj
			}
			return e.Value
		}
		slices.SortStableFunc(entries, func(a, b rankEntry) int { return cmp.Compare(key(b), key(a)) })
	}
	entry := func(p PlayerResponse, v float64, adj adjust) rankEntry {
		e := rankEntry{Nickname: p.Nickname, Value: v}
		if adj != nil && p.Elo > 0 {
			a := adj(v, p.Elo, ref)
			e.Adj = &a
		}
		return e
	}

	rank := func(get func(faceit.PlayerStats) float64, adj adjust) []rankEntry {
		entries := make([]rankEntry, 0, len(players))
		for _, p := range players {
			entries = append(entries, entry(p, get(p.Stats), adj))
		}
		sortEntries(entries)
		return entries
	}

	// Рейтинг по форме за последние матчи. Игроки без формы (recent = null) в него не попадают.
	rankRecent := func(get func(stats.Form) float64, adj adjust) []rankEntry {
		entries := make([]rankEntry, 0, len(players))
		for _, p := range players {
			if p.Recent != nil {
				entries = append(entries, entry(p, get(*p.Recent), adj))
			}
		}
		sortEntries(entries)
		return entries
	}

	eloWeek, eloWeekFrom := h.eloGrowth(r, players)

	// Самый дорогой инвентарь — по последней проверке на сайте (из нашей базы; у Steam здесь не спрашиваем).
	// Кого ни разу не открывали — в рейтинге нет.
	inventory := []rankEntry{}
	var steamIDs []string
	for _, p := range players {
		if p.SteamID != "" {
			steamIDs = append(steamIDs, p.SteamID)
		}
	}
	if len(steamIDs) > 0 {
		values, err := h.store.LatestInventoryValues(r.Context(), steamIDs)
		if err != nil {
			log.Println("leaderboard: inventory:", err) // без этого рейтинга остальной ответ всё равно нужен
		}
		for _, p := range players {
			if v, ok := values[p.SteamID]; ok && p.SteamID != "" {
				inventory = append(inventory, rankEntry{Nickname: p.Nickname, Value: v.Value})
			}
		}
		sortEntries(inventory)
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"players": players,
		// С какой даты считается рост ELO; null — есть полные 7 дней истории.
		"elo_week_from": eloWeekFrom,
		"rankings": map[string][]rankEntry{
			"kd":             rank(func(s faceit.PlayerStats) float64 { return s.KD }, stats.InLobbyRatio),
			"entry_success":  rank(func(s faceit.PlayerStats) float64 { return s.EntrySuccess * 100 }, stats.InLobbyPercent),
			"sniper_rate":    rank(func(s faceit.PlayerStats) float64 { return s.SniperRate * 100 }, nil),
			"clutch_1v1":     rank(func(s faceit.PlayerStats) float64 { return s.Clutch1v1 * 100 }, stats.InLobbyPercent),
			"utility_damage": rank(func(s faceit.PlayerStats) float64 { return s.UtilityDmg }, nil),
			"kd_recent":      rankRecent(func(f stats.Form) float64 { return f.KD }, stats.InLobbyRatio),
			"elo_week":       eloWeek,
			"inventory":      inventory,
		},
	})
}

// eloGrowthPeriod — за какой срок считаем рост ELO.
const eloGrowthPeriod = 7 * 24 * time.Hour

// eloGrowth — рейтинг «кто больше всех вырос»: текущий ELO минус ELO неделю назад (из нашей истории).
// Вторым значением возвращает дату начала расчёта, если истории меньше недели (иначе nil).
// Если база не ответила — пишем в лог и отдаём пустой рейтинг: остальной ответ всё равно нужен.
func (h *Handler) eloGrowth(r *http.Request, players []PlayerResponse) ([]rankEntry, *time.Time) {
	entries := []rankEntry{}
	ids := make([]string, 0, len(players))
	for _, p := range players {
		ids = append(ids, p.PlayerID)
	}
	if len(ids) == 0 {
		return entries, nil
	}

	since := time.Now().Add(-eloGrowthPeriod)
	base, err := h.store.EloBaselines(r.Context(), ids, since)
	if err != nil {
		log.Println("leaderboard: elo baselines:", err)
		return entries, nil
	}

	var from *time.Time
	for _, p := range players {
		b, ok := base[p.PlayerID]
		if !ok || p.Elo == 0 {
			continue
		}
		entries = append(entries, rankEntry{Nickname: p.Nickname, Value: float64(p.Elo - b.Elo)})
		if from == nil || b.RecordedAt.Before(*from) {
			t := b.RecordedAt
			from = &t
		}
	}
	slices.SortFunc(entries, func(a, b rankEntry) int {
		return cmp.Compare(b.Value, a.Value)
	})
	// Полная неделя истории есть — дату не отдаём, хватит подписи «за 7 дней».
	if from != nil && !from.After(since) {
		from = nil
	}
	return entries, from
}
