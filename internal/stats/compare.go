package stats

import (
	"math"

	"faceit-stats/internal/faceit"
)

// Сравнение двух игроков С УЧЁТОМ УРОВНЯ СОПЕРНИКОВ.
//
// FACEIT подбирает соперников по ELO: игрок на 1800 играет против ~1800, на 1250 — против ~1250.
// Поэтому «сырые» K/D 1.4 у 6-го уровня и K/D 1.0 у 9-го нельзя сравнивать напрямую:
// у 9-го соперники намного сильнее. Мы пересчитываем показатели слабейшего из двух игроков так,
// будто он играл в лобби сильнейшего, и уже после этого решаем, кто лучше.

// EloDoubling — сколько ELO разницы делают игру «в два раза сложнее»: K/D и ADR падают в 2 раза,
// шансы на победу (победы/поражения) — тоже в 2 раза. Точных данных FACEIT не публикует —
// это разумная оценка; поменяешь здесь — поменяется всё сравнение.
const EloDoubling = 1000.0

// Row — строка сравнения. A, B — как есть; AdjA, AdjB — в лобби сильнейшего (у него не меняется).
// Adjusted = false — показатель не зависит от силы соперников (хедшоты), Adj* = A, B.
type Row struct {
	Name     string  `json:"name"`
	A        float64 `json:"a"`
	B        float64 `json:"b"`
	AdjA     float64 `json:"adj_a"`
	AdjB     float64 `json:"adj_b"`
	Adjusted bool    `json:"adjusted"`
}

// lobbyFactor — во сколько раз «легче» лобби игрока, чем эталонное (ref — ELO сильнейшего).
// elo == ref → 1; на 1000 ELO ниже → 0.5.
func lobbyFactor(elo, ref int) float64 {
	return math.Pow(2, float64(elo-ref)/EloDoubling)
}

// ratio — K/D: умножаем на коэффициент лобби. В лобби вдвое сложнее K/D падает вдвое.
func ratio(v, f float64) float64 { return v * f }

// damage — ADR. K/D — это убийства, делённые на смерти: в сильном лобби убийств меньше
// И смертей больше, поэтому K/D падает вдвое, а каждая часть — примерно в √2 ≈ 1.4 раза.
// Урон идёт вместе с убийствами, поэтому ADR меняем на корень из коэффициента.
func damage(v, f float64) float64 { return v * math.Sqrt(f) }

// percent — винрейт и другие проценты: пересчитываем шансы (60% = 60:40 = 1.5),
// умножаем на коэффициент и переводим обратно в проценты. Так 90% не превратится в 130%.
func percent(p, f float64) float64 {
	p = math.Max(1, math.Min(99, p))
	odds := p / (100 - p) * f
	return odds / (1 + odds) * 100
}

type adjuster func(v, f float64) float64

func row(name string, a, b float64, fa, fb float64, adj adjuster) Row {
	r := Row{Name: name, A: a, B: b, AdjA: a, AdjB: b}
	if adj != nil {
		r.Adjusted = true
		r.AdjA = adj(a, fa)
		r.AdjB = adj(b, fb)
	}
	return r
}

// factors — коэффициенты лобби обоих игроков относительно сильнейшего из них.
func factors(eloA, eloB int) (float64, float64) {
	ref := max(eloA, eloB)
	return lobbyFactor(eloA, ref), lobbyFactor(eloB, ref)
}

// Compare — сравнение за всё время. eloA, eloB — текущий ELO (уровень соперников).
func Compare(a, b faceit.PlayerStats, eloA, eloB int) []Row {
	fa, fb := factors(eloA, eloB)
	return []Row{
		row("K/D", a.KD, b.KD, fa, fb, ratio),
		row("ADR", a.ADR, b.ADR, fa, fb, damage),
		row("HS %", a.Headshots, b.Headshots, fa, fb, nil),
		row("Win rate %", a.WinRate, b.WinRate, fa, fb, percent),
		row("Entry success %", a.EntrySuccess*100, b.EntrySuccess*100, fa, fb, percent),
		row("Clutch 1v1 %", a.Clutch1v1*100, b.Clutch1v1*100, fa, fb, percent),
	}
}

// CompareForm сравнивает форму за последние матчи.
// Энтри и клатчей в данных матчей нет, поэтому строк меньше, чем в Compare.
func CompareForm(a, b Form, eloA, eloB int) []Row {
	fa, fb := factors(eloA, eloB)
	return []Row{
		row("K/D", a.KD, b.KD, fa, fb, ratio),
		row("ADR", a.ADR, b.ADR, fa, fb, damage),
		row("HS %", a.Headshots, b.Headshots, fa, fb, nil),
		row("Win rate %", a.WinRate, b.WinRate, fa, fb, percent),
	}
}

// Strength — «игра тянет на N ELO»: ELO игрока плюс поправка за то, как уверенно он играет
// в своём лобби. K/D 1.0 и 50% побед — играет ровно на свой ELO. K/D 2.0 — как будто лобби
// на EloDoubling слабее него, значит, тянет на +EloDoubling (половина веса), и так же винрейт.
// matches — на скольких матчах посчитано: на 3 матчах поправка почти не учитывается (случайность).
func Strength(elo int, kd, winRate float64, matches int) int {
	if matches <= 0 {
		return elo
	}
	kd = math.Max(0.3, math.Min(3, kd))
	p := math.Max(10, math.Min(90, winRate))
	perf := 0.5*math.Log2(kd) + 0.5*math.Log2(p/(100-p))
	weight := float64(matches) / float64(matches+10)
	return elo + int(math.Round(EloDoubling*perf*weight))
}

// InLobbyRatio — K/D игрока с ELO elo, пересчитанный в лобби с ELO ref (рейтинг друзей).
func InLobbyRatio(v float64, elo, ref int) float64 { return ratio(v, lobbyFactor(elo, ref)) }

// InLobbyPercent — процент (винрейт, первые дуэли, клатчи), пересчитанный в лобби с ELO ref.
func InLobbyPercent(p float64, elo, ref int) float64 { return percent(p, lobbyFactor(elo, ref)) }
