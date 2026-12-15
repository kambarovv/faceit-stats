package stats

import (
	"testing"
	"time"

	"faceit-stats/internal/faceit"
)

func TestYearRecap(t *testing.T) {
	tashkent := time.FixedZone("UZT", 5*3600)
	// 21:00 UTC в субботу = 02:00 воскресенья в Ташкенте: «ночь», день — воскресенье.
	at := func(month time.Month, day, hourUTC int) time.Time {
		return time.Date(2026, month, day, hourUTC, 0, 0, 0, time.UTC)
	}
	var ms []faceit.Match
	// Март: 12 матчей, 10 побед подряд, потом 2 поражения
	for i := 0; i < 12; i++ {
		ms = append(ms, faceit.Match{Map: "de_mirage", Result: i < 10, Kills: 20, Deaths: 10, KD: 2,
			Damage: 2000, Rounds: 20, Headshots: 50, PlayedAt: at(time.March, 7, 21).Add(time.Duration(i) * time.Hour * 24 * 2)})
	}
	// Июнь: 15 матчей, 5 побед; один матч с 40 убийствами
	for i := 0; i < 15; i++ {
		kills := 15
		if i == 7 {
			kills = 40
		}
		ms = append(ms, faceit.Match{Map: "de_nuke", Result: i%3 == 0, Kills: kills, Deaths: 15, KD: 1,
			Damage: 1500, Rounds: 20, Headshots: 40, PlayedAt: at(time.June, 1, 10).Add(time.Duration(i) * time.Hour * 24)})
	}

	w := YearRecap(2026, ms, tashkent)
	if w.Matches != 27 || w.Wins != 15 {
		t.Fatalf("матчи/победы: %d/%d", w.Matches, w.Wins)
	}
	if w.WinStreak != 10 {
		t.Errorf("серия побед %d, ждали 10", w.WinStreak)
	}
	if w.BestMonth == nil || w.BestMonth.Month != 3 {
		t.Errorf("лучший месяц: %+v, ждали март", w.BestMonth)
	}
	if w.BusiestMonth == nil || w.BusiestMonth.Month != 6 {
		t.Errorf("самый активный месяц: %+v, ждали июнь", w.BusiestMonth)
	}
	if w.BestMatch == nil || w.BestMatch.Kills != 40 {
		t.Errorf("лучший матч: %+v", w.BestMatch)
	}
	if w.TopMap == nil || w.TopMap.Matches != 15 || w.BestMap == nil || w.BestMap.Matches != 12 {
		t.Errorf("карты: top %+v, best %+v", w.TopMap, w.BestMap)
	}
	// K/D 1.44, но матчей 27 (< 50) — не «терминатор»; серия из 10 побед — «неудержимый».
	if w.Title != "unstoppable" {
		t.Errorf("звание: %q, ждали unstoppable", w.Title)
	}
	if empty := YearRecap(2026, nil, time.UTC); empty.Matches != 0 || empty.BestMatch != nil || empty.Title != "" {
		t.Errorf("пустой год: %+v", empty)
	}
}

func TestYearRecapTimezone(t *testing.T) {
	// 21:00 UTC субботы — это ночь воскресенья в Ташкенте (UTC+5)
	m := []faceit.Match{{PlayedAt: time.Date(2026, 3, 7, 21, 0, 0, 0, time.UTC)}}
	w := YearRecap(2026, m, time.FixedZone("UZT", 5*3600))
	if w.FavDay != int(time.Sunday) || w.FavTime != "night" {
		t.Errorf("день %d, время %q — ждали воскресенье и ночь", w.FavDay, w.FavTime)
	}
}
