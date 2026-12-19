package handlers

import (
	"log"
	"net/http"
	"strconv"
	"sync"
	"time"

	"faceit-stats/internal/stats"
	"faceit-stats/internal/storage"
)

// Календарь активности и «ты сейчас против тебя в прошлом»:
// GET /api/player/{nick}/activity?tz=300
// Один набор данных — матчи за последние 365 дней (до 10 запросов к FACEIT), поэтому держим час.

const activityTTL = time.Hour

const activityMaxEntries = 500

// activityDays — сколько дней показываем в календаре (сегодня + 364 дня назад).
const activityDays = 365

// pastMonths — с какими моментами в прошлом сравниваем текущую форму.
var pastMonths = []int{1, 3, 6}

type activityCache struct {
	mu      sync.Mutex
	entries map[string]activityEntry
}

type activityEntry struct {
	data    ActivityResponse
	expires time.Time
}

type ActivityResponse struct {
	From      string      `json:"from"` // первый день календаря, "2025-12-20"
	To        string      `json:"to"`   // сегодня в поясе игрока
	Days      []stats.Day `json:"days"` // только дни с матчами
	Truncated bool        `json:"truncated"`
	Elo       int         `json:"elo"`
	Now       *stats.Form `json:"now"`  // последние 20 матчей; nil — меньше 5 матчей за год
	Past      []PastForm  `json:"past"` // только те моменты, где хватило матчей
}

// PastForm — форма за 20 матчей до момента «Months месяцев назад».
type PastForm struct {
	Months int        `json:"months"`
	Date   string     `json:"date"`
	Form   stats.Form `json:"form"`
	Elo    int        `json:"elo"` // 0 — не знаем (мы тогда ещё не записывали ELO этого игрока)
}

func (h *Handler) Activity(w http.ResponseWriter, r *http.Request) {
	tz, _ := strconv.Atoi(r.URL.Query().Get("tz"))
	tz = min(max(tz, -12*60), 14*60)
	loc := time.FixedZone("", tz*60)

	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}

	key := p.ID + ":" + strconv.Itoa(tz)
	h.activity.mu.Lock()
	e, ok := h.activity.entries[key]
	h.activity.mu.Unlock()
	if ok && time.Now().Before(e.expires) {
		writeJSON(w, http.StatusOK, e.data)
		return
	}

	now := time.Now().In(loc)
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, loc)
	since := today.AddDate(0, 0, -(activityDays - 1))

	matches, truncated, err := h.client.GetYearMatches(r.Context(), p.ID, since)
	if err != nil {
		writeError(w, err)
		return
	}

	resp := ActivityResponse{
		From:      since.Format(time.DateOnly),
		To:        today.Format(time.DateOnly),
		Days:      stats.Activity(matches, loc),
		Truncated: truncated,
		Elo:       p.Games.CS2.Elo,
		Now:       stats.FormBefore(matches, now.Add(time.Minute), stats.PastFormMatches),
		Past:      []PastForm{},
	}

	// ELO в прошлом знаем, только если уже записывали этого игрока. Нет записей — сравниваем без ELO.
	history, err := h.store.History(r.Context(), p.Nickname)
	if err != nil {
		log.Println("activity: elo history:", err)
	}
	for _, months := range pastMonths {
		at := now.AddDate(0, -months, 0)
		f := stats.FormBefore(matches, at, stats.PastFormMatches)
		if f == nil {
			continue
		}
		resp.Past = append(resp.Past, PastForm{Months: months, Date: at.Format(time.DateOnly), Form: *f, Elo: eloAt(history, at)})
	}

	h.storeActivity(key, resp)
	writeJSON(w, http.StatusOK, resp)
}

// eloAt — последний записанный ELO не позже момента at (история — от старых к новым). 0 — не знаем.
func eloAt(history []storage.EloPoint, at time.Time) int {
	elo := 0
	for _, p := range history {
		if p.RecordedAt.After(at) {
			break
		}
		if p.Elo > 0 {
			elo = p.Elo
		}
	}
	return elo
}

func (h *Handler) storeActivity(key string, data ActivityResponse) {
	h.activity.mu.Lock()
	defer h.activity.mu.Unlock()
	now := time.Now()
	for k, e := range h.activity.entries {
		if now.After(e.expires) {
			delete(h.activity.entries, k)
		}
	}
	if len(h.activity.entries) >= activityMaxEntries {
		return
	}
	h.activity.entries[key] = activityEntry{data: data, expires: now.Add(activityTTL)}
}
