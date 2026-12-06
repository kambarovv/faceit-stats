package stats

import (
	"testing"

	"faceit-stats/internal/faceit"
)

func TestPlayerCard(t *testing.T) {
	// Значения как у 911 (уровень 10, ~2100 ELO): средний сильный игрок, не про.
	ps := faceit.PlayerStats{Matches: 1908, WinRate: 51.1, KD: 1.026, ADR: 78.1, Headshots: 42.4,
		EntryRate: 0.173, EntrySuccess: 0.498, FlashSuccess: 0.463, UtilityDmg: 3.47, Clutch1v1: 0.388}
	c := PlayerCard(ps, &Form{Matches: 20, KD: 1.44, WinRate: 55}, 2136)
	if c.Overall < 60 || c.Overall > 75 || c.Form < c.Aim {
		t.Errorf("карточка 911: %+v", c)
	}
	low := PlayerCard(faceit.PlayerStats{}, nil, 0)
	high := PlayerCard(faceit.PlayerStats{KD: 3, Headshots: 90, ADR: 200, EntryRate: 1, EntrySuccess: 1,
		Clutch1v1: 1, FlashSuccess: 1, UtilityDmg: 50, WinRate: 100}, nil, 6000)
	// ELO двигает общий рейтинг: та же игра на 1000 и на 3000 ELO
	if PlayerCard(ps, nil, 3000).Overall-PlayerCard(ps, nil, 1000).Overall < 10 {
		t.Error("ELO почти не влияет на общий рейтинг")
	}
	if low.Overall > 32 || high.Overall != 99 {
		t.Errorf("границы шкалы: самый слабый %d (ждали ~30), самый сильный %d (ждали 99)", low.Overall, high.Overall)
	}
}

func TestBadges(t *testing.T) {
	ps := faceit.PlayerStats{Matches: 1200, Headshots: 56, SniperRate: 0.4}
	matches := []faceit.Match{{Result: true}, {Result: true}, {Result: true}, {Result: true}, {Result: true}, {Result: false}, {Result: true}}
	maps := []faceit.MapStats{{Map: "Mirage", Matches: 80, WinRate: 62}, {Map: "Nuke", Matches: 10, WinRate: 90}}
	got := map[string]string{}
	for _, b := range Badges(ps, 10, &Form{Matches: 20, KD: 1.0}, matches, maps) {
		got[b.ID] = b.Value
	}
	want := map[string]string{"max_level": "", "veteran": "", "headhunter": "", "awp": "", "streak": "5", "map_master": "Mirage"}
	if len(got) != len(want) {
		t.Errorf("значки %v, ждали %v", got, want)
	}
	for id, v := range want {
		if g, ok := got[id]; !ok || g != v {
			t.Errorf("значок %s: %q (есть: %v), ждали %q", id, g, ok, v)
		}
	}
}
