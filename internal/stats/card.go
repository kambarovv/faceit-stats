package stats

import (
	"math"
	"strconv"

	"faceit-stats/internal/faceit"
)

// Карточка игрока «как в FIFA»: шесть оценок 30–99 и общий рейтинг.
// Оценка — показатель, переведённый на шкалу: значение «как у среднего игрока FACEIT» → 50,
// «как у сильного про» → 95. Пороги подобраны на глаз по живым профилям — это игра, а не наука.

type Card struct {
	Overall int `json:"overall"`
	Aim     int `json:"aim"`     // K/D и хедшоты
	Impact  int `json:"impact"`  // ADR — урон за раунд
	Entry   int `json:"entry"`   // как часто и как удачно открывает раунд
	Clutch  int `json:"clutch"`  // клатчи 1 на 1
	Utility int `json:"utility"` // флешки и урон гранатами
	Form    int `json:"form"`    // последние матчи: K/D и винрейт
}

// scale переводит значение x в оценку: lo → 50, hi → 95, дальше в обе стороны по той же линии,
// но не ниже 30 и не выше 99.
func scale(x, lo, hi float64) float64 {
	v := 50 + (x-lo)/(hi-lo)*45
	return math.Max(30, math.Min(99, v))
}

func avg(vals ...float64) float64 {
	sum := 0.0
	for _, v := range vals {
		sum += v
	}
	return sum / float64(len(vals))
}

// PlayerCard считает карточку. recent — форма за последние матчи (nil — берём «за всё время»).
// elo нужен для общего рейтинга: K/D и ADR показывают силу относительно своего лобби
// (FACEIT подбирает соперников по ELO), поэтому без ELO игрок 4-го уровня почти догоняет 10-й.
func PlayerCard(ps faceit.PlayerStats, recent *Form, elo int) Card {
	formKD, formWR := ps.KD, ps.WinRate
	if recent != nil && recent.Matches > 0 {
		formKD, formWR = recent.KD, recent.WinRate
	}
	aim := avg(scale(ps.KD, 0.9, 1.5), scale(ps.Headshots, 35, 60))
	impact := scale(ps.ADR, 65, 100)
	entry := avg(scale(ps.EntryRate, 0.12, 0.30), scale(ps.EntrySuccess, 0.40, 0.60))
	clutch := scale(ps.Clutch1v1, 0.30, 0.70)
	utility := avg(scale(ps.FlashSuccess, 0.35, 0.60), scale(ps.UtilityDmg, 2, 8))
	form := avg(scale(formKD, 0.9, 1.5), scale(formWR, 40, 65))

	// Игра: стрельба и урон важнее всего, форма — следом, роли — понемногу.
	play := aim*0.25 + impact*0.25 + form*0.2 + entry*0.1 + clutch*0.1 + utility*0.1
	// Общий рейтинг: 60% — игра, 40% — ELO (1000 ELO → 50, 3500 → 95).
	overall := play*0.6 + scale(float64(elo), 1000, 3500)*0.4
	return Card{
		Overall: round(overall), Aim: round(aim), Impact: round(impact), Entry: round(entry),
		Clutch: round(clutch), Utility: round(utility), Form: round(form),
	}
}

func round(v float64) int { return int(math.Round(v)) }

// Badge — значок достижения. Текст значка — на сайте (на двух языках), здесь только id и деталь.
type Badge struct {
	ID    string `json:"id"`
	Value string `json:"value,omitempty"` // карта для map_master, длина серии для streak
}

// Badges — значки игрока. matches — последние матчи (сначала новые), maps — карты за всё время.
func Badges(ps faceit.PlayerStats, level int, recent *Form, matches []faceit.Match, maps []faceit.MapStats) []Badge {
	var out []Badge
	add := func(ok bool, id, value string) {
		if ok {
			out = append(out, Badge{ID: id, Value: value})
		}
	}
	add(level == 10, "max_level", "")
	add(ps.Matches >= 1000, "veteran", "")
	add(ps.Headshots >= 55, "headhunter", "")
	add(ps.Matches >= 50 && ps.Clutch1v1 >= 0.55, "clutch", "")
	add(ps.EntryRate >= 0.20 && ps.EntrySuccess >= 0.55, "opener", "")
	add(ps.SniperRate >= 0.35, "awp", "")
	add(ps.FlashSuccess >= 0.55, "flash", "")
	add(recent != nil && recent.Matches >= 10 && recent.KD >= 1.3, "on_fire", "")

	// Серия побед прямо сейчас: считаем с последнего матча, пока не встретится поражение.
	streak := 0
	for _, m := range matches {
		if !m.Result {
			break
		}
		streak++
	}
	add(streak >= 5, "streak", strconv.Itoa(streak))

	// Мастер карты: от 50 матчей и от 60% побед. Берём карту с лучшим винрейтом.
	best := -1.0
	bestMap := ""
	for _, m := range maps {
		if m.Matches >= 50 && m.WinRate >= 60 && m.WinRate > best {
			best, bestMap = m.WinRate, m.Map
		}
	}
	add(bestMap != "", "map_master", bestMap)
	return out
}
