package faceit

import "strconv"

type PlayerStats struct {
	Matches      int     `json:"matches"`
	WinRate      float64 `json:"win_rate"`
	KD           float64 `json:"kd"`
	ADR          float64 `json:"adr"`
	Headshots    float64 `json:"headshots"`
	EntryRate    float64 `json:"entry_rate"`
	EntrySuccess float64 `json:"entry_success"`
	SniperRate   float64 `json:"sniper_rate"`
	FlashSuccess float64 `json:"flash_success"`
	UtilityDmg   float64 `json:"utility_damage"`
	Clutch1v1    float64 `json:"clutch_1v1"`
}

func (s *Stats) num(key string) float64 {
	return toFloat(s.Lifetime[key])
}

// toFloat достаёт число из значения JSON: оно может прийти числом или строкой ("1.21").
func toFloat(val any) float64 {
	switch v := val.(type) {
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
