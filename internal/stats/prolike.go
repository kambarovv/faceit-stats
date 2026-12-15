package stats

import (
	"math"

	"faceit-stats/internal/faceit"
)

// «На какого про ты похож»: сравниваем СТИЛЬ игры, а не силу. K/D, ADR и винрейт сюда не входят —
// у про они выше просто потому, что он сильнее, и «похожим» оказывался бы тот, у кого K/D пониже.
// Берём то, что описывает манеру: доля AWP, хедшоты, как часто идёт первым и выигрывает первую дуэль,
// флешки и урон гранатами.

// styleFeature — один показатель стиля. Scale — «заметная разница» между игроками:
// разница на Scale считается за одну единицу непохожести.
type styleFeature struct {
	ID    string
	Scale float64
	Get   func(faceit.PlayerStats) float64
}

// Масштабы подобраны по живым профилям (обычные игроки и про): примерно разброс между разными стилями.
var styleFeatures = []styleFeature{
	{"awp", 0.10, func(s faceit.PlayerStats) float64 { return s.SniperRate }},       // доля убийств с AWP
	{"headshots", 8, func(s faceit.PlayerStats) float64 { return s.Headshots }},     // % хедшотов
	{"entry_rate", 0.05, func(s faceit.PlayerStats) float64 { return s.EntryRate }}, // как часто первым в бой
	{"entry_success", 0.08, func(s faceit.PlayerStats) float64 { return s.EntrySuccess }},
	{"flash_success", 0.08, func(s faceit.PlayerStats) float64 { return s.FlashSuccess }},
	{"utility_damage", 1.5, func(s faceit.PlayerStats) float64 { return s.UtilityDmg }},
}

// MinStyleMatches — меньше матчей — стиль ещё не сложился, сравнивать нечего.
const MinStyleMatches = 20

// StyleSimilarity — насколько похожи стили двух игроков, 0–100%.
// d — среднеквадратичная разница в «единицах непохожести»; сходство = e^(−d²/2):
// d = 0 → 100%, d = 0.5 → 88%, d = 1 → 61%, d = 2 → 14%.
func StyleSimilarity(a, b faceit.PlayerStats) int {
	sum := 0.0
	for _, f := range styleFeatures {
		diff := (f.Get(a) - f.Get(b)) / f.Scale
		sum += diff * diff
	}
	d2 := sum / float64(len(styleFeatures))
	return int(math.Round(100 * math.Exp(-d2/2)))
}

// StyleValues — показатели стиля по id (для таблицы «ты и про» на сайте).
func StyleValues(s faceit.PlayerStats) map[string]float64 {
	out := make(map[string]float64, len(styleFeatures))
	for _, f := range styleFeatures {
		out[f.ID] = f.Get(s)
	}
	return out
}
