package stats

import (
	"math"
	"testing"
)

func TestSummarizeTeam(t *testing.T) {
	s := SummarizeTeam([]TeamMember{
		{Elo: 2000, Strength: 2100, KD: 1.2, ADR: 85, HS: 50, WinRate: 55, Role: "rifler"},
		{Elo: 1000, Strength: 900, KD: 0.8, ADR: 65, HS: 40, WinRate: 45, Role: "sniper"},
	})
	if s.AvgElo != 1500 || s.Strength != 1500 {
		t.Errorf("средний ELO %d, сила %d — ждали 1500 и 1500", s.AvgElo, s.Strength)
	}
	if math.Abs(s.AvgKD-1.0) > 1e-9 || s.AvgADR != 75 || s.AvgWinRate != 50 {
		t.Errorf("средние: K/D %v, ADR %v, винрейт %v", s.AvgKD, s.AvgADR, s.AvgWinRate)
	}
	if s.Roles["rifler"] != 1 || s.Roles["sniper"] != 1 {
		t.Errorf("роли: %v", s.Roles)
	}
	if len(s.MissingRole) != 2 || s.MissingRole[0] != "entry" || s.MissingRole[1] != "support" {
		t.Errorf("не хватает ролей: %v — ждали [entry support]", s.MissingRole)
	}
	if e := SummarizeTeam(nil); e.AvgElo != 0 || e.Roles == nil || e.MissingRole == nil {
		t.Error("пустая команда — нулевая сводка без nil (иначе в JSON будет null)")
	}
}

func TestWinChance(t *testing.T) {
	if c := WinChance(1500, 1500); c != 50 {
		t.Errorf("равные команды: %v, ждали 50", c)
	}
	if c := WinChance(1900, 1500); math.Abs(c-90.9) > 0.1 {
		t.Errorf("+400: %v, ждали ~90.9", c)
	}
	if a, b := WinChance(1700, 1500), WinChance(1500, 1700); math.Abs(a+b-100) > 1e-9 {
		t.Errorf("шансы A и B в сумме не 100: %v + %v", a, b)
	}
}
