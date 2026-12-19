import { useState } from 'react'
import { MATCH_WORDS, plural } from '../format'
import { enPlural, pl, useT } from '../lang'
import { MIN_MATCHES } from '../maps'
import { Card, Segmented } from './ui'

const T = {
  ru: {
    periods: [
      { value: 'recent', label: 'Последние 10 матчей' },
      { value: 'all', label: 'Всё время' },
    ],
    matches: n => `${n} ${plural(n, MATCH_WORDS)}`,
    notPlayed: 'не играл',
    title: 'Карты',
    hint: min => `Винрейт на каждой карте. Победителя выбираем с учётом уровня соперников (как в сравнении выше) и только если у обоих от ${min} матчей`,
    counts: (nickA, countA, nickB, countB) => ` · матчей всего: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Период сравнения карт',
    tooFew: min => `Ни на одной карте у обоих нет ${min} матчей — сравнивать рано`,
    tie: (a, b) => `Равенство по картам: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} сильнее на ${wins} из ${total} ${plural(total, ['карты', 'карт', 'карт'])}`,
  },
  en: {
    periods: [
      { value: 'recent', label: 'Last 10 matches' },
      { value: 'all', label: 'All time' },
    ],
    matches: n => `${n} ${enPlural(n, 'match', 'matches')}`,
    notPlayed: 'not played',
    title: 'Maps',
    hint: min => `Win rate on each map. The winner is picked adjusted for opponent strength (like above) and only if both have at least ${min} matches`,
    counts: (nickA, countA, nickB, countB) => ` · total matches: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Map comparison period',
    tooFew: min => `Neither player has ${min} matches on the same map yet — too early to compare`,
    tie: (a, b) => `Tied on maps: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} is stronger on ${wins} of ${total} ${enPlural(total, 'map', 'maps')}`,
  },
  uz: {
    periods: [
      { value: 'recent', label: "Oxirgi 10 ta o'yin" },
      { value: 'all', label: 'Butun vaqt' },
    ],
    matches: n => `${n} ta o'yin`,
    notPlayed: "o'ynamagan",
    title: 'Kartalar',
    hint: min => `Har bir kartadagi g'alaba foizi. G'olibni raqiblar darajasini hisobga olib tanlaymiz (yuqoridagi taqqoslashdagidek) va faqat ikkalasida kamida ${min} ta o'yin bo'lsa`,
    counts: (nickA, countA, nickB, countB) => ` · jami o'yinlar: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Kartalarni taqqoslash davri',
    tooFew: min => `Hech bir kartada ikkalasida ham ${min} ta o'yin yo'q — taqqoslashga hali erta`,
    tie: (a, b) => `Kartalar bo'yicha durang: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} ${total} ta kartadan ${wins} tasida kuchliroq`,
  },
  uk: {
    periods: [
      { value: 'recent', label: 'Останні 10 матчів' },
      { value: 'all', label: 'Весь час' },
    ],
    matches: n => `${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })}`,
    notPlayed: 'не грав',
    title: 'Карти',
    hint: min => `Вінрейт на кожній карті. Переможця обираємо з урахуванням рівня суперників (як у порівнянні вище) і лише якщо в обох від ${min} матчів`,
    counts: (nickA, countA, nickB, countB) => ` · матчів усього: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Період порівняння карт',
    tooFew: min => `На жодній карті в обох немає ${min} матчів — порівнювати зарано`,
    tie: (a, b) => `Нічия по картах: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} сильніший на ${wins} з ${total} ${pl('uk', total, { one: 'карти', few: 'карт', many: 'карт', other: 'карт' })}`,
  },
  pt: {
    periods: [
      { value: 'recent', label: 'Últimas 10 partidas' },
      { value: 'all', label: 'Todo o período' },
    ],
    matches: n => `${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    notPlayed: 'não jogou',
    title: 'Mapas',
    hint: min => `Win rate em cada mapa. O vencedor é escolhido levando em conta o nível dos adversários (como na comparação acima) e só se os dois tiverem pelo menos ${min} partidas`,
    counts: (nickA, countA, nickB, countB) => ` · total de partidas: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Período da comparação de mapas',
    tooFew: min => `Nenhum mapa tem ${min} partidas dos dois ainda — cedo demais pra comparar`,
    tie: (a, b) => `Empate nos mapas: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} é mais forte em ${wins} de ${total} ${pl('pt', total, { one: 'mapa', other: 'mapas' })}`,
  },
  es: {
    periods: [
      { value: 'recent', label: 'Últimas 10 partidas' },
      { value: 'all', label: 'Todo el tiempo' },
    ],
    matches: n => `${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    notPlayed: 'no jugado',
    title: 'Mapas',
    hint: min => `Winrate en cada mapa. El ganador se elige teniendo en cuenta el nivel de los rivales (como en la comparación de arriba) y solo si ambos tienen al menos ${min} partidas`,
    counts: (nickA, countA, nickB, countB) => ` · partidas en total: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Periodo de comparación de mapas',
    tooFew: min => `Ningún mapa tiene aún ${min} partidas de ambos — es pronto para comparar`,
    tie: (a, b) => `Empate en mapas: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} es más fuerte en ${wins} de ${total} ${pl('es', total, { one: 'mapa', other: 'mapas' })}`,
  },
  de: {
    periods: [
      { value: 'recent', label: 'Letzte 10 Matches' },
      { value: 'all', label: 'Gesamt' },
    ],
    matches: n => `${n} ${pl('de', n, { one: 'Spiel', other: 'Spiele' })}`,
    notPlayed: 'nicht gespielt',
    title: 'Maps',
    hint: min => `Winrate auf jeder Map. Der Sieger wird unter Berücksichtigung der Gegnerstärke bestimmt (wie im Vergleich oben) und nur, wenn beide mindestens ${min} Spiele haben`,
    counts: (nickA, countA, nickB, countB) => ` · Spiele insgesamt: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Zeitraum des Map-Vergleichs',
    tooFew: min => `Auf keiner Map haben beide schon ${min} Spiele — zu früh zum Vergleichen`,
    tie: (a, b) => `Gleichstand bei den Maps: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} ist auf ${wins} von ${total} ${pl('de', total, { one: 'Map', other: 'Maps' })} stärker`,
  },
  pl: {
    periods: [
      { value: 'recent', label: 'Ostatnie 10 meczów' },
      { value: 'all', label: 'Cały czas' },
    ],
    matches: n => `${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })}`,
    notPlayed: 'nie grał',
    title: 'Mapy',
    hint: min => `Winrate na każdej mapie. Zwycięzcę wybieramy z uwzględnieniem poziomu przeciwników (jak w porównaniu wyżej) i tylko wtedy, gdy obaj mają co najmniej ${min} meczów`,
    counts: (nickA, countA, nickB, countB) => ` · mecze łącznie: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Okres porównania map',
    tooFew: min => `Na żadnej mapie obaj nie mają jeszcze ${min} meczów — za wcześnie na porównanie`,
    tie: (a, b) => `Remis na mapach: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick} jest lepszy na ${wins} z ${total} ${pl('pl', total, { one: 'mapy', few: 'map', many: 'map', other: 'map' })}`,
  },
  tr: {
    periods: [
      { value: 'recent', label: 'Son 10 maç' },
      { value: 'all', label: 'Tüm zamanlar' },
    ],
    matches: n => `${n} maç`,
    notPlayed: 'oynamadı',
    title: 'Haritalar',
    hint: min => `Her haritadaki kazanma oranı. Kazananı rakiplerin seviyesini hesaba katarak seçiyoruz (yukarıdaki karşılaştırmadaki gibi) ve sadece ikisinin de en az ${min} maçı varsa`,
    counts: (nickA, countA, nickB, countB) => ` · toplam maç: ${nickA} — ${countA}, ${nickB} — ${countB}`,
    periodLabel: 'Harita karşılaştırma dönemi',
    tooFew: min => `Hiçbir haritada ikisinin de ${min} maçı yok — karşılaştırmak için erken`,
    tie: (a, b) => `Haritalarda beraberlik: ${a} — ${b}`,
    stronger: (nick, wins, total) => `${nick}, ${total} haritanın ${wins} tanesinde daha güçlü`,
  },
}

// Объединяем карты обоих игроков: сначала те, где вместе сыграно больше всего.
function joinMaps(a, b) {
  const rows = new Map()
  for (const m of a) rows.set(m.map, { map: m.map, a: m, b: null })
  for (const m of b) rows.set(m.map, { ...(rows.get(m.map) ?? { map: m.map, a: null }), b: m })
  const total = r => (r.a?.matches ?? 0) + (r.b?.matches ?? 0)
  return [...rows.values()].sort((x, y) => total(y) - total(x))
}

// Винрейт с учётом уровня соперников, округлённый как на экране. Нет пересчёта — как есть.
const adj = s => Math.round(s.adj_win_rate ?? s.win_rate)

// Одна сторона строки: винрейт крупно, под ним матчи и K/D.
function Side({ stats, wins, color, right = false }) {
  const t = useT(T)
  const winColor = color === 'accent' ? 'text-accent' : 'text-rival'
  return (
    <div className={`flex w-[5.5rem] flex-none flex-col sm:w-28 ${right ? 'items-start text-left' : 'items-end text-right'}`}>
      <span className={`font-display text-xl tabular-nums ${wins ? `font-extrabold ${winColor}` : 'font-semibold text-muted'}`}>
        {stats ? `${Math.round(stats.win_rate)}%` : '—'}
      </span>
      <span className="whitespace-nowrap text-xs text-muted tabular-nums">
        {stats ? t.matches(stats.matches) : t.notPlayed}
      </span>
      {stats && <span className="whitespace-nowrap text-xs text-muted tabular-nums">K/D {stats.kd.toFixed(2)}</span>}
    </div>
  )
}

function Bar({ stats, wins, color, right = false }) {
  const fill = wins ? (color === 'accent' ? 'bg-accent' : 'bg-rival') : 'bg-white/20'
  return (
    <div className={`hidden h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5 sm:flex ${right ? '' : 'justify-end'}`}
      aria-hidden="true">
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${Math.min(stats?.win_rate ?? 0, 100)}%` }} />
    </div>
  )
}

// maps = { a: { all, recent }, b: { all, recent } } — как в ответе /api/compare.
export default function CompareMaps({ maps, nickA, nickB }) {
  const t = useT(T)
  // По умолчанию — всё время: за последние 10 матчей на карту выходит 1–2 игры, лучшую и худшую не выбрать.
  const [period, setPeriod] = useState('all')
  if (!maps || (!maps.a.all?.length && !maps.b.all?.length)) return null

  // «Последние» — только если у обоих матчи загрузились и они есть.
  const hasRecent = maps.a.recent?.length > 0 && maps.b.recent?.length > 0
  const showRecent = hasRecent && period === 'recent'
  const key = showRecent ? 'recent' : 'all'
  const min = MIN_MATCHES[key]
  const rows = joinMaps(maps.a[key] ?? [], maps.b[key] ?? [])

  // Если у кого-то матчей меньше 10, точное число пишем в подписи ниже.
  const countA = maps.a.recent?.reduce((s, m) => s + m.matches, 0) ?? 0
  const countB = maps.b.recent?.reduce((s, m) => s + m.matches, 0) ?? 0

  // Шаг 1: на каждой карте решаем, кто сильнее. Сравниваем, только если у обоих достаточно матчей.
  const judged = rows.map(row => {
    const fair = row.a?.matches >= min && row.b?.matches >= min
    return {
      ...row,
      fair,
      // adj_win_rate — винрейт в лобби сильнейшего из двух (считает сервер, stats/compare.go).
      aWins: fair && adj(row.a) > adj(row.b),
      bWins: fair && adj(row.b) > adj(row.a),
    }
  })
  // Шаг 2: итоги.
  const comparable = judged.filter(r => r.fair).length
  const winsA = judged.filter(r => r.aWins).length
  const winsB = judged.filter(r => r.bWins).length

  let summary = t.tooFew(min)
  if (comparable > 0) {
    summary = winsA === winsB
      ? t.tie(winsA, winsB)
      : t.stronger(winsA > winsB ? nickA : nickB, Math.max(winsA, winsB), comparable)
  }

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t.title}</h2>
        <p className="text-sm text-muted">
          {t.hint(min)}
          {showRecent && (countA < 10 || countB < 10) ? t.counts(nickA, countA, nickB, countB) : ''}
        </p>
      </div>
      {hasRecent && (
        <Segmented label={t.periodLabel} options={t.periods} value={period} onChange={setPeriod} />
      )}
      <div className="flex flex-col">
        {judged.map(row => (
          <div key={row.map} className="flex items-center justify-between gap-2 border-b border-white/5 py-3.5 sm:gap-3">
            <Side stats={row.a} wins={row.aWins} color="accent" />
            <Bar stats={row.a} wins={row.aWins} color="accent" />
            <span className="min-w-0 flex-1 text-center text-sm font-semibold sm:w-28 sm:flex-none">{row.map}</span>
            <Bar stats={row.b} wins={row.bWins} color="rival" right />
            <Side stats={row.b} wins={row.bWins} color="rival" right />
          </div>
        ))}
        <p className="pt-4 text-sm text-muted">{summary}</p>
      </div>
    </Card>
  )
}
