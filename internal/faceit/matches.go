package faceit

import (
	"context"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
)

// MaxMatches — сколько матчей максимум можно запросить за раз.
const MaxMatches = 50

// matchCacheTTL — сколько живёт запись в кэше матчей.
const matchCacheTTL = 5 * time.Minute

type cachedMatches struct {
	matches []Match
	expires time.Time
}

// Match — один матч игрока (данные из /players/{id}/games/cs2/stats).
type Match struct {
	ID        string    `json:"id"`
	Map       string    `json:"map"`
	Result    bool      `json:"result"` // true — победа
	Score     string    `json:"score"`
	Kills     int       `json:"kills"`
	Deaths    int       `json:"deaths"`
	Assists   int       `json:"assists"`
	KD        float64   `json:"kd"`
	ADR       float64   `json:"adr"`
	Headshots float64   `json:"headshots"`
	Damage    int       `json:"damage"` // урон за матч — для ADR за несколько матчей
	Rounds    int       `json:"rounds"`
	PlayedAt  time.Time `json:"played_at"`
}

type matchesResponse struct {
	Items []struct {
		Stats map[string]any `json:"stats"`
	} `json:"items"`
}

// GetRecentMatches возвращает последние матчи игрока, сначала самые новые.
// limit приводится к диапазону 1..MaxMatches.
// Ответ кэшируется на matchCacheTTL: повторный запрос того же игрока
// с тем же limit в течение 5 минут не идёт в FACEIT.
// Если такой же запрос уже выполняется (например, два друга открыли рейтинг
// одновременно), второй вызов не идёт в FACEIT, а ждёт результат первого.
func (c *Client) GetRecentMatches(ctx context.Context, playerID string, limit int) ([]Match, error) {
	limit = min(max(limit, 1), MaxMatches)
	key := playerID + ":" + strconv.Itoa(limit)

	c.mu.Lock()
	if m, ok := c.lookupMatchesLocked(key); ok {
		c.mu.Unlock()
		return m, nil
	}
	if call, ok := c.inflight[key]; ok {
		c.mu.Unlock()
		return c.waitMatches(ctx, call, playerID, limit)
	}
	call := &inflightCall{done: make(chan struct{})}
	c.inflight[key] = call
	c.mu.Unlock()

	call.matches, call.err = c.fetchMatches(ctx, playerID, limit)

	c.mu.Lock()
	delete(c.inflight, key)
	if call.err == nil { // ошибки не кэшируем — в следующий раз попробуем снова
		c.storeMatchesLocked(key, call.matches)
	}
	c.mu.Unlock()
	close(call.done) // закрытый канал «будит» всех, кто ждёт этот запрос

	return call.matches, call.err
}

// inflightCall — запрос в FACEIT, который сейчас выполняется.
type inflightCall struct {
	done    chan struct{} // закроется, когда запрос завершится
	matches []Match
	err     error
}

// waitMatches ждёт результат чужого запроса.
func (c *Client) waitMatches(ctx context.Context, call *inflightCall, playerID string, limit int) ([]Match, error) {
	// select ждёт то, что случится раньше: чужой запрос завершился или наш ctx отменён.
	select {
	case <-call.done:
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	// Чужой запрос отменили (тот пользователь закрыл страницу), а наш ещё нужен —
	// идём в FACEIT сами.
	if errors.Is(call.err, context.Canceled) && ctx.Err() == nil {
		return c.fetchMatches(ctx, playerID, limit)
	}
	return call.matches, call.err
}

// Функции с суффиксом Locked вызываются, когда c.mu уже захвачен.
func (c *Client) lookupMatchesLocked(key string) ([]Match, bool) {
	e, ok := c.matchCache[key]
	if !ok || time.Now().After(e.expires) {
		return nil, false
	}
	return e.matches, true
}

func (c *Client) storeMatchesLocked(key string, m []Match) {
	// Заодно выкидываем просроченные записи, чтобы map не рос бесконечно.
	now := time.Now()
	for k, e := range c.matchCache {
		if now.After(e.expires) {
			delete(c.matchCache, k)
		}
	}
	c.matchCache[key] = cachedMatches{matches: m, expires: now.Add(matchCacheTTL)}
}

func (c *Client) fetchMatches(ctx context.Context, playerID string, limit int) ([]Match, error) {
	var resp matchesResponse
	path := "/players/" + playerID + "/games/cs2/stats?limit=" + strconv.Itoa(limit)
	if err := c.get(ctx, path, &resp); err != nil {
		return nil, fmt.Errorf("matches: %w", err)
	}

	matches := make([]Match, 0, len(resp.Items))
	for _, it := range resp.Items {
		matches = append(matches, parseMatch(it.Stats))
	}
	return matches, nil
}

func parseMatch(s map[string]any) Match {
	str := func(key string) string {
		v, _ := s[key].(string)
		return v
	}
	return Match{
		ID:        str("Match Id"),
		Map:       str("Map"),
		Result:    str("Result") == "1",
		Score:     ourScore(str("Score"), str("Final Score")),
		Kills:     int(toFloat(s["Kills"])),
		Deaths:    int(toFloat(s["Deaths"])),
		Assists:   int(toFloat(s["Assists"])),
		KD:        toFloat(s["K/D Ratio"]),
		ADR:       toFloat(s["ADR"]),
		Headshots: toFloat(s["Headshots %"]),
		Damage:    int(toFloat(s["Damage"])),
		Rounds:    int(toFloat(s["Rounds"])),
		PlayedAt:  playedAt(s),
	}
}

// ourScore переставляет счёт так, чтобы первым шёл счёт команды игрока.
// В "Score" порядок «команда 1 / команда 2» ("8 / 13" может быть победой),
// а "Final Score" — раунды команды игрока.
func ourScore(score, ours string) string {
	a, b, ok := strings.Cut(score, " / ")
	if !ok || ours == "" {
		return score
	}
	if a != ours && b == ours {
		a, b = b, a
	}
	return a + " / " + b
}

// playedAt: "Match Finished At" — миллисекунды с 1970 года.
// Если его нет — берём строку "Created At" в формате RFC 3339.
func playedAt(s map[string]any) time.Time {
	if ms := toFloat(s["Match Finished At"]); ms > 0 {
		return time.UnixMilli(int64(ms)).UTC()
	}
	if v, ok := s["Created At"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			return t
		}
	}
	return time.Time{}
}
