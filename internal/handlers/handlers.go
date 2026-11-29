package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"sync"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
	"faceit-stats/internal/storage"
)

type Handler struct {
	client *faceit.Client
	store  *storage.Storage
}

func New(client *faceit.Client, store *storage.Storage) *Handler {
	return &Handler{client: client, store: store}
}

type PlayerResponse struct {
	PlayerID string             `json:"player_id"`
	Nickname string             `json:"nickname"`
	Country  string             `json:"country"`
	Level    int                `json:"level"`
	Elo      int                `json:"elo"`
	Role     string             `json:"role"`
	Stats    faceit.PlayerStats `json:"stats"`
	Recent   *stats.Form        `json:"recent"` // nil → в JSON будет null
}

// recentLimit — сколько последних матчей берём для формы.
const recentLimit = 20

type CompareResponse struct {
	A    PlayerResponse `json:"a"`
	B    PlayerResponse `json:"b"`
	Rows []stats.Row    `json:"rows"`
	// RecentRows — сравнение за последние матчи; null, если у кого-то нет формы.
	RecentRows []stats.Row `json:"recent_rows"`
}

func (h *Handler) load(ctx context.Context, nickname string) (PlayerResponse, error) {
	p, err := h.client.GetPlayer(nickname)
	if err != nil {
		return PlayerResponse{}, err
	}
	raw, err := h.client.GetStats(p.ID)
	if err != nil {
		return PlayerResponse{}, err
	}
	ps := raw.Summary()

	// Форма за последние матчи — дополнительная информация.
	// Если FACEIT не отдал матчи, профиль всё равно показываем, recent = null.
	var recent *stats.Form
	matches, err := h.client.GetRecentMatches(p.ID, recentLimit)
	if err != nil {
		log.Println("recent matches:", err)
	} else {
		f := stats.RecentForm(matches)
		recent = &f
	}

	if err := h.store.SaveElo(ctx, p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
		log.Println("save elo:", err)
	}

	return PlayerResponse{
		PlayerID: p.ID,
		Nickname: p.Nickname,
		Country:  p.Country,
		Level:    p.Games.CS2.Level,
		Elo:      p.Games.CS2.Elo,
		Role:     stats.MainRole(ps),
		Stats:    ps,
		Recent:   recent,
	}, nil
}

// GET /api/player/{nick}
func (h *Handler) Player(w http.ResponseWriter, r *http.Request) {
	resp, err := h.load(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

// GET /api/player/{nick}/matches?limit=20
func (h *Handler) Matches(w http.ResponseWriter, r *http.Request) {
	limit := recentLimit
	if v := r.URL.Query().Get("limit"); v != "" {
		n, err := strconv.Atoi(v)
		if err != nil || n < 1 || n > faceit.MaxMatches {
			writeJSON(w, http.StatusBadRequest, map[string]string{
				"error": "limit must be a number from 1 to " + strconv.Itoa(faceit.MaxMatches),
			})
			return
		}
		limit = n
	}

	p, err := h.client.GetPlayer(r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	matches, err := h.client.GetRecentMatches(p.ID, limit)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"nickname": p.Nickname,
		"matches":  matches,
	})
}

// GET /api/player/{nick}/history
func (h *Handler) History(w http.ResponseWriter, r *http.Request) {
	nick := r.PathValue("nick")
	points, err := h.store.History(r.Context(), nick)
	if err != nil {
		log.Println("history:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "database error"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"nickname": nick,
		"history":  points,
	})
}

// GET /api/compare?a=nick1&b=nick2
func (h *Handler) Compare(w http.ResponseWriter, r *http.Request) {
	a := r.URL.Query().Get("a")
	b := r.URL.Query().Get("b")
	if a == "" || b == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "use ?a=nick1&b=nick2"})
		return
	}

	var wg sync.WaitGroup
	var respA, respB PlayerResponse
	var errA, errB error

	wg.Add(2)
	go func() {
		defer wg.Done()
		respA, errA = h.load(r.Context(), a)
	}()
	go func() {
		defer wg.Done()
		respB, errB = h.load(r.Context(), b)
	}()
	wg.Wait()

	if errA != nil {
		writeError(w, errA)
		return
	}
	if errB != nil {
		writeError(w, errB)
		return
	}

	resp := CompareResponse{
		A:    respA,
		B:    respB,
		Rows: stats.Compare(respA.Stats, respB.Stats),
	}
	if respA.Recent != nil && respB.Recent != nil {
		resp.RecentRows = stats.CompareForm(*respA.Recent, *respB.Recent)
	}
	writeJSON(w, http.StatusOK, resp)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, err error) {
	status := http.StatusBadGateway
	if errors.Is(err, faceit.ErrNotFound) {
		status = http.StatusNotFound
	}
	writeJSON(w, status, map[string]string{"error": err.Error()})
}

// POST /api/track/{nick}
func (h *Handler) Track(w http.ResponseWriter, r *http.Request) {
	p, err := h.client.GetPlayer(r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	if err := h.store.AddTracked(r.Context(), p.ID, p.Nickname); err != nil {
		log.Println("track:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "database error"})
		return
	}
	if err := h.store.SaveElo(r.Context(), p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
		log.Println("track: save elo:", err)
	}
	writeJSON(w, http.StatusCreated, map[string]string{"tracking": p.Nickname})
}
