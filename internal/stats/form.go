package stats

import "faceit-stats/internal/faceit"

// Form — средние показатели за последние матчи.
type Form struct {
	Matches   int     `json:"matches"`
	WinRate   float64 `json:"win_rate"`
	KD        float64 `json:"kd"`
	ADR       float64 `json:"adr"`
	Headshots float64 `json:"headshots"`
	AvgKills  float64 `json:"avg_kills"`
}

// RecentForm считает форму по списку матчей.
// K/D — сумма убийств / сумма смертей (а не среднее K/D матчей),
// поэтому матч 30–10 весит больше, чем матч 3–1.
func RecentForm(matches []faceit.Match) Form {
	n := len(matches)
	if n == 0 {
		return Form{}
	}

	var wins, kills, deaths int
	var adr, hs float64
	for _, m := range matches {
		if m.Result {
			wins++
		}
		kills += m.Kills
		deaths += m.Deaths
		adr += m.ADR
		hs += m.Headshots
	}

	kd := float64(kills)
	if deaths > 0 {
		kd = float64(kills) / float64(deaths)
	}

	return Form{
		Matches:   n,
		WinRate:   float64(wins) / float64(n) * 100,
		KD:        kd,
		ADR:       adr / float64(n),
		Headshots: hs / float64(n),
		AvgKills:  float64(kills) / float64(n),
	}
}
