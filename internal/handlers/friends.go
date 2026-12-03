package handlers

import (
	"cmp"
	"log"
	"net/http"
	"slices"
	"sync"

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

// GET /api/friends
func (h *Handler) ListFriends(w http.ResponseWriter, r *http.Request) {
	userID, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	friends, err := h.store.ListFriends(r.Context(), userID)
	if err != nil {
		log.Println("list friends:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"friends": friends})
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

	rank := func(get func(faceit.PlayerStats) float64) []rankEntry {
		entries := make([]rankEntry, 0, len(players))
		for _, p := range players {
			entries = append(entries, rankEntry{Nickname: p.Nickname, Value: get(p.Stats)})
		}
		slices.SortFunc(entries, func(a, b rankEntry) int {
			return cmp.Compare(b.Value, a.Value)
		})
		return entries
	}

	// Рейтинг по форме за последние матчи. Игроки без формы (recent = null) в него не попадают.
	rankRecent := func(get func(stats.Form) float64) []rankEntry {
		entries := make([]rankEntry, 0, len(players))
		for _, p := range players {
			if p.Recent != nil {
				entries = append(entries, rankEntry{Nickname: p.Nickname, Value: get(*p.Recent)})
			}
		}
		slices.SortFunc(entries, func(a, b rankEntry) int {
			return cmp.Compare(b.Value, a.Value)
		})
		return entries
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"players": players,
		"rankings": map[string][]rankEntry{
			"kd":            rank(func(s faceit.PlayerStats) float64 { return s.KD }),
			"adr":           rank(func(s faceit.PlayerStats) float64 { return s.ADR }),
			"entry_success": rank(func(s faceit.PlayerStats) float64 { return s.EntrySuccess * 100 }),
			"sniper_rate":   rank(func(s faceit.PlayerStats) float64 { return s.SniperRate * 100 }),
			"clutch_1v1":    rank(func(s faceit.PlayerStats) float64 { return s.Clutch1v1 * 100 }),
			"kd_recent":     rankRecent(func(f stats.Form) float64 { return f.KD }),
		},
	})
}
