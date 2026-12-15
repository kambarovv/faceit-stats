package faceit

import (
	"context"
	"fmt"
	"strconv"
	"time"
)

// Матчи за целый год — для «Итогов года». Обычная форма берёт до 50 последних матчей,
// а тут нужны все матчи с 1 января: листаем статистику матчей страницами по 100.

// MaxYearMatches — больше этого не листаем: 10 запросов к FACEIT. Кто сыграл за год
// больше тысячи матчей, получит итоги по последней тысяче — об этом пишем на странице.
const MaxYearMatches = 1000

const yearPageSize = 100

// GetYearMatches — матчи игрока, сыгранные с since (обычно 1 января), сначала новые.
// truncated = true — упёрлись в MaxYearMatches, а матчи этого года ещё были.
//
// Листаем «по времени», а не по offset: FACEIT принимает offset не больше 200 (дальше — ошибка 400),
// то есть через offset можно достать только 300 матчей. Поэтому каждая следующая страница —
// это «100 матчей, сыгранных до последнего матча предыдущей страницы» (параметр to, миллисекунды).
// from отсекает матчи прошлого года прямо на стороне FACEIT.
func (c *Client) GetYearMatches(ctx context.Context, playerID string, since time.Time) (matches []Match, truncated bool, err error) {
	seen := map[string]bool{} // матч на границе страниц может прийти дважды
	to := int64(0)            // 0 — первая страница, без верхней границы
	for len(matches) < MaxYearMatches {
		path := "/players/" + playerID + "/games/cs2/stats?limit=" + strconv.Itoa(yearPageSize) +
			"&from=" + strconv.FormatInt(since.UnixMilli(), 10)
		if to > 0 {
			path += "&to=" + strconv.FormatInt(to, 10)
		}
		var resp matchesResponse
		if err := c.get(ctx, path, &resp); err != nil {
			return nil, false, fmt.Errorf("year matches: %w", err)
		}
		added := 0
		for _, it := range resp.Items {
			m := parseMatch(it.Stats)
			if seen[m.ID] || (!m.PlayedAt.IsZero() && m.PlayedAt.Before(since)) {
				continue
			}
			seen[m.ID] = true
			matches = append(matches, m)
			added++
			if !m.PlayedAt.IsZero() {
				to = m.PlayedAt.UnixMilli() // следующая страница — раньше этого матча
			}
		}
		// Страница неполная или ничего нового (у матчей нет времени) — матчей больше нет.
		if len(resp.Items) < yearPageSize || added == 0 {
			return matches, false, nil
		}
	}
	return matches, true, nil
}

// GetHistorySince — история матчей (с составами команд) с момента since, до limit матчей.
// Нужна для «напарника года». from — официальный параметр /players/{id}/history (секунды Unix).
func (c *Client) GetHistorySince(ctx context.Context, playerID string, since time.Time, limit int) ([]HistoryMatch, error) {
	var out []HistoryMatch
	for offset := 0; offset < limit; offset += HistoryLimit {
		var resp historyResponse
		path := "/players/" + playerID + "/history?game=cs2&from=" + strconv.FormatInt(since.Unix(), 10) +
			"&offset=" + strconv.Itoa(offset) + "&limit=" + strconv.Itoa(HistoryLimit)
		if err := c.get(ctx, path, &resp); err != nil {
			return nil, fmt.Errorf("history since: %w", err)
		}
		out = append(out, convertHistory(resp)...)
		if len(resp.Items) < HistoryLimit {
			break
		}
	}
	return out, nil
}
