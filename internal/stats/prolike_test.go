package stats

import (
	"testing"

	"faceit-stats/internal/faceit"
)

func TestStyleSimilarity(t *testing.T) {
	rifler := faceit.PlayerStats{SniperRate: 0.05, Headshots: 50, EntryRate: 0.16, EntrySuccess: 0.55, FlashSuccess: 0.42, UtilityDmg: 3.2, KD: 1.0}
	if got := StyleSimilarity(rifler, rifler); got != 100 {
		t.Errorf("сам с собой: %d, ждали 100", got)
	}
	// Сила (K/D, ADR, винрейт) на сходство не влияет — только стиль.
	stronger := rifler
	stronger.KD, stronger.ADR, stronger.WinRate = 1.6, 110, 65
	if got := StyleSimilarity(rifler, stronger); got != 100 {
		t.Errorf("тот же стиль, выше K/D: %d, ждали 100", got)
	}
	sniper := rifler
	sniper.SniperRate, sniper.Headshots = 0.45, 30
	close := rifler
	close.Headshots = 54
	if a, b := StyleSimilarity(rifler, close), StyleSimilarity(rifler, sniper); a <= b || a < 90 || b > 30 {
		t.Errorf("райфлер похож на райфлера (%d%%) сильнее, чем на снайпера (%d%%)", a, b)
	}
}
