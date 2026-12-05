package stats

import (
	"sort"
	"strings"

	"faceit-stats/internal/faceit"
)

// TeamOnMap — команда на одной карте: все матчи её игроков на этой карте вместе.
type TeamOnMap struct {
	Matches int     `json:"matches"`
	WinRate float64 `json:"win_rate"`
	Players int     `json:"players"` // сколько игроков сыграли на карте хотя бы ExperiencedMatches матчей
}

// PickMap — карта в пике: обе команды и перевес первой (в процентах винрейта).
type PickMap struct {
	Map  string    `json:"map"`
	A    TeamOnMap `json:"a"`
	B    TeamOnMap `json:"b"`
	Edge *float64  `json:"edge"` // A − B; nil — у кого-то мало матчей, сравнивать рано
}

// ExperiencedMatches — с какого числа матчей на карте игрок «её знает».
const ExperiencedMatches = 10

// MinTeamMapMatches — меньше матчей у команды на карте — перевес не считаем.
const MinTeamMapMatches = 20

// mapKey — общий вид названия: "de_mirage", "Mirage" → "mirage"; "Dust II" и "Dust2" → "dust2".
func mapKey(name string) string {
	name = strings.TrimPrefix(strings.ToLower(name), "de_")
	name = strings.ReplaceAll(name, " ii", "2")
	var b strings.Builder
	for _, r := range name {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		}
	}
	return b.String()
}

// PickMaps сравнивает две команды по картам. teamA, teamB — карты каждого игрока (за всё время).
// pool — карты матча; пусто — все карты, на которых кто-то играл.
// Сначала карты с самым большим перевесом (в любую сторону) — там решение очевиднее.
func PickMaps(teamA, teamB [][]faceit.MapStats, pool []string) []PickMap {
	a := teamTotals(teamA)
	b := teamTotals(teamB)

	if len(pool) == 0 {
		seen := map[string]bool{}
		for _, totals := range []map[string]*teamTotal{a, b} {
			for _, t := range totals {
				if !seen[t.key] {
					seen[t.key] = true
					pool = append(pool, t.name)
				}
			}
		}
	}

	out := make([]PickMap, 0, len(pool))
	for _, name := range pool {
		key := mapKey(name)
		pm := PickMap{Map: name, A: a[key].result(), B: b[key].result()}
		if pm.A.Matches >= MinTeamMapMatches && pm.B.Matches >= MinTeamMapMatches {
			edge := pm.A.WinRate - pm.B.WinRate
			pm.Edge = &edge
		}
		out = append(out, pm)
	}
	sort.SliceStable(out, func(i, j int) bool {
		ei, ej := absEdge(out[i].Edge), absEdge(out[j].Edge)
		if ei != ej {
			return ei > ej
		}
		return out[i].Map < out[j].Map
	})
	return out
}

type teamTotal struct {
	key, name        string
	matches, players int
	wins             float64
}

func (t *teamTotal) result() TeamOnMap {
	if t == nil || t.matches == 0 {
		return TeamOnMap{}
	}
	return TeamOnMap{Matches: t.matches, WinRate: t.wins / float64(t.matches) * 100, Players: t.players}
}

func teamTotals(team [][]faceit.MapStats) map[string]*teamTotal {
	totals := map[string]*teamTotal{}
	for _, player := range team {
		for _, m := range player {
			key := mapKey(m.Map)
			t, ok := totals[key]
			if !ok {
				t = &teamTotal{key: key, name: m.Map}
				totals[key] = t
			}
			t.matches += m.Matches
			t.wins += m.WinRate / 100 * float64(m.Matches) // винрейт × матчи = победы
			if m.Matches >= ExperiencedMatches {
				t.players++
			}
		}
	}
	return totals
}

func absEdge(e *float64) float64 {
	if e == nil {
		return -1 // карты без сравнения — в конец
	}
	if *e < 0 {
		return -*e
	}
	return *e
}
