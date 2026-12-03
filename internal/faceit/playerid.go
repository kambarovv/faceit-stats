package faceit

import (
	"context"
	"time"
)

// idCacheTTL — сколько помним соответствие ник → id.
// id игрока не меняется, но ник можно сменить, и его может занять другой человек,
// поэтому храним не вечно.
const idCacheTTL = time.Hour

type cachedID struct {
	id      string
	expires time.Time
}

// PlayerID возвращает id игрока по нику. Нужен там, где ELO не важен
// (например, список матчей): так не тратим лишний запрос к FACEIT.
// Где нужен свежий ELO — вызывайте GetPlayer.
func (c *Client) PlayerID(ctx context.Context, nickname string) (string, error) {
	c.mu.Lock()
	e, ok := c.idCache[nickname]
	c.mu.Unlock()
	if ok && time.Now().Before(e.expires) {
		return e.id, nil
	}

	p, err := c.GetPlayer(ctx, nickname) // GetPlayer сам запомнит id
	if err != nil {
		return "", err
	}
	return p.ID, nil
}

func (c *Client) rememberID(nickname, id string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	now := time.Now()
	for k, e := range c.idCache {
		if now.After(e.expires) {
			delete(c.idCache, k)
		}
	}
	c.idCache[nickname] = cachedID{id: id, expires: now.Add(idCacheTTL)}
}
