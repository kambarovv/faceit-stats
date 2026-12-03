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

// ratio делит одну итоговую сумму на другую: num / den.
// FACEIT присылает готовые доли округлёнными ("Entry Success Rate": "0.5" вместо 0.498),
// а округление может сменить роль игрока на пороге. Поэтому считаем точно из сумм,
// а готовое поле fallback берём, только если сумм нет.
func ratio(m map[string]any, num, den, fallback string) float64 {
	n, hasNum := m[num] // «v, ok := map[key]» — ok = false, если такого ключа нет
	if d := toFloat(m[den]); hasNum && d > 0 {
		return toFloat(n) / d
	}
	return toFloat(m[fallback])
}

// winRate — процент побед: Wins / Matches * 100. "Win Rate %" приходит целым числом ("51").
func winRate(m map[string]any) float64 {
	_, hasWins := m["Wins"]
	if matches := toFloat(m["Matches"]); hasWins && matches > 0 {
		return toFloat(m["Wins"]) / matches * 100
	}
	return toFloat(m["Win Rate %"])
}

// Summary — статистика за всё время.
//
// Что на самом деле лежит в полях FACEIT (проверено по суммам):
//   - "K/D Ratio" и "Total Headshots %" — СУММЫ по матчам; делим на "Matches" → среднее за матч.
//     K/D везде (форма, карты) считаем так же — средним K/D за матч, иначе сравнивать нельзя.
//   - "Sniper Kill Rate" — убийства с AWP на раунд, а не доля. Доля = Total Sniper Kills / все убийства.
//   - Раундовые показатели (ADR, энтри, утилити) есть только для матчей с расширенной статистикой,
//     поэтому делим на "Total Rounds with extended stats".
func (s *Stats) Summary() PlayerStats {
	lt := s.Lifetime
	const rounds = "Total Rounds with extended stats"
	return PlayerStats{
		Matches:      int(s.num("Matches")),
		WinRate:      winRate(lt),
		KD:           ratio(lt, "K/D Ratio", "Matches", "Average K/D Ratio"),
		ADR:          ratio(lt, "Total Damage", rounds, "ADR"),
		Headshots:    ratio(lt, "Total Headshots %", "Matches", "Average Headshots %"),
		EntryRate:    ratio(lt, "Total Entry Count", rounds, "Entry Rate"),
		EntrySuccess: ratio(lt, "Total Entry Wins", "Total Entry Count", "Entry Success Rate"),
		SniperRate:   ratio(lt, "Total Sniper Kills", "Total Kills with extended stats", "Sniper Kill Rate per Round"),
		FlashSuccess: ratio(lt, "Total Flash Successes", "Total Flash Count", "Flash Success Rate"),
		UtilityDmg:   ratio(lt, "Total Utility Damage", rounds, "Utility Damage per Round"),
		Clutch1v1:    ratio(lt, "Total 1v1 Wins", "Total 1v1 Count", "1v1 Win Rate"),
	}
}
