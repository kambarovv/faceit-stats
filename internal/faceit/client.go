package faceit

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"sync"
	"time"
)

const baseURL = "https://open.faceit.com/data/v4"

var ErrNotFound = errors.New("not found")

type Client struct {
	apiKey string
	base   string // адрес API; в тестах подменяется на локальный сервер
	http   *http.Client

	// Кэш последних матчей (см. matches.go). Профиль и ELO не кэшируются.
	mu         sync.Mutex
	matchCache map[string]cachedMatches
	inflight   map[string]*inflightCall
}

func NewClient(apiKey string) *Client {
	return &Client{
		apiKey:     apiKey,
		base:       baseURL,
		http:       &http.Client{Timeout: 10 * time.Second},
		matchCache: make(map[string]cachedMatches),
		inflight:   make(map[string]*inflightCall),
	}
}

// get делает запрос к FACEIT. ctx — «контекст» запроса: если пользователь закрыл
// страницу (или сервер останавливается), ctx отменяется и запрос к FACEIT прерывается.
func (c *Client) get(ctx context.Context, path string, out any) error {
	req, err := http.NewRequestWithContext(ctx, "GET", c.base+path, nil)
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
		return ErrNotFound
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
	Avatar   string `json:"avatar"`      // пустая строка, если аватарки нет
	URL      string `json:"faceit_url"`  // с шаблоном: https://www.faceit.com/{lang}/players/911
	Verified bool   `json:"verified"`    // галочка FACEIT: подтверждённый аккаунт (у про-игроков)
	SteamID  string `json:"steam_id_64"` // Steam ID64 — для инвентаря (пусто, если Steam не привязан)
	Games    struct {
		CS2 struct {
			Level int `json:"skill_level"`
			Elo   int `json:"faceit_elo"`
		} `json:"cs2"`
	} `json:"games"`
}

func (c *Client) GetPlayer(ctx context.Context, nickname string) (*Player, error) {
	var p Player
	path := "/players?game=cs2&nickname=" + url.QueryEscape(nickname)
	if err := c.get(ctx, path, &p); err != nil {
		return nil, fmt.Errorf("player %q: %w", nickname, err)
	}
	return &p, nil
}

type Stats struct {
	Lifetime map[string]any `json:"lifetime"`
	Segments []Segment      `json:"segments"`
}

// Segment — статистика по одной части игры. Нам нужны карты: type = "Map".
type Segment struct {
	Type  string         `json:"type"`
	Mode  string         `json:"mode"`
	Label string         `json:"label"` // название карты, например "Mirage"
	Stats map[string]any `json:"stats"`
}

func (c *Client) GetStats(ctx context.Context, playerID string) (*Stats, error) {
	var s Stats
	path := "/players/" + playerID + "/stats/cs2"
	if err := c.get(ctx, path, &s); err != nil {
		return nil, fmt.Errorf("stats: %w", err)
	}
	return &s, nil
}
