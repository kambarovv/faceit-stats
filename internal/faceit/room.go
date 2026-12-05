package faceit

import (
	"context"
	"fmt"
)

// Room — комната матча: составы команд и пул карт для вето (/matches/{id}).
// Нужна для «Пика карт»: матч может ещё не начаться — составы и карты уже известны.
type Room struct {
	ID     string
	Status string // VOTING, CONFIGURING, READY, ONGOING, FINISHED, CANCELLED...
	Teams  map[string]RoomTeam
	Maps   []RoomMap // пул карт этого матча (может быть пустым — тогда берём все карты игроков)
	Picked []string  // уже выбранная карта (после вето)
}

type RoomTeam struct {
	Name    string       `json:"name"`
	Players []TeamPlayer `json:"players"`
}

type RoomMap struct {
	ID   string `json:"id"`   // de_mirage
	Name string `json:"name"` // Mirage
}

type roomResponse struct {
	MatchID string `json:"match_id"`
	Status  string `json:"status"`
	Teams   map[string]struct {
		Name   string `json:"name"`
		Roster []struct {
			PlayerID string `json:"player_id"`
			Nickname string `json:"nickname"`
			Avatar   string `json:"avatar"`
			Level    int    `json:"game_skill_level"`
		} `json:"roster"`
	} `json:"teams"`
	Voting struct {
		Map struct {
			Entities []struct {
				GameMapID string `json:"game_map_id"`
				Name      string `json:"name"`
			} `json:"entities"`
			Pick []string `json:"pick"`
		} `json:"map"`
	} `json:"voting"`
}

// GetRoom — комната матча по id. id заранее проверен (только буквы, цифры и «-»).
func (c *Client) GetRoom(ctx context.Context, matchID string) (*Room, error) {
	var resp roomResponse
	if err := c.get(ctx, "/matches/"+matchID, &resp); err != nil {
		return nil, fmt.Errorf("room %s: %w", matchID, err)
	}
	r := &Room{ID: resp.MatchID, Status: resp.Status, Teams: make(map[string]RoomTeam, 2), Picked: resp.Voting.Map.Pick}
	for side, t := range resp.Teams {
		team := RoomTeam{Name: t.Name}
		for _, p := range t.Roster {
			team.Players = append(team.Players, TeamPlayer{ID: p.PlayerID, Nickname: p.Nickname, Avatar: p.Avatar, Level: p.Level})
		}
		r.Teams[side] = team
	}
	for _, m := range resp.Voting.Map.Entities {
		r.Maps = append(r.Maps, RoomMap{ID: m.GameMapID, Name: m.Name})
	}
	return r, nil
}
