package stats

import (
	"sort"

	"faceit-stats/internal/faceit"
)

// Mate — игрок, с которым (или против которого) часто играли.
type Mate struct {
	Nickname string  `json:"nickname"`
	Avatar   string  `json:"avatar"`
	Matches  int     `json:"matches"`
	Wins     int     `json:"wins"` // победы игрока, для которого считаем (не этого Mate)
	WinRate  float64 `json:"win_rate"`
}

// Teammates — сводка по истории матчей: с кем играет, против кого, лучший дуэт.
type Teammates struct {
	Matches   int    `json:"matches"`   // сколько матчей посмотрели
	Mates     []Mate `json:"mates"`     // частые тиммейты, сначала самые частые
	Opponents []Mate `json:"opponents"` // частые соперники
	BestDuo   *Mate  `json:"best_duo"`
	Party     Record `json:"party"` // матчи с постоянным напарником
	Solo      Record `json:"solo"`  // матчи без постоянных напарников  // лучший винрейт среди тиммейтов с MinDuoMatches+ матчей; nil — нет такого
}

// Record — сколько сыграно и выиграно.
type Record struct {
	Matches int     `json:"matches"`
	Wins    int     `json:"wins"`
	WinRate float64 `json:"win_rate"`
}

func (r *Record) add(won bool) {
	r.Matches++
	if won {
		r.Wins++
	}
	r.WinRate = float64(r.Wins) / float64(r.Matches) * 100
}

// RegularMatches — с какого числа совместных матчей тиммейт — «постоянный напарник».
// FACEIT не говорит, кто был в пати, поэтому угадываем: с незнакомцами 3 раза за 100 матчей
// почти не попадаешь.
const RegularMatches = 3

// MinDuoMatches — со сколькими совместными матчами тиммейт может быть «лучшим дуэтом».
// Меньше — случайность: 2 из 2 побед ещё ничего не значат.
const MinDuoMatches = 5

// maxMates — сколько тиммейтов и соперников показывать.
const maxMates = 8

// FindTeammates считает, с кем игрок играл в одной команде и против кого.
// Учитываем только законченные матчи, где игрок есть и известен победитель.
func FindTeammates(history []faceit.HistoryMatch, playerID string) Teammates {
	mates := map[string]*Mate{}
	opps := map[string]*Mate{}
	counted := 0

	for _, m := range history {
		side := m.SideOf(playerID)
		if side == "" || m.Winner == "" {
			continue
		}
		counted++
		won := m.Winner == side
		for s, players := range m.Teams {
			target := opps
			if s == side {
				target = mates
			}
			for _, p := range players {
				if p.ID == playerID {
					continue
				}
				mt, ok := target[p.ID]
				if !ok {
					mt = &Mate{Nickname: p.Nickname, Avatar: p.Avatar}
					target[p.ID] = mt
				}
				mt.Matches++
				if won {
					mt.Wins++
				}
			}
		}
	}

	t := Teammates{Matches: counted, Mates: top(mates), Opponents: top(opps)}

	// Второй проход: матч «в пати», если в команде был хотя бы один постоянный напарник.
	for _, m := range history {
		side := m.SideOf(playerID)
		if side == "" || m.Winner == "" {
			continue
		}
		party := false
		for _, p := range m.Teams[side] {
			if mt, ok := mates[p.ID]; ok && p.ID != playerID && mt.Matches >= RegularMatches {
				party = true
				break
			}
		}
		if party {
			t.Party.add(m.Winner == side)
		} else {
			t.Solo.add(m.Winner == side)
		}
	}
	for _, mt := range mates {
		if mt.Matches < MinDuoMatches {
			continue
		}
		rate := float64(mt.Wins) / float64(mt.Matches) * 100
		if t.BestDuo == nil || rate > t.BestDuo.WinRate || (rate == t.BestDuo.WinRate && mt.Matches > t.BestDuo.Matches) {
			best := *mt
			best.WinRate = rate
			t.BestDuo = &best
		}
	}
	return t
}

// top — самые частые (больше 1 матча: один случайный матч — не «частый»), не больше maxMates.
func top(all map[string]*Mate) []Mate {
	list := make([]Mate, 0, len(all))
	for _, m := range all {
		if m.Matches < 2 {
			continue
		}
		mt := *m
		mt.WinRate = float64(mt.Wins) / float64(mt.Matches) * 100
		list = append(list, mt)
	}
	// SliceStable + второе правило (ник) — чтобы порядок не прыгал между обновлениями страницы.
	sort.SliceStable(list, func(i, j int) bool {
		if list[i].Matches != list[j].Matches {
			return list[i].Matches > list[j].Matches
		}
		return list[i].Nickname < list[j].Nickname
	})
	if len(list) > maxMates {
		list = list[:maxMates]
	}
	return list
}

// Met — встречались ли два игрока: вместе в одной команде и друг против друга.
type Met struct {
	Checked      int `json:"checked"`  // сколько матчей игрока A посмотрели
	Together     int `json:"together"` // матчей в одной команде
	WinsTogether int `json:"wins_together"`
	Against      int `json:"against"` // матчей друг против друга
	WinsA        int `json:"wins_a"`  // из них выиграл A
}

// FindMet ищет игрока B в истории матчей игрока A.
func FindMet(historyA []faceit.HistoryMatch, idA, idB string) Met {
	var met Met
	for _, m := range historyA {
		sideA := m.SideOf(idA)
		if sideA == "" || m.Winner == "" {
			continue
		}
		met.Checked++
		sideB := m.SideOf(idB)
		switch {
		case sideB == "":
			continue
		case sideB == sideA:
			met.Together++
			if m.Winner == sideA {
				met.WinsTogether++
			}
		default:
			met.Against++
			if m.Winner == sideA {
				met.WinsA++
			}
		}
	}
	return met
}
