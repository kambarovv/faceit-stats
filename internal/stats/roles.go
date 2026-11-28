package stats

import "faceit-stats/internal/faceit"

func MainRole(ps faceit.PlayerStats) string {
	switch {
	case ps.SniperRate >= 0.30:
		return "sniper"
	case ps.EntryRate >= 0.25 && ps.EntrySuccess >= 0.50:
		return "entry"
	case ps.FlashSuccess >= 0.50 && ps.UtilityDmg >= 5:
		return "support"
	default:
		return "rifler"
	}
}
