import { useState } from 'react'
import { useLang, useT } from '../lang'
import { MIN_MATCHES, recentLabel, vetoAdvice } from '../maps'
import { Card, Segmented } from './ui'

const T = {
  ru: {
    best: 'Лучшая',
    worst: 'Худшая',
    allTime: 'Всё время',
    title: 'Карты',
    // «от 3 матчей», «от 10 матчей» — после «от» нужна такая форма, plural здесь не подходит
    hint: min => `Лучшая и худшая — по винрейту, среди карт от ${min} матчей`,
    pick: 'Выбирать:',
    ban: 'Банить:',
    avg: n => `средний винрейт — ${n}%, всё время`,
    periodLabel: 'Период статистики по картам',
    map: 'Карта',
    matches: 'Матчей',
    winRate: 'Винрейт',
  },
  en: {
    best: 'Best',
    worst: 'Worst',
    allTime: 'All time',
    title: 'Maps',
    hint: min => `Best and worst by win rate, among maps with ${min}+ matches`,
    pick: 'Pick:',
    ban: 'Ban:',
    avg: n => `average win rate ${n}%, all time`,
    periodLabel: 'Map stats period',
    map: 'Map',
    matches: 'Matches',
    winRate: 'Win rate',
  },
  uz: {
    best: 'Eng yaxshi',
    worst: 'Eng yomon',
    allTime: 'Butun vaqt',
    title: 'Kartalar',
    hint: min => `Eng yaxshi va eng yomoni — g'alaba foizi bo'yicha, kamida ${min} ta o'yin o'ynalgan kartalar orasidan`,
    pick: 'Tanla:',
    ban: 'Banla:',
    avg: n => `o'rtacha g'alaba foizi — ${n}%, butun vaqt`,
    periodLabel: "Kartalar statistikasi davri",
    map: 'Karta',
    matches: "O'yinlar",
    winRate: "G'alaba %",
  },
  uk: {
    best: 'Найкраща',
    worst: 'Найгірша',
    allTime: 'Весь час',
    title: 'Карти',
    hint: min => `Найкраща й найгірша — за вінрейтом, серед карт від ${min} матчів`,
    pick: 'Обирати:',
    ban: 'Банити:',
    avg: n => `середній вінрейт — ${n}%, весь час`,
    periodLabel: 'Період статистики по картах',
    map: 'Карта',
    matches: 'Матчів',
    winRate: 'Вінрейт',
  },
  pt: {
    best: 'Melhor',
    worst: 'Pior',
    allTime: 'Todo o período',
    title: 'Mapas',
    hint: min => `Melhor e pior pelo win rate, entre mapas com ${min}+ partidas`,
    pick: 'Pick:',
    ban: 'Ban:',
    avg: n => `win rate médio de ${n}%, todo o período`,
    periodLabel: 'Período das estatísticas de mapas',
    map: 'Mapa',
    matches: 'Partidas',
    winRate: 'Win rate',
  },
  es: {
    best: 'Mejor',
    worst: 'Peor',
    allTime: 'Todo el tiempo',
    title: 'Mapas',
    hint: min => `Mejor y peor por winrate, entre mapas con ${min}+ partidas`,
    pick: 'Pickea:',
    ban: 'Banea:',
    avg: n => `winrate medio del ${n}%, todo el tiempo`,
    periodLabel: 'Periodo de estadísticas de mapas',
    map: 'Mapa',
    matches: 'Partidas',
    winRate: 'Winrate',
  },
  de: {
    best: 'Beste',
    worst: 'Schlechteste',
    allTime: 'Gesamt',
    title: 'Maps',
    hint: min => `Beste und schlechteste nach Winrate, unter Maps mit ${min}+ Spielen`,
    pick: 'Picken:',
    ban: 'Bannen:',
    avg: n => `Ø-Winrate ${n}%, gesamt`,
    periodLabel: 'Zeitraum der Map-Statistik',
    map: 'Map',
    matches: 'Matches',
    winRate: 'Winrate',
  },
  pl: {
    best: 'Najlepsza',
    worst: 'Najgorsza',
    allTime: 'Cały czas',
    title: 'Mapy',
    hint: min => `Najlepsza i najgorsza według winrate'u, spośród map z co najmniej ${min} meczami`,
    pick: 'Wybieraj:',
    ban: 'Banuj:',
    avg: n => `średni winrate ${n}%, cały czas`,
    periodLabel: 'Okres statystyk map',
    map: 'Mapa',
    matches: 'Mecze',
    winRate: 'Winrate',
  },
  tr: {
    best: 'En iyi',
    worst: 'En kötü',
    allTime: 'Tüm zamanlar',
    title: 'Haritalar',
    hint: min => `En iyi ve en kötü, en az ${min} maç oynanan haritalar arasında kazanma oranına göre`,
    pick: 'Seç:',
    ban: 'Banla:',
    avg: n => `ortalama kazanma oranı %${n}, tüm zamanlar`,
    periodLabel: 'Harita istatistikleri dönemi',
    map: 'Harita',
    matches: 'Maç',
    winRate: 'Kazanma oranı',
  },
}

// Лучшая и худшая карта по винрейту (только если подходящих карт хотя бы две).
function bestWorst(maps, min) {
  const enough = maps.filter(m => m.matches >= min)
  if (enough.length < 2) return {}
  const sorted = [...enough].sort((a, b) => b.win_rate - a.win_rate)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]
  if (best.win_rate === worst.win_rate) return {}
  return { best: best.map, worst: worst.map }
}

function Tag({ kind }) {
  const t = useT(T)
  const best = kind === 'best'
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${best ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
      {best ? t.best : t.worst}
    </span>
  )
}

// maps — за всё время, recentMaps — за последние 10 матчей (считает бэкенд; null — матчи не загрузились).
export default function MapStats({ maps: allMaps, recentMaps }) {
  const t = useT(T)
  const { lang } = useLang()
  // По умолчанию — всё время: за последние 10 матчей на карту выходит 1–2 игры, лучшую и худшую не выбрать.
  const [period, setPeriod] = useState('all')
  if (!allMaps?.length) return null

  const hasRecent = recentMaps?.length > 0
  const showRecent = hasRecent && period === 'recent'
  const maps = showRecent ? recentMaps : allMaps
  const min = showRecent ? MIN_MATCHES.recent : MIN_MATCHES.all
  const { best, worst } = bestWorst(maps, min)
  const veto = vetoAdvice(allMaps, recentMaps)
  const pct = m => `${m.map} (${Math.round(m.win_rate)}%)`

  const periods = [
    { value: 'recent', label: hasRecent ? recentLabel(recentMaps, lang) : '' },
    { value: 'all', label: t.allTime },
  ]

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t.title}</h2>
        <p className="text-sm text-muted">
          {t.hint(min)}
        </p>
      </div>
      {veto && (
        <div className="flex flex-wrap gap-x-8 gap-y-2 rounded-2xl bg-white/[0.03] px-5 py-4 text-sm">
          {veto.pick.length > 0 && (
            <span><span className="font-semibold text-accent">{t.pick}</span> {veto.pick.map(pct).join(', ')}</span>
          )}
          {veto.ban && (
            <span><span className="font-semibold text-loss">{t.ban}</span> {pct(veto.ban)}</span>
          )}
          <span className="text-muted">{t.avg(Math.round(veto.avg))}</span>
        </div>
      )}
      {hasRecent && (
        <Segmented label={t.periodLabel} options={periods} value={period} onChange={setPeriod} />
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm sm:min-w-140">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="px-2 py-3 font-medium">{t.map}</th>
              <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">{t.matches}</th>
              <th scope="col" className="px-2 py-3 font-medium sm:w-2/5">{t.winRate}</th>
              <th scope="col" className="px-2 py-3 font-medium">K/D</th>
              <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">ADR</th>
            </tr>
          </thead>
          <tbody>
            {maps.map(m => {
              const isBest = m.map === best
              const isWorst = m.map === worst
              return (
                <tr key={m.map} className="border-t border-white/5">
                  <td className="px-2 py-3.5">
                    <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold">{m.map}</span>
                      {isBest && <Tag kind="best" />}
                      {isWorst && <Tag kind="worst" />}
                    </span>
                    {/* На телефоне столбцов «матчи» и ADR нет — показываем их мелко под картой. */}
                    <span className="block text-xs text-muted tabular-nums sm:hidden">{t.matches}: {m.matches} · ADR {m.adr.toFixed(0)}</span>
                  </td>
                  <td className="hidden px-2 py-3.5 tabular-nums text-soft sm:table-cell">{m.matches}</td>
                  <td className="px-2 py-3.5">
                    <span className="flex items-center gap-3">
                      <span className="w-10 flex-none tabular-nums">{Math.round(m.win_rate)}%</span>
                      <span className="hidden h-2 flex-1 overflow-hidden rounded-full bg-white/5 sm:block" aria-hidden="true">
                        <span className={`block h-full rounded-full ${isBest ? 'bg-accent' : isWorst ? 'bg-loss' : 'bg-white/25'}`}
                          style={{ width: `${Math.min(m.win_rate, 100)}%` }} />
                      </span>
                    </span>
                  </td>
                  <td className="px-2 py-3.5 tabular-nums">{m.kd.toFixed(2)}</td>
                  <td className="hidden px-2 py-3.5 tabular-nums sm:table-cell">{m.adr.toFixed(1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
