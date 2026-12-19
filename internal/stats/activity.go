package stats

import (
	"sort"
	"time"

	"faceit-stats/internal/faceit"
)

// Календарь активности («квадратики по дням», как на GitHub) и «ты сейчас против тебя в прошлом».

// Day — один день календаря: сколько матчей сыграно и сколько из них выиграно.
// Дни без матчей не отдаём — сайт сам рисует пустые клетки.
type Day struct {
	Date    string `json:"date"` // "2026-03-14" в часовом поясе игрока
	Matches int    `json:"matches"`
	Wins    int    `json:"wins"`
}

// Activity раскладывает матчи по дням (в поясе loc), дни — по порядку, от старых к новым.
func Activity(matches []faceit.Match, loc *time.Location) []Day {
	byDate := map[string]*Day{}
	for _, m := range matches {
		if m.PlayedAt.IsZero() {
			continue // у матча нет времени — не знаем, в какой день его поставить
		}
		date := m.PlayedAt.In(loc).Format(time.DateOnly)
		d := byDate[date]
		if d == nil {
			d = &Day{Date: date}
			byDate[date] = d
		}
		d.Matches++
		if m.Result {
			d.Wins++
		}
	}
	days := make([]Day, 0, len(byDate))
	for _, d := range byDate {
		days = append(days, *d)
	}
	// Строки "2006-01-02" сортируются по алфавиту так же, как по дате.
	sort.Slice(days, func(i, j int) bool { return days[i].Date < days[j].Date })
	return days
}

// PastFormMatches — сколько матчей берём для формы «тогда» и «сейчас» (как форма в профиле).
const PastFormMatches = 20

// MinPastMatches — меньше матчей в прошлом — сравнивать не с чем, форма будет случайной.
const MinPastMatches = 5

// FormBefore — форма за последние n матчей, сыгранных до момента before.
// matches — сначала новые (так их отдаёт FACEIT). nil — таких матчей меньше MinPastMatches.
func FormBefore(matches []faceit.Match, before time.Time, n int) *Form {
	var picked []faceit.Match
	for _, m := range matches {
		if m.PlayedAt.IsZero() || !m.PlayedAt.Before(before) {
			continue
		}
		picked = append(picked, m)
		if len(picked) == n {
			break
		}
	}
	if len(picked) < MinPastMatches {
		return nil
	}
	f := RecentForm(picked)
	return &f
}
