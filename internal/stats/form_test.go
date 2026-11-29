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
				{Result: true, Kills: 20, Deaths: 10, ADR: 100, Headshots: 50},
				{Result: false, Kills: 10, Deaths: 20, ADR: 60, Headshots: 30},
			},
			// K/D = 30/30 = 1, а не среднее (2 + 0.5) / 2 = 1.25
			want: Form{Matches: 2, WinRate: 50, KD: 1, ADR: 80, Headshots: 40, AvgKills: 15},
		},
		{
			name: "все победы",
			matches: []faceit.Match{
				{Result: true, Kills: 15, Deaths: 10, ADR: 90, Headshots: 40},
				{Result: true, Kills: 15, Deaths: 10, ADR: 90, Headshots: 40},
				{Result: true, Kills: 15, Deaths: 10, ADR: 90, Headshots: 40},
			},
			want: Form{Matches: 3, WinRate: 100, KD: 1.5, ADR: 90, Headshots: 40, AvgKills: 15},
		},
		{
			name: "ноль смертей",
			matches: []faceit.Match{
				{Result: true, Kills: 7, Deaths: 0, ADR: 120, Headshots: 100},
			},
			// делить на 0 нельзя — K/D равен числу убийств
			want: Form{Matches: 1, WinRate: 100, KD: 7, ADR: 120, Headshots: 100, AvgKills: 7},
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
		near(a.Headshots, b.Headshots) &&
		near(a.AvgKills, b.AvgKills)
}
