package faceit

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"time"
)

const baseURL = "https://open.faceit.com/data/v4"

type Client struct {
	apiKey string
	http   *http.Client
}

func NewClient(apiKey string) *Client {
	return &Client{
		apiKey: apiKey,
		http:   &http.Client{Timeout: 10 * time.Second},
	}
}

// get — общий запрос к FACEIT: отправить, проверить статус, разобрать JSON в out
func (c *Client) get(path string, out any) error {
	req, err := http.NewRequest("GET", baseURL+path, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return fmt.Errorf("not found")
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("faceit api error: status %d", resp.StatusCode)
	}

	return json.NewDecoder(resp.Body).Decode(out)
}

type Player struct {
	ID       string `json:"player_id"`
	Nickname string `json:"nickname"`
	Country  string `json:"country"`
	Games    struct {
		CS2 struct {
			Level int `json:"skill_level"`
			Elo   int `json:"faceit_elo"`
		} `json:"cs2"`
	} `json:"games"`
}

func (c *Client) GetPlayer(nickname string) (*Player, error) {
	var p Player
	path := "/players?game=cs2&nickname=" + url.QueryEscape(nickname)
	if err := c.get(path, &p); err != nil {
		return nil, fmt.Errorf("player %q: %w", nickname, err)
	}
	return &p, nil
}

type Stats struct {
	Lifetime map[string]any `json:"lifetime"`
}

func (c *Client) GetStats(playerID string) (*Stats, error) {
	var s Stats
	path := "/players/" + playerID + "/stats/cs2"
	if err := c.get(path, &s); err != nil {
		return nil, fmt.Errorf("stats: %w", err)
	}
	return &s, nil
}
