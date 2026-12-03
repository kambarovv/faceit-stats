package faceit

import (
	"math"
	"testing"
)

func near(a, b float64) bool { return math.Abs(a-b) < 1e-9 }

func TestMaps(t *testing.T) {
	s := Stats{Segments: []Segment{
		{Type: "Map", Mode: "5v5", Label: "Dust2", Stats: map[string]any{
			// Готовые поля округлены (как в настоящем ответе FACEIT) — считать надо из сумм.
			"Matches": "10", "Wins": "6", "Win Rate %": "60",
			"K/D Ratio": "12.5", "Average K/D Ratio": "1",
			// Rounds = 500 вместе с CS:GO, а с уроном — только 200: ADR = 16000 / 200, не / 500
			"Total Damage": "16000", "Rounds": "500", "Total Rounds with extended stats": "200", "ADR": "80",
			"Total Headshots %": "485", "Average Headshots %": "49",
		}},
		{Type: "Map", Mode: "5v5", Label: "Mirage", Stats: map[string]any{
			"Matches": "30", "Wins": "13", "Win Rate %": "43",
		}},
		{Type: "Map", Mode: "2v2", Label: "Shortdust", Stats: map[string]any{"Matches": "5"}}, // не 5v5
		{Type: "Map", Mode: "5v5", Label: "Nuke", Stats: map[string]any{"Matches": "0"}},      // не играл
	}}

	got := s.Maps()
	if len(got) != 2 {
		t.Fatalf("want 2 maps, got %d: %+v", len(got), got)
	}
	if got[0].Map != "Mirage" || got[1].Map != "Dust2" {
		t.Errorf("want Mirage, Dust2 (by matches), got %s, %s", got[0].Map, got[1].Map)
	}
	if !near(got[0].WinRate, 13.0/30*100) {
		t.Errorf("Mirage win rate: want 43.33 (13/30), got %v", got[0].WinRate)
	}
	d := got[1]
	if !near(d.KD, 1.25) || !near(d.ADR, 80) || !near(d.Headshots, 48.5) || !near(d.WinRate, 60) {
		t.Errorf("Dust2: want K/D 1.25 (12.5/10), ADR 80, HS 48.5, got %+v", d)
	}
}

func TestSummary(t *testing.T) {
	s := Stats{Lifetime: map[string]any{
		"Matches": "1908", "Wins": "975", "Win Rate %": "51",
		"K/D Ratio": "1957.3", "Average K/D Ratio": "1.03",
		"Total Headshots %": "80828", "Average Headshots %": "42",
		"Total Rounds with extended stats": "18920", "Total Kills with extended stats": "13505",
		"Total Damage":      "1478438",
		"Total Entry Count": "3275", "Total Entry Wins": "1631", "Entry Success Rate": "0.5",
		"Total Sniper Kills": "714", "Sniper Kill Rate": "0.04",
		"Total Flash Count": "7312", "Total Flash Successes": "3388",
		"Total Utility Damage": "65732",
		"Total 1v1 Count":      "544", "Total 1v1 Wins": "211",
	}}
	ps := s.Summary()

	checks := []struct {
		name      string
		got, want float64
	}{
		{"win rate", ps.WinRate, 975.0 / 1908 * 100},
		{"K/D — среднее за матч", ps.KD, 1957.3 / 1908},
		{"ADR — урон / раунды", ps.ADR, 1478438.0 / 18920},
		{"HS — среднее за матч", ps.Headshots, 80828.0 / 1908},
		// 0.498, а не округлённое 0.5: на пороге 0.50 роль «энтри» дала бы ошибку
		{"entry success", ps.EntrySuccess, 1631.0 / 3275},
		{"entry rate", ps.EntryRate, 3275.0 / 18920},
		// доля убийств с AWP, а не "Sniper Kill Rate" (это на раунд)
		{"sniper share", ps.SniperRate, 714.0 / 13505},
		{"flash success", ps.FlashSuccess, 3388.0 / 7312},
		{"utility dmg per round", ps.UtilityDmg, 65732.0 / 18920},
		{"clutch 1v1", ps.Clutch1v1, 211.0 / 544},
	}
	for _, c := range checks {
		if !near(c.got, c.want) {
			t.Errorf("%s: got %v, want %v", c.name, c.got, c.want)
		}
	}
}

func TestSummaryFallback(t *testing.T) {
	// Сумм нет — берём готовые поля.
	ps := (&Stats{Lifetime: map[string]any{
		"Matches": "10", "Win Rate %": "60", "Average K/D Ratio": "1.2", "Entry Success Rate": "0.4",
	}}).Summary()
	if ps.WinRate != 60 || ps.KD != 1.2 || ps.EntrySuccess != 0.4 {
		t.Errorf("fallback wrong: %+v", ps)
	}
}
