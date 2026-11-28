package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"sync"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
)

type Handler struct {
	client *faceit.Client
}

func New(client *faceit.Client) *Handler {
	return &Handler{client: client}
}

type PlayerResponse struct {
	Nickname string             `json:"nickname"`
	Country  string             `json:"country"`
	Level    int                `json:"level"`
	Elo      int                `json:"elo"`
	Role     string             `json:"role"`
	Stats    faceit.PlayerStats `json:"stats"`
}

type CompareResponse struct {
	A    PlayerResponse `json:"a"`
	B    PlayerResponse `json:"b"`
	Rows []stats.Row    `json:"rows"`
}

func (h *Handler) load(nickname string) (PlayerResponse, error) {
	p, err := h.client.GetPlayer(nickname)
	if err != nil {
		return PlayerResponse{}, err
	}
	raw, err := h.client.GetStats(p.ID)
	if err != nil {
		return PlayerResponse{}, err
	}
	ps := raw.Summary()
	return PlayerResponse{
		Nickname: p.Nickname,
		Country:  p.Country,
		Level:    p.Games.CS2.Level,
		Elo:      p.Games.CS2.Elo,
		Role:     stats.MainRole(ps),
		Stats:    ps,
	}, nil
}

// GET /api/player/{nick}
func (h *Handler) Player(w http.ResponseWriter, r *http.Request) {
	nick := r.PathValue("nick")

	resp, err := h.load(nick)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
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
		respA, errA = h.load(a)
	}()
	go func() {
		defer wg.Done()
		respB, errB = h.load(b)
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

	writeJSON(w, http.StatusOK, CompareResponse{
		A:    respA,
		B:    respB,
		Rows: stats.Compare(respA.Stats, respB.Stats),
	})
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
