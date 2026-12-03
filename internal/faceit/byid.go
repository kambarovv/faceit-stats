package faceit

import (
	"context"
	"fmt"
)

func (c *Client) GetPlayerByID(ctx context.Context, id string) (*Player, error) {
	var p Player
	if err := c.get(ctx, "/players/"+id, &p); err != nil {
		return nil, fmt.Errorf("player %s: %w", id, err)
	}
	return &p, nil
}
