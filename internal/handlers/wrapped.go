package handlers

import (
	"log"
	"net/http"
	"strconv"
	"sync"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
)

// «Итоги года»: GET /api/player/{nick}/wrapped?tz=300
// tz — часовой пояс посетителя в минутах от UTC (Ташкент: 300). От него зависят «1 января»,
// любимый день недели и время игры.

// wrappedTTL — итоги года стоят до 13 запросов к FACEIT, а смотрят их часто (ссылкой делятся).
// За 6 часов добавится пара матчей — для итогов года это неважно.
const wrappedTTL = 6 * time.Hour

// wrappedMaxEntries — сколько итогов держим в памяти, чтобы кэш не рос бесконечно.
const wrappedMaxEntries = 500

// historyForMate — сколько матчей года смотрим, чтобы найти напарника года (3 запроса).
const historyForMate = 300

type wrappedCache struct {
	mu      sync.Mutex
	entries map[string]wrappedEntry
}

type wrappedEntry struct {
	data    WrappedResponse
	expires time.Time
}

type WrappedResponse struct {
	stats.Wrapped
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Level    int    `json:"level"`
	Elo      int    `json:"elo"`
}

func (h *Handler) Wrapped(w http.ResponseWriter, r *http.Request) {
	tz, _ := strconv.Atoi(r.URL.Query().Get("tz"))
	tz = min(max(tz, -12*60), 14*60) // самые далёкие пояса на Земле: −12…+14 часов
	loc := time.FixedZone("", tz*60)

	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}

	key := p.ID + ":" + strconv.Itoa(tz)
	h.wrapped.mu.Lock()
	e, ok := h.wrapped.entries[key]
	h.wrapped.mu.Unlock()
	if ok && time.Now().Before(e.expires) {
		writeJSON(w, http.StatusOK, e.data)
		return
	}

	now := time.Now().In(loc)
	since := time.Date(now.Year(), time.January, 1, 0, 0, 0, 0, loc)

	// Матчи года и история (для напарника) — параллельно, каждая горутина в свои переменные.
	var matches []faceit.Match
	var truncated bool
	var history []faceit.HistoryMatch
	var errMatches, errHistory error
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		matches, truncated, errMatches = h.client.GetYearMatches(r.Context(), p.ID, since)
	}()
	go func() {
		defer wg.Done()
		history, errHistory = h.client.GetHistorySince(r.Context(), p.ID, since, historyForMate)
	}()
	wg.Wait()
	if errMatches != nil {
		writeError(w, errMatches)
		return
	}

	resp := WrappedResponse{
		Wrapped:  stats.YearRecap(now.Year(), matches, loc),
		Nickname: p.Nickname,
		Avatar:   safeURL(p.Avatar),
		Level:    p.Games.CS2.Level,
		Elo:      p.Games.CS2.Elo,
	}
	resp.Truncated = truncated
	if errHistory != nil {
		log.Println("wrapped: history:", errHistory) // без напарника года итоги всё равно показываем
	} else {
		resp.Mate = mateOfYear(history, p.ID)
	}

	h.storeWrapped(key, resp)
	writeJSON(w, http.StatusOK, resp)
}

// mateOfYear — лучший дуэт года, а если такого нет (меньше 5 матчей вместе) — самый частый тиммейт.
func mateOfYear(history []faceit.HistoryMatch, playerID string) *stats.Mate {
	t := stats.FindTeammates(history, playerID)
	var m *stats.Mate
	switch {
	case t.BestDuo != nil:
		m = t.BestDuo
	case len(t.Mates) > 0:
		m = &t.Mates[0]
	default:
		return nil
	}
	m.Avatar = safeURL(m.Avatar)
	return m
}

func (h *Handler) storeWrapped(key string, data WrappedResponse) {
	h.wrapped.mu.Lock()
	defer h.wrapped.mu.Unlock()
	now := time.Now()
	for k, e := range h.wrapped.entries { // выкидываем просроченные
		if now.After(e.expires) {
			delete(h.wrapped.entries, k)
		}
	}
	if len(h.wrapped.entries) >= wrappedMaxEntries {
		return // кэш полон — просто не запоминаем (в следующий раз посчитаем заново)
	}
	h.wrapped.entries[key] = wrappedEntry{data: data, expires: now.Add(wrappedTTL)}
}
