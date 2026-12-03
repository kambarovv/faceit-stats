package stats

import (
	"time"

	"faceit-stats/internal/faceit"
)

// Form — средние показатели за последние матчи.
type Form struct {
	Matches   int     `json:"matches"`
	WinRate   float64 `json:"win_rate"`
	KD        float64 `json:"kd"`
	ADR       float64 `json:"adr"`
	Headshots float64 `json:"headshots"`
	// LastPlayed — когда сыгран самый новый матч. Если давно — форма уже не «текущая».
	LastPlayed time.Time `json:"last_played"`
}

// RecentForm считает форму по списку матчей — теми же формулами, что и статистика за всё время,
// иначе сравнивать «последние матчи» и «всё время» было бы нечестно:
//   - K/D — среднее K/D за матч (FACEIT считает «за всё время» именно так);
//   - ADR — весь урон / все раунды (матч на 30 раундов весит больше, чем на 16);
//   - HS% — среднее HS% за матч (как «за всё время»).
func RecentForm(matches []faceit.Match) Form {
	n := len(matches)
	if n == 0 {
		return Form{}
	}

	var wins, damage, rounds int
	var kd, adr, hs float64
	var last time.Time
	for _, m := range matches {
		if m.PlayedAt.After(last) {
			last = m.PlayedAt
		}
		if m.Result {
			wins++
		}
		kd += m.KD
		damage += m.Damage
		rounds += m.Rounds
		adr += m.ADR
		hs += m.Headshots
	}

	// Урона и раундов может не быть (старые матчи) — тогда простое среднее ADR за матч.
	avgADR := adr / float64(n)
	if rounds > 0 {
		avgADR = float64(damage) / float64(rounds)
	}

	return Form{
		Matches:    n,
		WinRate:    float64(wins) / float64(n) * 100,
		KD:         kd / float64(n),
		ADR:        avgADR,
		Headshots:  hs / float64(n),
		LastPlayed: last,
	}
}
