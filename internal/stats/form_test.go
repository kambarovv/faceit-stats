package stats

import (
	"math"
	"testing"

	"faceit-stats/internal/faceit"
)

func TestRecentForm(t *testing.T) {
	// Каждая строка таблицы — отдельный случай: имя, входные данные и ожидаемый результат.
	tests := []struct {
		name    string
		matches []faceit.Match
		want    Form
	}{
		{
			name: "обычный список",
			matches: []faceit.Match{
				{Result: true, Kills: 20, Deaths: 10, KD: 2, Damage: 2000, Rounds: 20, ADR: 100, Headshots: 50},
				{Result: false, Kills: 10, Deaths: 20, KD: 0.5, Damage: 1800, Rounds: 30, ADR: 60, Headshots: 30},
			},
			// K/D — среднее за матч, как у FACEIT «за всё время»: (2 + 0.5) / 2 = 1.25.
			// ADR — урон / раунды: 3800 / 50 = 76, а не (100 + 60) / 2 = 80 — длинный матч весит больше.
			want: Form{Matches: 2, WinRate: 50, KD: 1.25, ADR: 76, Headshots: 40},
		},
		{
			name: "все победы",
			matches: []faceit.Match{
				{Result: true, Kills: 15, Deaths: 10, KD: 1.5, Damage: 1800, Rounds: 20, ADR: 90, Headshots: 40},
				{Result: true, Kills: 15, Deaths: 10, KD: 1.5, Damage: 1800, Rounds: 20, ADR: 90, Headshots: 40},
				{Result: true, Kills: 15, Deaths: 10, KD: 1.5, Damage: 1800, Rounds: 20, ADR: 90, Headshots: 40},
			},
			want: Form{Matches: 3, WinRate: 100, KD: 1.5, ADR: 90, Headshots: 40},
		},
		{
			name: "нет урона и раундов",
			matches: []faceit.Match{
				{Result: true, Kills: 7, Deaths: 0, KD: 7, ADR: 120, Headshots: 100},
				{Result: false, Kills: 5, Deaths: 10, KD: 0.5, ADR: 60, Headshots: 0},
			},
			// старые матчи без Damage/Rounds — ADR простым средним: (120 + 60) / 2
			want: Form{Matches: 2, WinRate: 50, KD: 3.75, ADR: 90, Headshots: 50},
		},
		{
			name:    "пустой список",
			matches: nil,
			want:    Form{},
		},
	}

	for _, tt := range tests {
		// t.Run запускает подтест с именем — в выводе сразу видно, какой случай упал.
		t.Run(tt.name, func(t *testing.T) {
			got := RecentForm(tt.matches)
			if !formEqual(got, tt.want) {
				t.Errorf("RecentForm() = %+v, want %+v", got, tt.want)
			}
		})
	}
}

// formEqual сравнивает дробные числа с допуском: 0.1+0.2 в float не ровно 0.3.
func formEqual(a, b Form) bool {
	near := func(x, y float64) bool { return math.Abs(x-y) < 1e-9 }
	return a.Matches == b.Matches &&
		near(a.WinRate, b.WinRate) &&
		near(a.KD, b.KD) &&
		near(a.ADR, b.ADR) &&
		near(a.Headshots, b.Headshots)
}
