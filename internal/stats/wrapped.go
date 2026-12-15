package stats

import (
	"sort"
	"time"

	"faceit-stats/internal/faceit"
)

// «Итоги года» (как Spotify Wrapped): что было у игрока за год — по всем матчам с 1 января.
// Только расчёт: на вход матчи, на выход цифры. Тексты и «звание года» — на сайте (два языка).

type Wrapped struct {
	Year      int     `json:"year"`
	Matches   int     `json:"matches"`
	Wins      int     `json:"wins"`
	WinRate   float64 `json:"win_rate"`
	Kills     int     `json:"kills"`
	KD        float64 `json:"kd"`
	ADR       float64 `json:"adr"`
	Headshots float64 `json:"headshots"`
	Truncated bool    `json:"truncated"` // матчей больше faceit.MaxYearMatches — считали по последним

	BestMonth    *MonthStat       `json:"best_month"`    // лучший винрейт среди месяцев с 10+ матчами
	BusiestMonth *MonthStat       `json:"busiest_month"` // больше всего матчей
	TopMap       *faceit.MapStats `json:"top_map"`       // чаще всего играл
	BestMap      *faceit.MapStats `json:"best_map"`      // лучший винрейт среди карт с 10+ матчами
	BestMatch    *faceit.Match    `json:"best_match"`    // больше всего убийств за матч
	WinStreak    int              `json:"win_streak"`    // самая длинная серия побед
	LossStreak   int              `json:"loss_streak"`   // самая длинная серия поражений
	FavDay       int              `json:"fav_day"`       // день недели с большинством матчей: 0 — воскресенье
	FavTime      string           `json:"fav_time"`      // morning (6–12), day (12–18), evening (18–24), night (0–6)
	Title        string           `json:"title"`         // «звание года» — id, текст на сайте
	Mate         *Mate            `json:"mate"`          // напарник года (заполняет обработчик)
}

type MonthStat struct {
	Month   int     `json:"month"` // 1–12
	Matches int     `json:"matches"`
	WinRate float64 `json:"win_rate"`
}

// MinWrappedSample — от скольких матчей месяц или карта может быть «лучшим».
const MinWrappedSample = 10

// YearRecap считает итоги. matches — матчи года (порядок любой), loc — часовой пояс игрока
// для «любимого дня» и «времени игры».
func YearRecap(year int, matches []faceit.Match, loc *time.Location) Wrapped {
	w := Wrapped{Year: year, Matches: len(matches)}
	if len(matches) == 0 {
		return w
	}

	// Те же формулы, что в форме и профиле: K/D — среднее за матч, ADR — урон / раунды.
	f := RecentForm(matches)
	w.WinRate, w.KD, w.ADR, w.Headshots = f.WinRate, f.KD, f.ADR, f.Headshots

	// Матчи по времени — от старых к новым, чтобы считать серии.
	sorted := append([]faceit.Match(nil), matches...)
	sort.SliceStable(sorted, func(i, j int) bool { return sorted[i].PlayedAt.Before(sorted[j].PlayedAt) })

	months := map[int]*MonthStat{}
	monthWins := map[int]int{}
	var days [7]int
	times := map[string]int{}
	win, loss := 0, 0
	for i := range sorted {
		m := sorted[i]
		w.Kills += m.Kills
		if m.Result {
			w.Wins++
			win, loss = win+1, 0
		} else {
			win, loss = 0, loss+1
		}
		w.WinStreak = max(w.WinStreak, win)
		w.LossStreak = max(w.LossStreak, loss)

		if w.BestMatch == nil || m.Kills > w.BestMatch.Kills {
			w.BestMatch = &sorted[i]
		}
		if m.PlayedAt.IsZero() {
			continue
		}
		t := m.PlayedAt.In(loc)
		mon := int(t.Month())
		if months[mon] == nil {
			months[mon] = &MonthStat{Month: mon}
		}
		months[mon].Matches++
		if m.Result {
			monthWins[mon]++
		}
		days[t.Weekday()]++
		times[timeOfDay(t.Hour())]++
	}

	for mon, ms := range months {
		ms.WinRate = float64(monthWins[mon]) / float64(ms.Matches) * 100
		if w.BusiestMonth == nil || ms.Matches > w.BusiestMonth.Matches ||
			(ms.Matches == w.BusiestMonth.Matches && ms.Month < w.BusiestMonth.Month) {
			w.BusiestMonth = ms
		}
		if ms.Matches >= MinWrappedSample && (w.BestMonth == nil || ms.WinRate > w.BestMonth.WinRate ||
			(ms.WinRate == w.BestMonth.WinRate && ms.Month < w.BestMonth.Month)) {
			w.BestMonth = ms
		}
	}
	for d, n := range days {
		if n > days[w.FavDay] {
			w.FavDay = d
		}
	}
	for _, name := range []string{"morning", "day", "evening", "night"} {
		if times[name] > times[w.FavTime] {
			w.FavTime = name
		}
	}

	maps := MapsFromMatches(matches) // уже отсортированы: больше матчей — выше
	if len(maps) > 0 {
		w.TopMap = &maps[0]
	}
	for i := range maps {
		if maps[i].Matches >= MinWrappedSample && (w.BestMap == nil || maps[i].WinRate > w.BestMap.WinRate) {
			w.BestMap = &maps[i]
		}
	}

	w.Title = yearTitle(w)
	return w
}

func timeOfDay(hour int) string {
	switch {
	case hour < 6:
		return "night"
	case hour < 12:
		return "morning"
	case hour < 18:
		return "day"
	default:
		return "evening"
	}
}

// yearTitle — «звание года»: первое подходящее по порядку (самое яркое — выше).
func yearTitle(w Wrapped) string {
	switch {
	case w.Matches >= 50 && w.KD >= 1.4:
		return "terminator" // K/D 1.4+ весь год
	case w.WinStreak >= 10:
		return "unstoppable" // серия из 10+ побед
	case w.Matches >= 500:
		return "no_life" // 500+ матчей за год
	case w.FavTime == "night":
		return "night_owl" // чаще всего играет ночью
	case w.Matches >= 30 && w.WinRate >= 58:
		return "winner" // 58%+ побед
	case w.Headshots >= 55:
		return "headhunter"
	case w.LossStreak >= 8 && w.WinRate >= 50:
		return "comeback" // была чёрная полоса, но год в плюсе
	default:
		return "grinder" // просто играл и рос
	}
}
