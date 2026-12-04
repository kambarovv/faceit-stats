import { useState } from 'react'
import { MIN_MATCHES, recentLabel, vetoAdvice } from '../maps'
import { Card, Segmented } from './ui'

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
  const best = kind === 'best'
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${best ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
      {best ? 'Лучшая' : 'Худшая'}
    </span>
  )
}

// maps — за всё время, recentMaps — за последние 10 матчей (считает бэкенд; null — матчи не загрузились).
export default function MapStats({ maps: allMaps, recentMaps }) {
  const [period, setPeriod] = useState('recent')
  if (!allMaps?.length) return null

  const hasRecent = recentMaps?.length > 0
  const showRecent = hasRecent && period === 'recent'
  const maps = showRecent ? recentMaps : allMaps
  const min = showRecent ? MIN_MATCHES.recent : MIN_MATCHES.all
  const { best, worst } = bestWorst(maps, min)
  const veto = vetoAdvice(allMaps, recentMaps)
  const pct = m => `${m.map} (${Math.round(m.win_rate)}%)`

  const periods = [
    { value: 'recent', label: hasRecent ? recentLabel(recentMaps) : '' },
    { value: 'all', label: 'Всё время' },
  ]

  return (
    <Card className="flex flex-col gap-5 p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">Карты</h2>
        <p className="text-sm text-muted">
          {/* «от 3 матчей», «от 10 матчей» — после «от» нужна такая форма, plural здесь не подходит */}
          Лучшая и худшая — по винрейту, среди карт от {min} матчей
        </p>
      </div>
      {veto && (
        <div className="flex flex-wrap gap-x-8 gap-y-2 rounded-2xl bg-white/[0.03] px-5 py-4 text-sm">
          {veto.pick.length > 0 && (
            <span><span className="font-semibold text-accent">Выбирать:</span> {veto.pick.map(pct).join(', ')}</span>
          )}
          {veto.ban && (
            <span><span className="font-semibold text-loss">Банить:</span> {pct(veto.ban)}</span>
          )}
          <span className="text-muted">средний винрейт — {Math.round(veto.avg)}%, всё время</span>
        </div>
      )}
      {hasRecent && (
        <Segmented label="Период статистики по картам" options={periods} value={period} onChange={setPeriod} />
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-140 border-collapse text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="px-2 py-3 font-medium">Карта</th>
              <th scope="col" className="px-2 py-3 font-medium">Матчей</th>
              <th scope="col" className="w-2/5 px-2 py-3 font-medium">Винрейт</th>
              <th scope="col" className="px-2 py-3 font-medium">K/D</th>
              <th scope="col" className="px-2 py-3 font-medium">ADR</th>
            </tr>
          </thead>
          <tbody>
            {maps.map(m => {
              const isBest = m.map === best
              const isWorst = m.map === worst
              return (
                <tr key={m.map} className="border-t border-white/5">
                  <td className="px-2 py-3.5">
                    <span className="inline-flex items-center gap-2.5">
                      <span className="font-semibold">{m.map}</span>
                      {isBest && <Tag kind="best" />}
                      {isWorst && <Tag kind="worst" />}
                    </span>
                  </td>
                  <td className="px-2 py-3.5 tabular-nums text-soft">{m.matches}</td>
                  <td className="px-2 py-3.5">
                    <span className="flex items-center gap-3">
                      <span className="w-10 flex-none tabular-nums">{Math.round(m.win_rate)}%</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/5" aria-hidden="true">
                        <span className={`block h-full rounded-full ${isBest ? 'bg-accent' : isWorst ? 'bg-loss' : 'bg-white/25'}`}
                          style={{ width: `${Math.min(m.win_rate, 100)}%` }} />
                      </span>
                    </span>
                  </td>
                  <td className="px-2 py-3.5 tabular-nums">{m.kd.toFixed(2)}</td>
                  <td className="px-2 py-3.5 tabular-nums">{m.adr.toFixed(1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
