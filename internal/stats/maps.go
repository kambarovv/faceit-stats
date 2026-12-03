package stats

import (
	"sort"
	"strings"

	"faceit-stats/internal/faceit"
)

// RecentMapMatches — по скольким последним матчам считаем статистику карт.
const RecentMapMatches = 10

// RecentMaps — статистика по картам за последние RecentMapMatches матчей.
// Матчи приходят от новых к старым, поэтому берём первые.
func RecentMaps(matches []faceit.Match) []faceit.MapStats {
	return MapsFromMatches(matches[:min(len(matches), RecentMapMatches)])
}

// MapsFromMatches группирует матчи по картам и считает каждую карту через RecentForm —
// те же формулы, что у формы и у статистики за всё время.
// Сначала карты, где сыграно больше матчей.
func MapsFromMatches(matches []faceit.Match) []faceit.MapStats {
	byMap := map[string][]faceit.Match{}
	order := []string{} // порядок первого появления — чтобы при равенстве результат был стабильным
	for _, m := range matches {
		name := mapLabel(m.Map)
		if _, ok := byMap[name]; !ok {
			order = append(order, name)
		}
		byMap[name] = append(byMap[name], m)
	}

	maps := make([]faceit.MapStats, 0, len(order))
	for _, name := range order {
		f := RecentForm(byMap[name])
		maps = append(maps, faceit.MapStats{
			Map:       name,
			Matches:   f.Matches,
			WinRate:   f.WinRate,
			KD:        f.KD,
			ADR:       f.ADR,
			Headshots: f.Headshots,
		})
	}
	// SliceStable не переставляет карты с одинаковым числом матчей.
	sort.SliceStable(maps, func(i, j int) bool { return maps[i].Matches > maps[j].Matches })
	return maps
}

// mapLabel: "de_mirage" → "Mirage" — как названия карт в статистике за всё время.
func mapLabel(m string) string {
	name := strings.TrimPrefix(m, "de_")
	if name == "" {
		return m
	}
	return strings.ToUpper(name[:1]) + name[1:]
}
