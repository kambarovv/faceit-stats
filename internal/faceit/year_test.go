package faceit

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
	"time"
)

// Поддельный FACEIT: 250 матчей года (раз в час, от новых к старым) и ещё 30 прошлогодних.
// Как настоящий: offset не принимает, to — «раньше этого момента» в миллисекундах, from — нижняя граница.
func TestGetYearMatchesPagesByTime(t *testing.T) {
	since := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	var all []time.Time
	start := since.Add(250 * time.Hour)
	for i := 0; i < 280; i++ {
		all = append(all, start.Add(-time.Duration(i)*time.Hour))
	}
	requests := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requests++
		q := r.URL.Query()
		if q.Get("offset") != "" && q.Get("offset") != "0" {
			w.WriteHeader(http.StatusBadRequest) // как FACEIT при большом offset
			return
		}
		from, _ := strconv.ParseInt(q.Get("from"), 10, 64)
		to, _ := strconv.ParseInt(q.Get("to"), 10, 64)
		limit, _ := strconv.Atoi(q.Get("limit"))
		type item struct {
			Stats map[string]any `json:"stats"`
		}
		var items []item
		for i, at := range all {
			ms := at.UnixMilli()
			if ms < from || (to > 0 && ms > to) || len(items) == limit {
				continue
			}
			items = append(items, item{Stats: map[string]any{
				"Match Id": "m" + strconv.Itoa(i), "Result": "1", "Match Finished At": float64(ms)}})
		}
		json.NewEncoder(w).Encode(map[string]any{"items": items})
	}))
	defer srv.Close()

	c := NewClient("test")
	c.base = srv.URL
	got, truncated, err := c.GetYearMatches(t.Context(), "p1", since)
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 251 || truncated { // 250 часов + сам момент since
		t.Errorf("матчей %d (ждали 251), truncated %v", len(got), truncated)
	}
	ids := map[string]bool{}
	for _, m := range got {
		if ids[m.ID] {
			t.Fatalf("матч %s пришёл дважды", m.ID)
		}
		ids[m.ID] = true
		if m.PlayedAt.Before(since) {
			t.Fatalf("матч прошлого года: %v", m.PlayedAt)
		}
	}
	if requests > 4 {
		t.Errorf("запросов к FACEIT %d — слишком много для 251 матча", requests)
	}
}
