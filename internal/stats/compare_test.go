package stats

import (
	"math"
	"testing"

	"faceit-stats/internal/faceit"
)

// Главный случай: 9 уровень (1800 ELO) играет средне, 6 уровень (1250) — лучше в своём лобби.
// Сырые цифры у 6-го выше, но с учётом соперников сильнее 9-й.
func TestCompareLevel9VsLevel6(t *testing.T) {
	lvl9 := faceit.PlayerStats{KD: 1.0, ADR: 78, Headshots: 45, WinRate: 50, EntrySuccess: 0.50, Clutch1v1: 0.40}
	lvl6 := faceit.PlayerStats{KD: 1.25, ADR: 88, Headshots: 50, WinRate: 56, EntrySuccess: 0.55, Clutch1v1: 0.45}
	rows := Compare(lvl9, lvl6, 1800, 1250)

	for _, r := range rows {
		if r.AdjA != r.A {
			t.Errorf("%s: у сильнейшего (эталонное лобби) значение не должно меняться: %v → %v", r.Name, r.A, r.AdjA)
		}
		if !r.Adjusted {
			if r.AdjB != r.B {
				t.Errorf("%s: показатель без поправки изменился", r.Name)
			}
			continue
		}
		if r.B <= r.A || r.AdjB >= r.AdjA {
			t.Errorf("%s: сырые %.2f vs %.2f, с учётом лобби %.2f vs %.2f — должен выигрывать 9 уровень", r.Name, r.A, r.B, r.AdjA, r.AdjB)
		}
	}
	if s9, s6 := Strength(1800, 1.0, 50, 100), Strength(1250, 1.25, 56, 100); s9 <= s6 {
		t.Errorf("сила: 9 уровень %d, 6 уровень %d — 9-й должен быть выше", s9, s6)
	}
}

// Если игрок 6 уровня реально разносит своё лобби, он может догнать — модель не «запрещает» это.
func TestStrengthDominantLowerLevel(t *testing.T) {
	if s := Strength(1250, 2.0, 75, 100); s < 1800 {
		t.Errorf("K/D 2.0 и 75%% побед на 1250 ELO — играет как минимум на 1800, получили %d", s)
	}
}

func TestAdjustHelpers(t *testing.T) {
	if f := lobbyFactor(1000, 2000); math.Abs(f-0.5) > 1e-9 {
		t.Errorf("1000 ELO разницы — коэффициент 0.5, получили %v", f)
	}
	if p := percent(50, 0.5); math.Abs(p-33.333) > 0.01 { // 1:1 → 0.5:1 → 33%
		t.Errorf("50%% в лобби вдвое сложнее — 33%%, получили %.2f", p)
	}
	if p := percent(100, 1); p > 99 {
		t.Errorf("проценты не выходят за 99: %v", p)
	}
	if s := Strength(2000, 1.0, 50, 100); s != 2000 {
		t.Errorf("K/D 1 и 50%% — играет ровно на свой ELO: %d", s)
	}
	if s := Strength(2000, 3.0, 90, 0); s != 2000 {
		t.Errorf("без матчей — просто ELO: %d", s)
	}
}
