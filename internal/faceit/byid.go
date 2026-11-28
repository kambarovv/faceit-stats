package faceit

import "fmt"

func (c *Client) GetPlayerByID(id string) (*Player, error) {
	var p Player
	if err := c.get("/players/"+id, &p); err != nil {
		return nil, fmt.Errorf("player %s: %w", id, err)
	}
	return &p, nil
}
