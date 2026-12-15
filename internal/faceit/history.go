package faceit

import (
	"context"
	"fmt"
	"strconv"
	"time"
)

// HistoryLimit — сколько матчей FACEIT отдаёт за один запрос истории (больше нельзя).
const HistoryLimit = 100

// TeamPlayer — игрок в составе команды матча.
type TeamPlayer struct {
	ID       string `json:"player_id"`
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Level    int    `json:"skill_level"`
}

// HistoryMatch — матч из истории игрока: кто играл в какой команде и кто выиграл.
// В отличие от Match (matches.go), здесь нет личной статистики, зато есть составы обеих команд.
type HistoryMatch struct {
	ID       string
	Finished time.Time
	Winner   string // "faction1" или "faction2"; "" — матч не закончен или отменён
	Teams    map[string][]TeamPlayer
}

type historyResponse struct {
	Items []struct {
		MatchID    string `json:"match_id"`
		Status     string `json:"status"`
		FinishedAt int64  `json:"finished_at"`
		Teams      map[string]struct {
			Players []TeamPlayer `json:"players"`
		} `json:"teams"`
		Results struct {
			Winner string `json:"winner"`
		} `json:"results"`
	} `json:"items"`
}

// GetHistory — последние матчи CS2 игрока (не больше HistoryLimit), сначала новые.
// /players/{id}/history — официальный эндпоинт Data API v4.
func (c *Client) GetHistory(ctx context.Context, playerID string, limit int) ([]HistoryMatch, error) {
	limit = min(max(limit, 1), HistoryLimit)
	var resp historyResponse
	path := "/players/" + playerID + "/history?game=cs2&offset=0&limit=" + strconv.Itoa(limit)
	if err := c.get(ctx, path, &resp); err != nil {
		return nil, fmt.Errorf("history %s: %w", playerID, err)
	}

	return convertHistory(resp), nil
}

// SideOf — в какой команде играл игрок ("" — его не было в матче).
func (m HistoryMatch) SideOf(playerID string) string {
	for side, players := range m.Teams {
		for _, p := range players {
			if p.ID == playerID {
				return side
			}
		}
	}
	return ""
}

// convertHistory — ответ FACEIT → наши HistoryMatch. Общая часть GetHistory и GetHistorySince.
func convertHistory(resp historyResponse) []HistoryMatch {
	out := make([]HistoryMatch, 0, len(resp.Items))
	for _, it := range resp.Items {
		if it.Status != "" && it.Status != "finished" {
			continue // отменённые и идущие сейчас матчи не считаем
		}
		m := HistoryMatch{
			ID:       it.MatchID,
			Finished: time.Unix(it.FinishedAt, 0),
			Winner:   it.Results.Winner,
			Teams:    make(map[string][]TeamPlayer, len(it.Teams)),
		}
		for side, team := range it.Teams {
			m.Teams[side] = team.Players
		}
		out = append(out, m)
	}
	return out
}
