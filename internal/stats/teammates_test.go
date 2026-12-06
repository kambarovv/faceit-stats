package stats

import (
	"testing"

	"faceit-stats/internal/faceit"
)

// match — матч, где в faction1 играют a, в faction2 — b. winner — "faction1" или "faction2".
func match(winner string, a, b []string) faceit.HistoryMatch {
	team := func(ids []string) []faceit.TeamPlayer {
		var out []faceit.TeamPlayer
		for _, id := range ids {
			out = append(out, faceit.TeamPlayer{ID: id, Nickname: "nick-" + id})
		}
		return out
	}
	return faceit.HistoryMatch{Winner: winner, Teams: map[string][]faceit.TeamPlayer{"faction1": team(a), "faction2": team(b)}}
}

func TestFindTeammates(t *testing.T) {
	var h []faceit.HistoryMatch
	// с "duo" — 5 матчей, 4 победы; с "pal" — 6 матчей, 3 победы; "x" против нас 3 раза
	for i := 0; i < 5; i++ {
		w := "faction1"
		if i == 0 {
			w = "faction2"
		}
		h = append(h, match(w, []string{"me", "duo"}, []string{"x"}))
	}
	for i := 0; i < 6; i++ {
		w := "faction1"
		if i%2 == 0 {
			w = "faction2"
		}
		h = append(h, match(w, []string{"pal"}, []string{"me", "once" + string(rune('a'+i))}))
	}
	h = append(h, match("", []string{"me", "duo"}, nil)) // без победителя — не считаем

	got := FindTeammates(h, "me")
	if got.Matches != 11 {
		t.Errorf("матчей %d, ждали 11", got.Matches)
	}
	if got.BestDuo == nil || got.BestDuo.Nickname != "nick-duo" || got.BestDuo.WinRate != 80 {
		t.Errorf("лучший дуэт: %+v", got.BestDuo)
	}
	if len(got.Mates) != 1 || got.Mates[0].Nickname != "nick-duo" {
		t.Errorf("тиммейты (once* — по одному матчу, их не показываем): %+v", got.Mates)
	}
	// duo (5 матчей вместе) — постоянный напарник: 5 матчей в пати (4 победы), остальные 6 — соло (3 победы)
	if got.Party.Matches != 5 || got.Party.Wins != 4 || got.Solo.Matches != 6 || got.Solo.Wins != 3 {
		t.Errorf("пати/соло: %+v / %+v", got.Party, got.Solo)
	}
	if len(got.Opponents) != 2 || got.Opponents[0].Nickname != "nick-pal" || got.Opponents[0].Wins != 3 {
		t.Errorf("соперники: %+v", got.Opponents)
	}
}

func TestFindMet(t *testing.T) {
	h := []faceit.HistoryMatch{
		match("faction1", []string{"a", "b"}, nil),
		match("faction2", []string{"a", "b"}, nil),
		match("faction1", []string{"a"}, []string{"b"}),
		match("faction1", []string{"a"}, []string{"c"}),
	}
	got := FindMet(h, "a", "b")
	want := Met{Checked: 4, Together: 2, WinsTogether: 1, Against: 1, WinsA: 1}
	if got != want {
		t.Errorf("got %+v, want %+v", got, want)
	}
}

func TestPickMaps(t *testing.T) {
	// команда A сильна на Mirage, B — на Nuke; Anubis — мало матчей у B
	teamA := [][]faceit.MapStats{
		{{Map: "Mirage", Matches: 30, WinRate: 60}, {Map: "Nuke", Matches: 20, WinRate: 40}, {Map: "Anubis", Matches: 30, WinRate: 50}},
		{{Map: "Mirage", Matches: 10, WinRate: 70}, {Map: "Nuke", Matches: 5, WinRate: 40}},
	}
	teamB := [][]faceit.MapStats{
		{{Map: "Mirage", Matches: 40, WinRate: 45}, {Map: "Nuke", Matches: 40, WinRate: 60}, {Map: "Anubis", Matches: 5, WinRate: 100}},
	}
	got := PickMaps(teamA, teamB, []string{"de_mirage", "de_nuke", "de_anubis", "de_inferno"})
	if len(got) != 4 {
		t.Fatalf("карт %d, ждали 4", len(got))
	}
	if got[0].Map != "de_nuke" || got[0].Edge == nil || *got[0].Edge != -20 {
		t.Errorf("первая карта — самый большой перевес (Nuke, −20): %+v", got[0])
	}
	if got[1].Map != "de_mirage" || *got[1].Edge < 17 || *got[1].Edge > 18 {
		t.Errorf("Mirage: (18+7)/40 = 62.5%% против 45%%: %+v", got[1])
	}
	if got[0].A.Players != 1 {
		t.Errorf("на Nuke от 10 матчей — один игрок A: %+v", got[0].A)
	}
	for _, m := range got[2:] {
		if m.Edge != nil {
			t.Errorf("%s: мало матчей — перевес не считаем: %v", m.Map, *m.Edge)
		}
	}
	if mapKey("Dust II") != mapKey("de_dust2") {
		t.Error("Dust II и de_dust2 — одна карта")
	}
}
