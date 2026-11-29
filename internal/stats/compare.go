package stats

import "faceit-stats/internal/faceit"

type Row struct {
	Name string  `json:"name"`
	A    float64 `json:"a"`
	B    float64 `json:"b"`
}

func Compare(a, b faceit.PlayerStats) []Row {
	return []Row{
		{"K/D", a.KD, b.KD},
		{"ADR", a.ADR, b.ADR},
		{"HS %", a.Headshots, b.Headshots},
		{"Win rate %", a.WinRate, b.WinRate},
		{"Entry success %", a.EntrySuccess * 100, b.EntrySuccess * 100},
		{"Clutch 1v1 %", a.Clutch1v1 * 100, b.Clutch1v1 * 100},
	}
}

// CompareForm сравнивает форму за последние матчи.
// Энтри и клатчей в данных матчей нет, поэтому строк меньше, чем в Compare.
func CompareForm(a, b Form) []Row {
	return []Row{
		{"K/D", a.KD, b.KD},
		{"ADR", a.ADR, b.ADR},
		{"HS %", a.Headshots, b.Headshots},
		{"Win rate %", a.WinRate, b.WinRate},
	}
}
