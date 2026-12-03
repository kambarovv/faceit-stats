package faceit

import (
	"context"
	"fmt"
	"net/url"
	"strconv"
)

// PlayerHit — один вариант в подсказках поиска.
type PlayerHit struct {
	Nickname string `json:"nickname"`
	Country  string `json:"country"`
	Avatar   string `json:"avatar"`
}

// SearchPlayers ищет игроков CS2 по началу ника (/search/players).
func (c *Client) SearchPlayers(ctx context.Context, query string, limit int) ([]PlayerHit, error) {
	var resp struct {
		Items []PlayerHit `json:"items"`
	}
	path := "/search/players?game=cs2&offset=0&limit=" + strconv.Itoa(limit) + "&nickname=" + url.QueryEscape(query)
	if err := c.get(ctx, path, &resp); err != nil {
		return nil, fmt.Errorf("search %q: %w", query, err)
	}
	return resp.Items, nil
}
