package faceit

import "sort"

// MapStats — статистика игрока на одной карте за всё время.
type MapStats struct {
	Map       string  `json:"map"`
	Matches   int     `json:"matches"`
	WinRate   float64 `json:"win_rate"`
	KD        float64 `json:"kd"`
	ADR       float64 `json:"adr"`
	Headshots float64 `json:"headshots"`
	// AdjWinRate — винрейт в лобби соперника посильнее (только в сравнении; см. stats/compare.go).
	AdjWinRate *float64 `json:"adj_win_rate,omitempty"`
}

// Maps возвращает статистику по картам 5v5, сначала самые сыгранные.
func (s *Stats) Maps() []MapStats {
	maps := make([]MapStats, 0, len(s.Segments))
	for _, seg := range s.Segments {
		if seg.Type != "Map" || seg.Mode != "5v5" {
			continue
		}
		matches := int(toFloat(seg.Stats["Matches"]))
		if matches == 0 {
			continue
		}
		// Те же формулы, что и для статистики за всё время (см. Summary): точно из сумм.
		maps = append(maps, MapStats{
			Map:     seg.Label,
			Matches: matches,
			WinRate: winRate(seg.Stats),
			KD:      ratio(seg.Stats, "K/D Ratio", "Matches", "Average K/D Ratio"),
			// "Rounds" включает раунды CS:GO, где урон не записан, — делим только на раунды с уроном.
			ADR:       ratio(seg.Stats, "Total Damage", "Total Rounds with extended stats", "ADR"),
			Headshots: ratio(seg.Stats, "Total Headshots %", "Matches", "Average Headshots %"),
		})
	}
	// sort.Slice сортирует по нашему правилу: больше матчей — выше.
	sort.Slice(maps, func(i, j int) bool { return maps[i].Matches > maps[j].Matches })
	return maps
}
