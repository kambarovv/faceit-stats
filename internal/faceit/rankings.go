package faceit

import (
	"context"
	"fmt"
	"net/url"
	"strconv"
)

// Регионы рейтинга FACEIT (официальные коды Data API).
var Regions = []string{"EU", "NA", "SA", "SEA", "OCE"}

// RankedPlayer — строка рейтинга региона.
type RankedPlayer struct {
	Position int    `json:"position"`
	ID       string `json:"player_id"`
	Nickname string `json:"nickname"`
	Country  string `json:"country"`
	Level    int    `json:"skill_level"`
	Elo      int    `json:"faceit_elo"`
}

// rankingItem — строка рейтинга как её присылает FACEIT: уровень там в поле game_skill_level.
type rankingItem struct {
	RankedPlayer
	GameLevel int `json:"game_skill_level"`
}

// GetRanking — первые limit игроков региона по ELO (/rankings/games/cs2/regions/{region}).
// country — код страны ("uz"), пусто — весь регион.
func (c *Client) GetRanking(ctx context.Context, region, country string, limit int) ([]RankedPlayer, error) {
	limit = min(max(limit, 1), 100)
	var resp struct {
		Items []rankingItem `json:"items"`
	}
	path := "/rankings/games/cs2/regions/" + url.PathEscape(region) + "?offset=0&limit=" + strconv.Itoa(limit)
	if country != "" {
		path += "&country=" + url.QueryEscape(country)
	}
	if err := c.get(ctx, path, &resp); err != nil {
		return nil, fmt.Errorf("ranking %s %s: %w", region, country, err)
	}
	out := make([]RankedPlayer, 0, len(resp.Items))
	for _, it := range resp.Items {
		if it.Level == 0 {
			it.Level = it.GameLevel
		}
		out = append(out, it.RankedPlayer)
	}
	return out, nil
}
