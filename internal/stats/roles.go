package stats

import "faceit-stats/internal/faceit"

// MainRole определяет основную роль по статистике за всё время.
// SniperRate — доля убийств с AWP (раньше по ошибке бралось число AWP-убийств на раунд).
// Снайпер — у кого с AWP хотя бы 35% всех убийств: у райфлеров это обычно 2–10%.
func MainRole(ps faceit.PlayerStats) string {
	switch {
	case ps.SniperRate >= 0.35:
		return "sniper"
	case ps.EntryRate >= 0.25 && ps.EntrySuccess >= 0.50:
		return "entry"
	case ps.FlashSuccess >= 0.50 && ps.UtilityDmg >= 5:
		return "support"
	default:
		return "rifler"
	}
}
