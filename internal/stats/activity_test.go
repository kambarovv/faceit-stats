package stats

import (
	"testing"
	"time"

	"faceit-stats/internal/faceit"
)

func TestActivity(t *testing.T) {
	tashkent := time.FixedZone("", 5*3600)
	at := func(s string) time.Time {
		v, err := time.Parse(time.RFC3339, s)
		if err != nil {
			t.Fatal(err)
		}
		return v
	}
	matches := []faceit.Match{
		{PlayedAt: at("2026-03-14T20:00:00Z"), Result: true},  // в Ташкенте уже 15 марта, 01:00
		{PlayedAt: at("2026-03-14T10:00:00Z"), Result: false}, // 14 марта
		{PlayedAt: at("2026-03-14T08:00:00Z"), Result: true},  // 14 марта
		{Result: true}, // без времени — пропускаем
	}
	days := Activity(matches, tashkent)
	want := []Day{
		{Date: "2026-03-14", Matches: 2, Wins: 1},
		{Date: "2026-03-15", Matches: 1, Wins: 1},
	}
	if len(days) != len(want) {
		t.Fatalf("days = %+v, want %+v", days, want)
	}
	for i := range want {
		if days[i] != want[i] {
			t.Errorf("day %d = %+v, want %+v", i, days[i], want[i])
		}
	}
}

func TestFormBefore(t *testing.T) {
	now := time.Date(2026, 6, 1, 12, 0, 0, 0, time.UTC)
	// 30 матчей, по одному в день, сначала новые. Старые 15 — все победы с K/D 2, новые — поражения с K/D 1.
	var matches []faceit.Match
	for i := range 30 {
		m := faceit.Match{PlayedAt: now.AddDate(0, 0, -i), KD: 1}
		if i >= 15 {
			m.Result, m.KD = true, 2
		}
		matches = append(matches, m)
	}

	f := FormBefore(matches, now.AddDate(0, 0, -14), 10) // матчи 15..24 дня назад
	if f == nil || f.Matches != 10 || f.WinRate != 100 || f.KD != 2 {
		t.Fatalf("form = %+v, want 10 matches, 100%% wins, K/D 2", f)
	}
	if got := FormBefore(matches, now.AddDate(0, 0, -27), 10); got != nil {
		t.Errorf("only 2 matches before — want nil, got %+v", got)
	}
}
