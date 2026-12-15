package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/faceit"
)

func TestToday(t *testing.T) {
	tashkent := time.FixedZone("", 5*3600)
	// «сейчас» — 15 декабря, 01:00 по Ташкенту (14 декабря, 20:00 UTC)
	now := time.Date(2026, 12, 14, 20, 0, 0, 0, time.UTC)
	matches := []faceit.Match{
		{Result: true, Map: "Mirage", PlayedAt: time.Date(2026, 12, 14, 19, 30, 0, 0, time.UTC)}, // 00:30 15-го — сегодня
		{Result: false, PlayedAt: time.Date(2026, 12, 14, 19, 5, 0, 0, time.UTC)},                // 00:05 — сегодня
		{Result: true, PlayedAt: time.Date(2026, 12, 14, 18, 50, 0, 0, time.UTC)},                // 23:50 14-го — вчера
	}
	w, l, last := today(matches, now, tashkent)
	if w != 1 || l != 1 {
		t.Errorf("сегодня %d–%d, ждали 1–1 (матч в 23:50 — вчерашний по Ташкенту)", w, l)
	}
	if last == nil || !last.Win || last.Map != "Mirage" {
		t.Errorf("последний матч: %+v", last)
	}
	if w, l, last := today(nil, now, tashkent); w != 0 || l != 0 || last != nil {
		t.Errorf("без матчей: %d %d %v", w, l, last)
	}
}

func TestLiveWithoutMatches(t *testing.T) {
	// матчи не загрузились — ELO всё равно отдаём
	h := New(&fakeFaceit{matchesErr: errors.New("faceit down")}, fakeStore{})
	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/api/player/aeng1/live?tz=300", nil)
	req.SetPathValue("nick", "aeng1")
	h.Live(rec, req)
	var resp LiveResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
	if resp.Elo != 1141 || resp.Last != nil {
		t.Errorf("ответ: %+v", resp)
	}
}

func TestProLike(t *testing.T) {
	h := New(&fakeFaceit{verified: true}, fakeStore{})
	// «s1mple» — не про из pros.json: должен получить список похожих про
	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/api/player/s1mple-fan/pro-like", nil)
	req.SetPathValue("nick", "s1mple-fan")
	h.ProLike(rec, req)
	var resp ProLikeResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
	if !resp.Enough || len(resp.Pros) != proLikeTop {
		t.Fatalf("ждали %d про, пришло %d (enough=%v)", proLikeTop, len(resp.Pros), resp.Enough)
	}
	if resp.Pros[0].Similarity != 100 || resp.Pros[0].Team == "" { // у поддельного FACEIT у всех одинаковая статистика
		t.Errorf("первый: %+v", resp.Pros[0])
	}
	if strings.Contains(rec.Body.String(), `"id-`) {
		t.Error("id игроков FACEIT не должны уходить на сайт")
	}

	// про сам себя в списке не видит
	self := proTeams[0].Players[0]
	rec = httptest.NewRecorder()
	req = httptest.NewRequest("GET", "/api/player/"+self+"/pro-like", nil)
	req.SetPathValue("nick", self)
	h.ProLike(rec, req)
	if strings.Contains(rec.Body.String(), `"nickname":"`+self+`","avatar"`) {
		t.Errorf("%s нашёл похожим сам себя: %s", self, rec.Body)
	}
}
