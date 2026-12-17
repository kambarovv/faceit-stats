package handlers

import (
	"errors"
	"net/http"
	"strings"
	"sync"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
)

// maxTeamSize — в команде CS2 пять игроков.
const maxTeamSize = 5

// TeamPlayer — игрок в сравнении команд.
type TeamPlayer struct {
	Nickname string             `json:"nickname"`
	Country  string             `json:"country"`
	Avatar   string             `json:"avatar"`
	Level    int                `json:"level"`
	Elo      int                `json:"elo"`
	Role     string             `json:"role"`
	Strength int                `json:"strength"`
	Stats    faceit.PlayerStats `json:"stats"`
}

type TeamSide struct {
	Players []TeamPlayer      `json:"players"`
	Summary stats.TeamSummary `json:"summary"`
}

type TeamsResponse struct {
	A         TeamSide        `json:"a"`
	B         TeamSide        `json:"b"`
	WinChance float64         `json:"win_chance"` // шанс команды A, в процентах
	Maps      []stats.PickMap `json:"maps"`
}

// parseTeam — "a, b,,c" → [a b c]. Пустые убираем, одинаковые ники (без учёта регистра) — тоже.
func parseTeam(raw string) []string {
	var out []string
	seen := map[string]bool{}
	for _, n := range strings.Split(raw, ",") {
		n = strings.TrimSpace(n)
		if n == "" || seen[strings.ToLower(n)] {
			continue
		}
		seen[strings.ToLower(n)] = true
		out = append(out, n)
	}
	return out
}

// GET /api/teams?a=n1,n2,...&b=n1,n2,... — сравнение двух команд (1–5 игроков в каждой).
// Каждый игрок — 2 запроса к FACEIT (профиль и статистика), поэтому не больше prosParallel сразу.
func (h *Handler) Teams(w http.ResponseWriter, r *http.Request) {
	a, b := parseTeam(r.URL.Query().Get("a")), parseTeam(r.URL.Query().Get("b"))
	if len(a) == 0 || len(b) == 0 || len(a) > maxTeamSize || len(b) > maxTeamSize {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "1-5 players in each team"})
		return
	}

	nicks := append(append([]string{}, a...), b...)
	players := make([]TeamPlayer, len(nicks))
	maps := make([][]faceit.MapStats, len(nicks))
	errs := make([]error, len(nicks))

	sem := make(chan struct{}, prosParallel)
	var wg sync.WaitGroup
	for i, nick := range nicks {
		wg.Add(1)
		go func() {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()
			players[i], maps[i], errs[i] = h.teamPlayer(r, nick)
		}()
	}
	wg.Wait()

	// Не нашли игрока — говорим, какого именно: фронтенд подсветит это поле.
	for i, err := range errs {
		if err == nil {
			continue
		}
		if errors.Is(err, faceit.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "player not found", "nickname": nicks[i]})
			return
		}
		writeError(w, err)
		return
	}

	sideA := teamSide(players[:len(a)])
	sideB := teamSide(players[len(a):])
	writeJSON(w, http.StatusOK, TeamsResponse{
		A:         sideA,
		B:         sideB,
		WinChance: stats.WinChance(sideA.Summary.Strength, sideB.Summary.Strength),
		Maps:      stats.PickMaps(maps[:len(a)], maps[len(a):], nil),
	})
}

func (h *Handler) teamPlayer(r *http.Request, nick string) (TeamPlayer, []faceit.MapStats, error) {
	p, err := h.client.GetPlayer(r.Context(), nick)
	if err != nil {
		return TeamPlayer{}, nil, err
	}
	raw, err := h.client.GetStats(r.Context(), p.ID)
	if err != nil {
		return TeamPlayer{}, nil, err
	}
	ps := raw.Summary()
	elo := p.Games.CS2.Elo
	return TeamPlayer{
		Nickname: p.Nickname,
		Country:  p.Country,
		Avatar:   safeURL(p.Avatar),
		Level:    p.Games.CS2.Level,
		Elo:      elo,
		Role:     stats.MainRole(ps),
		Strength: stats.Strength(elo, ps.KD, ps.WinRate, ps.Matches),
		Stats:    ps,
	}, raw.Maps(), nil
}

func teamSide(players []TeamPlayer) TeamSide {
	members := make([]stats.TeamMember, len(players))
	for i, p := range players {
		members[i] = stats.TeamMember{
			Elo: p.Elo, Strength: p.Strength, KD: p.Stats.KD, ADR: p.Stats.ADR,
			HS: p.Stats.Headshots, WinRate: p.Stats.WinRate, Role: p.Role,
		}
	}
	return TeamSide{Players: players, Summary: stats.SummarizeTeam(members)}
}
