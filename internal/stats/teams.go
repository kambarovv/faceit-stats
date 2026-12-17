package stats

import "math"

// TeamMember — то, что нужно от игрока для сводки по команде.
type TeamMember struct {
	Elo      int
	Strength int // «игра тянет на N ELO» — см. Strength
	KD       float64
	ADR      float64
	HS       float64
	WinRate  float64
	Role     string
}

// TeamSummary — команда целиком: средние цифры, роли и сила.
type TeamSummary struct {
	AvgElo      int            `json:"avg_elo"`
	Strength    int            `json:"strength"` // средняя «сила с учётом лобби»
	AvgKD       float64        `json:"avg_kd"`
	AvgADR      float64        `json:"avg_adr"`
	AvgHS       float64        `json:"avg_hs"`
	AvgWinRate  float64        `json:"avg_win_rate"`
	Roles       map[string]int `json:"roles"`        // роль → сколько игроков
	MissingRole []string       `json:"missing_role"` // каких ролей нет совсем (снайпер, энтри, саппорт)
}

// keyRoles — роли, без которых команде тяжело. Райфлеры есть почти всегда, их не проверяем.
var keyRoles = []string{"sniper", "entry", "support"}

// SummarizeTeam — средние по игрокам команды. Пустая команда → нулевая сводка.
func SummarizeTeam(members []TeamMember) TeamSummary {
	s := TeamSummary{Roles: map[string]int{}, MissingRole: []string{}}
	if len(members) == 0 {
		return s
	}
	var elo, str int
	for _, m := range members {
		elo += m.Elo
		str += m.Strength
		s.AvgKD += m.KD
		s.AvgADR += m.ADR
		s.AvgHS += m.HS
		s.AvgWinRate += m.WinRate
		s.Roles[m.Role]++
	}
	n := float64(len(members))
	s.AvgElo = int(math.Round(float64(elo) / n))
	s.Strength = int(math.Round(float64(str) / n))
	s.AvgKD /= n
	s.AvgADR /= n
	s.AvgHS /= n
	s.AvgWinRate /= n
	for _, r := range keyRoles {
		if s.Roles[r] == 0 {
			s.MissingRole = append(s.MissingRole, r)
		}
	}
	return s
}

// WinChance — шанс команды A победить B, в процентах, по формуле Эло:
// 1 / (1 + 10^((B − A) / 400)). Равные команды → 50%, +400 к силе → ~91%.
func WinChance(strengthA, strengthB int) float64 {
	return 100 / (1 + math.Pow(10, float64(strengthB-strengthA)/400))
}
