package faceit

import "strconv"

type PlayerStats struct {
	Matches      int
	WinRate      float64
	KD           float64
	ADR          float64
	Headshots    float64
	EntryRate    float64
	EntrySuccess float64
	SniperRate   float64
	FlashSuccess float64
	UtilityDmg   float64
	Clutch1v1    float64
}

// num достаёт число из сырых данных, даже если FACEIT прислал его строкой
func (s *Stats) num(key string) float64 {
	switch v := s.Lifetime[key].(type) {
	case float64:
		return v
	case string:
		f, err := strconv.ParseFloat(v, 64)
		if err != nil {
			return 0
		}
		return f
	}
	return 0
}

func (s *Stats) Summary() PlayerStats {
	return PlayerStats{
		Matches:      int(s.num("Matches")),
		WinRate:      s.num("Win Rate %"),
		KD:           s.num("Average K/D Ratio"),
		ADR:          s.num("ADR"),
		Headshots:    s.num("Average Headshots %"),
		EntryRate:    s.num("Entry Rate"),
		EntrySuccess: s.num("Entry Success Rate"),
		SniperRate:   s.num("Sniper Kill Rate"),
		FlashSuccess: s.num("Flash Success Rate"),
		UtilityDmg:   s.num("Utility Damage per Round"),
		Clutch1v1:    s.num("1v1 Win Rate"),
	}
}
