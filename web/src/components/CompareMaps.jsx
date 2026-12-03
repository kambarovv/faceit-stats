import { useState } from 'react'
import { MATCH_WORDS, plural } from '../format'
import { MIN_MATCHES } from '../maps'
import { Card, Segmented } from './ui'

const PERIODS = [
  { value: 'recent', label: 'Последние 10 матчей' },
  { value: 'all', label: 'Всё время' },
]

// Объединяем карты обоих игроков: сначала те, где вместе сыграно больше всего.
function joinMaps(a, b) {
  const rows = new Map()
  for (const m of a) rows.set(m.map, { map: m.map, a: m, b: null })
  for (const m of b) rows.set(m.map, { ...(rows.get(m.map) ?? { map: m.map, a: null }), b: m })
  const total = r => (r.a?.matches ?? 0) + (r.b?.matches ?? 0)
  return [...rows.values()].sort((x, y) => total(y) - total(x))
}

// Одна сторона строки: винрейт крупно, под ним матчи и K/D.
function Side({ stats, wins, color, right = false }) {
  const winColor = color === 'accent' ? 'text-accent' : 'text-rival'
  return (
    <div className={`flex w-24 flex-none flex-col sm:w-28 ${right ? 'items-start text-left' : 'items-end text-right'}`}>
      <span className={`font-display text-xl tabular-nums ${wins ? `font-extrabold ${winColor}` : 'font-semibold text-muted'}`}>
        {stats ? `${Math.round(stats.win_rate)}%` : '—'}
      </span>
      <span className="whitespace-nowrap text-xs text-muted tabular-nums">
        {stats ? `${stats.matches} ${plural(stats.matches, MATCH_WORDS)}` : 'не играл'}
      </span>
      {stats && <span className="whitespace-nowrap text-xs text-muted tabular-nums">K/D {stats.kd.toFixed(2)}</span>}
    </div>
  )
}

function Bar({ stats, wins, color, right = false }) {
  const fill = wins ? (color === 'accent' ? 'bg-accent' : 'bg-rival') : 'bg-white/20'
  return (
    <div className={`flex h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5 ${right ? '' : 'justify-end'}`}
      aria-hidden="true">
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${Math.min(stats?.win_rate ?? 0, 100)}%` }} />
    </div>
  )
}

// maps = { a: { all, recent }, b: { all, recent } } — как в ответе /api/compare.
export default function CompareMaps({ maps, nickA, nickB }) {
  const [period, setPeriod] = useState('recent')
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
      aWins: fair && row.a.win_rate > row.b.win_rate,
      bWins: fair && row.b.win_rate > row.a.win_rate,
    }
  })
  // Шаг 2: итоги.
  const comparable = judged.filter(r => r.fair).length
  const winsA = judged.filter(r => r.aWins).length
  const winsB = judged.filter(r => r.bWins).length

  let summary = `Ни на одной карте у обоих нет ${min} матчей — сравнивать рано`
  if (comparable > 0) {
    summary = winsA === winsB
      ? `Равенство по картам: ${winsA} — ${winsB}`
      : `${winsA > winsB ? nickA : nickB} сильнее на ${Math.max(winsA, winsB)} из ${comparable} ${plural(comparable, ['карты', 'карт', 'карт'])}`
  }

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">Карты</h2>
        <p className="text-sm text-muted">
          Винрейт на каждой карте. Победителя выбираем, только если у обоих от {min} матчей
          {showRecent && (countA < 10 || countB < 10) ? ` · матчей всего: ${nickA} — ${countA}, ${nickB} — ${countB}` : ''}
        </p>
      </div>
      {hasRecent && (
        <Segmented label="Период сравнения карт" options={PERIODS} value={period} onChange={setPeriod} />
      )}
      <div className="flex flex-col">
        {judged.map(row => (
          <div key={row.map} className="flex items-center gap-3 border-b border-white/5 py-3.5">
            <Side stats={row.a} wins={row.aWins} color="accent" />
            <Bar stats={row.a} wins={row.aWins} color="accent" />
            <span className="w-20 flex-none text-center text-sm font-semibold sm:w-28">{row.map}</span>
            <Bar stats={row.b} wins={row.bWins} color="rival" right />
            <Side stats={row.b} wins={row.bWins} color="rival" right />
          </div>
        ))}
        <p className="pt-4 text-sm text-muted">{summary}</p>
      </div>
    </Card>
  )
}
