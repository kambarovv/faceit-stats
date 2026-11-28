package stats

import "faceit-stats/internal/faceit"

type Row struct {
	Name string
	A    float64
	B    float64
}

func Compare(a, b faceit.PlayerStats) []Row {
	return []Row{
		{"K/D", a.KD, b.KD},
		{"ADR", a.ADR, b.ADR},
		{"HS %", a.Headshots, b.Headshots},
		{"Винрейт %", a.WinRate, b.WinRate},
		{"Энтри успех %", a.EntrySuccess * 100, b.EntrySuccess * 100},
		{"Клатчи 1v1 %", a.Clutch1v1 * 100, b.Clutch1v1 * 100},
	}
}
