import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import CompareMaps from '../components/CompareMaps'
import NickField from '../components/NickField'
import { Avatar, Card, Segmented } from '../components/ui'
import { ROLES } from '../roles'
import { compareHref, go } from '../route'

// Названия строк из API → как показать человеку
const LABELS = {
  'K/D': { label: 'K/D', fmt: v => v.toFixed(2) },
  'ADR': { label: 'ADR', fmt: v => v.toFixed(1) },
  'HS %': { label: 'Хедшоты', fmt: v => `${Math.round(v)}%` },
  'Win rate %': { label: 'Винрейт', fmt: v => `${Math.round(v)}%` },
  'Entry success %': { label: 'Первая дуэль', fmt: v => `${Math.round(v)}%` },
  'Clutch 1v1 %': { label: 'Клатчи 1 на 1', fmt: v => `${Math.round(v)}%` },
}

const PERIODS = [
  { value: 'recent', label: 'Последние матчи' },
  { value: 'all', label: 'Всё время' },
]

function PlayerCard({ player, color, align = 'left' }) {
  const right = align === 'right'
  return (
    <Card className={`flex flex-1 basis-72 items-center gap-4 p-6 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <Avatar src={player.avatar} size={64} ring={color} />
      <div className="flex flex-col gap-1.5">
        <span className="font-display text-2xl font-extrabold">{player.nickname}</span>
        <span className="text-sm text-muted">
          Уровень {player.level} · {player.elo} ELO · {ROLES[player.role] ?? player.role}
        </span>
      </div>
    </Card>
  )
}

// initialA, initialB — ники из адреса (#compare/<a>/<b>). Есть оба — сравниваем сразу.
export default function Compare({ initialA = '', initialB = '' }) {
  const [a, setA] = useState(initialA)
  const [b, setB] = useState(initialB)
  const [data, setData] = useState(null)
  const ready = Boolean(initialA && initialB)
  const [loading, setLoading] = useState(ready)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('recent')
  // Какую пару сравнивать. Новый объект — новый запрос (даже для тех же ников).
  const [pair, setPair] = useState(() => (ready ? { a: initialA, b: initialB } : null))

  useEffect(() => {
    if (!pair) return
    let ignore = false
    const q = `a=${encodeURIComponent(pair.a)}&b=${encodeURIComponent(pair.b)}`
    getJSON(`/api/compare?${q}`)
      .then(d => { if (!ignore) setData(d) })
      .catch(err => {
        if (ignore) return
        setError(err.message.includes('not found') ? 'Один из игроков не найден. Проверь ники.' : err.message)
        setData(null)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [pair])

  function onSubmit(e) {
    e.preventDefault()
    const na = a.trim()
    const nb = b.trim()
    if (!na || !nb) return
    // Другие ники — меняем адрес (ссылкой на сравнение можно поделиться). Те же — просто обновляем.
    if (na !== initialA || nb !== initialB) {
      go(compareHref(na, nb))
      return
    }
    setLoading(true)
    setError('')
    setPair({ a: na, b: nb })
  }

  // recent_rows = null, если у кого-то из игроков форма не загрузилась — тогда только «всё время».
  const hasRecent = Boolean(data?.recent_rows)
  const showRecent = hasRecent && period === 'recent'
  const rows = data ? (showRecent ? data.recent_rows : data.rows) : []
  const winsA = rows.filter(r => r.a > r.b).length
  const winsB = rows.filter(r => r.b > r.a).length

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Сравнение игроков</h1>
        <p className="text-muted">Кто сильнее и в чём — в последних матчах и за всё время</p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-1 basis-56 flex-col gap-2 text-sm text-muted">
          Первый игрок
          <NickField value={a} placeholder="Ник на FACEIT" onChange={setA}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
        </label>
        <label className="flex flex-1 basis-56 flex-col gap-2 text-sm text-muted">
          Второй игрок
          <NickField value={b} placeholder="Ник на FACEIT" onChange={setB}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
        </label>
        <button type="submit" disabled={loading}
          className="h-12 rounded-xl bg-accent px-7 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
          {loading ? 'Загрузка…' : 'Сравнить'}
        </button>
      </form>

      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-5">
            <PlayerCard player={data.a} color="accent" />
            <div aria-hidden="true"
              className="flex h-13 w-13 items-center justify-center rounded-full bg-white/5 font-display text-sm font-extrabold text-soft">
              VS
            </div>
            <PlayerCard player={data.b} color="rival" align="right" />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {hasRecent && (
              <Segmented label="Период сравнения" options={PERIODS} value={period} onChange={setPeriod} />
            )}
            <span className="text-sm text-muted">
              {showRecent
                ? 'До 20 последних матчей у каждого. Первая дуэль и клатчи — только за всё время'
                : 'Всё время — включая матчи CS:GO'}
            </span>
          </div>

          <Card className="flex flex-col p-7">
            {rows.map(row => {
              const meta = LABELS[row.name] ?? { label: row.name, fmt: v => v }
              const top = Math.max(row.a, row.b) || 1
              const aWins = row.a > row.b
              const bWins = row.b > row.a
              return (
                <div key={row.name} className="flex items-center gap-3.5 border-b border-white/5 py-3.5">
                  <span className={`w-16 flex-none text-right font-display text-xl tabular-nums ${aWins ? 'font-extrabold text-accent' : 'font-semibold text-muted'}`}>
                    {meta.fmt(row.a)}
                  </span>
                  <div className="flex h-2 min-w-0 flex-1 justify-end overflow-hidden rounded-full bg-white/5">
                    <div className={`h-full rounded-full ${aWins ? 'bg-accent' : 'bg-white/20'}`}
                      style={{ width: `${(row.a / top) * 100}%` }} />
                  </div>
                  <span className="w-32 flex-none text-center text-sm text-soft">{meta.label}</span>
                  <div className="flex h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5">
                    <div className={`h-full rounded-full ${bWins ? 'bg-rival' : 'bg-white/20'}`}
                      style={{ width: `${(row.b / top) * 100}%` }} />
                  </div>
                  <span className={`w-16 flex-none font-display text-xl tabular-nums ${bWins ? 'font-extrabold text-rival' : 'font-semibold text-muted'}`}>
                    {meta.fmt(row.b)}
                  </span>
                </div>
              )
            })}
            <p className="pt-4 text-sm text-muted">
              {winsA === winsB
                ? `Равенство по категориям: ${winsA} — ${winsB}`
                : `${winsA > winsB ? data.a.nickname : data.b.nickname} впереди по категориям: ${Math.max(winsA, winsB)} из ${rows.length}`}
            </p>
          </Card>

          <CompareMaps maps={data.maps} nickA={data.a.nickname} nickB={data.b.nickname} />
        </>
      )}
    </div>
  )
}
