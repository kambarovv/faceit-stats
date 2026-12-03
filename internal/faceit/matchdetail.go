package faceit

import (
	"context"
	"fmt"
	"net/url"
	"sort"
)

// MatchDetail — полная таблица матча: обе команды и все игроки.
type MatchDetail struct {
	ID     string      `json:"id"`
	Map    string      `json:"map"`
	Rounds int         `json:"rounds"`
	Teams  []MatchTeam `json:"teams"`
}

type MatchTeam struct {
	Name    string        `json:"name"`
	Score   int           `json:"score"`
	Win     bool          `json:"win"`
	Players []MatchPlayer `json:"players"`
}

type MatchPlayer struct {
	ID        string  `json:"id"`
	Nickname  string  `json:"nickname"`
	Kills     int     `json:"kills"`
	Deaths    int     `json:"deaths"`
	Assists   int     `json:"assists"`
	KD        float64 `json:"kd"`
	ADR       float64 `json:"adr"`
	Headshots float64 `json:"headshots"` // HS% за матч
	MVPs      int     `json:"mvps"`
}

type matchStatsResponse struct {
	Rounds []struct {
		RoundStats map[string]any `json:"round_stats"`
		Teams      []struct {
			TeamStats map[string]any `json:"team_stats"`
			Players   []struct {
				ID       string         `json:"player_id"`
				Nickname string         `json:"nickname"`
				Stats    map[string]any `json:"player_stats"`
			} `json:"players"`
		} `json:"teams"`
	} `json:"rounds"`
}

// GetMatchStats — таблица одного матча (/matches/{id}/stats).
// В матче «до двух побед» карт несколько; показываем первую — у FACEIT 5v5 это почти всегда одна карта.
func (c *Client) GetMatchStats(ctx context.Context, matchID string) (*MatchDetail, error) {
	var resp matchStatsResponse
	if err := c.get(ctx, "/matches/"+url.PathEscape(matchID)+"/stats", &resp); err != nil {
		return nil, fmt.Errorf("match %s: %w", matchID, err)
	}
	if len(resp.Rounds) == 0 {
		return nil, fmt.Errorf("match %s: %w", matchID, ErrNotFound)
	}

	r := resp.Rounds[0]
	str := func(m map[string]any, k string) string { v, _ := m[k].(string); return v }
	d := &MatchDetail{
		ID:     matchID,
		Map:    str(r.RoundStats, "Map"),
		Rounds: int(toFloat(r.RoundStats["Rounds"])),
	}
	for _, t := range r.Teams {
		team := MatchTeam{
			Name:  str(t.TeamStats, "Team"),
			Score: int(toFloat(t.TeamStats["Final Score"])),
			Win:   str(t.TeamStats, "Team Win") == "1",
		}
		for _, p := range t.Players {
			s := p.Stats
			team.Players = append(team.Players, MatchPlayer{
				ID:        p.ID,
				Nickname:  p.Nickname,
				Kills:     int(toFloat(s["Kills"])),
				Deaths:    int(toFloat(s["Deaths"])),
				Assists:   int(toFloat(s["Assists"])),
				KD:        toFloat(s["K/D Ratio"]),
				ADR:       toFloat(s["ADR"]),
				Headshots: toFloat(s["Headshots %"]),
				MVPs:      int(toFloat(s["MVPs"])),
			})
		}
		// Как на FACEIT: сверху тот, у кого больше убийств.
		sort.SliceStable(team.Players, func(i, j int) bool { return team.Players[i].Kills > team.Players[j].Kills })
		d.Teams = append(d.Teams, team)
	}
	return d, nil
}
