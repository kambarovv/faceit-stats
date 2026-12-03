package stats

import (
	"testing"

	"faceit-stats/internal/faceit"
)

func TestMapsFromMatches(t *testing.T) {
	matches := []faceit.Match{
		{Map: "de_dust2", Result: true, KD: 2, Damage: 1800, Rounds: 20, Headshots: 50},
		{Map: "de_mirage", Result: true, KD: 10, Damage: 1200, Rounds: 20, Headshots: 40},
		{Map: "de_dust2", Result: false, KD: 0.5, Damage: 1400, Rounds: 20, Headshots: 30},
	}
	got := MapsFromMatches(matches)
	if len(got) != 2 {
		t.Fatalf("want 2 maps, got %+v", got)
	}

	d := got[0] // Dust2 — 2 матча, поэтому первая
	// K/D = (2 + 0.5) / 2, ADR = 3200 / 40 — те же формулы, что у формы
	if d.Map != "Dust2" || d.Matches != 2 || d.WinRate != 50 || d.KD != 1.25 || d.ADR != 80 || d.Headshots != 40 {
		t.Errorf("Dust2 wrong: %+v", d)
	}
	m := got[1]
	if m.Map != "Mirage" || m.KD != 10 || m.ADR != 60 {
		t.Errorf("Mirage wrong: %+v", m)
	}

	if len(MapsFromMatches(nil)) != 0 {
		t.Error("no matches → no maps")
	}
}

func TestRecentMaps(t *testing.T) {
	matches := make([]faceit.Match, 15)
	for i := range matches {
		matches[i] = faceit.Match{Map: "de_nuke"}
	}
	if got := RecentMaps(matches); got[0].Matches != RecentMapMatches {
		t.Errorf("want %d matches, got %d", RecentMapMatches, got[0].Matches)
	}
	if got := RecentMaps(matches[:3]); got[0].Matches != 3 {
		t.Errorf("fewer than 10 matches: want 3, got %d", got[0].Matches)
	}
}
