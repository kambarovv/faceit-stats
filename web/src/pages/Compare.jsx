import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import CompareMaps from '../components/CompareMaps'
import MetTogether from '../components/MetTogether'
import NickField from '../components/NickField'
import { Avatar, Card, Segmented } from '../components/ui'
import { useT } from '../lang'
import { ROLES } from '../roles'
import { compareHref, go } from '../route'

const T = {
  ru: {
    // Названия строк из API → как показать человеку
    labels: {
      'HS %': 'Хедшоты',
      'Win rate %': 'Винрейт',
      'Entry success %': 'Первая дуэль',
      'Clutch 1v1 %': 'Клатчи 1 на 1',
    },
    periods: [
      { value: 'recent', label: 'Последние матчи' },
      { value: 'all', label: 'Всё время' },
    ],
    player: (level, elo, role) => `Уровень ${level} · ${elo} ELO · ${role}`,
    title: 'Сравнение игроков',
    subtitle: 'Кто сильнее и в чём — в последних матчах и за всё время',
    first: 'Первый игрок',
    second: 'Второй игрок',
    nickPlaceholder: 'Ник на FACEIT',
    loading: 'Загрузка…',
    submit: 'Сравнить',
    notFound: 'Один из игроков не найден. Проверь ники.',
    periodLabel: 'Период сравнения',
    recentNote: 'До 20 последних матчей у каждого. Первая дуэль и клатчи — только за всё время',
    allNote: 'Всё время — включая матчи CS:GO',
    tie: (a, b) => `Равенство по категориям: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} впереди по категориям: ${wins} из ${total}`,
  },
  en: {
    labels: {
      'HS %': 'Headshots',
      'Win rate %': 'Win rate',
      'Entry success %': 'Opening duels',
      'Clutch 1v1 %': '1v1 clutches',
    },
    periods: [
      { value: 'recent', label: 'Recent matches' },
      { value: 'all', label: 'All time' },
    ],
    player: (level, elo, role) => `Level ${level} · ${elo} ELO · ${role}`,
    title: 'Compare players',
    subtitle: 'Who\'s stronger and where — in recent matches and over all time',
    first: 'First player',
    second: 'Second player',
    nickPlaceholder: 'FACEIT nickname',
    loading: 'Loading…',
    submit: 'Compare',
    notFound: 'One of the players wasn\'t found. Check the nicknames.',
    periodLabel: 'Comparison period',
    recentNote: 'Up to the last 20 matches each. Opening duels and clutches — all time only',
    allNote: 'All time — including CS:GO matches',
    tie: (a, b) => `Tied on categories: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} leads on categories: ${wins} of ${total}`,
  },
}

// Как форматировать каждую строку из API. Название берём из T.labels (нет — как пришло).
const FORMATS = {
  'K/D': v => v.toFixed(2),
  'ADR': v => v.toFixed(1),
  'HS %': v => `${Math.round(v)}%`,
  'Win rate %': v => `${Math.round(v)}%`,
  'Entry success %': v => `${Math.round(v)}%`,
  'Clutch 1v1 %': v => `${Math.round(v)}%`,
}

function PlayerCard({ player, color, align = 'left' }) {
  const t = useT(T)
  const roles = useT(ROLES)
  const right = align === 'right'
  return (
    <Card className={`flex flex-1 basis-72 items-center gap-4 p-6 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <Avatar src={player.avatar} size={64} ring={color} />
      <div className="flex flex-col gap-1.5">
        <span className="font-display text-2xl font-extrabold">{player.nickname}</span>
        <span className="text-sm text-muted">
          {t.player(player.level, player.elo, roles[player.role] ?? player.role)}
        </span>
      </div>
    </Card>
  )
}

// initialA, initialB — ники из адреса (#compare/<a>/<b>). Есть оба — сравниваем сразу.
export default function Compare({ initialA = '', initialB = '' }) {
  const t = useT(T)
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
        setError(err.message.includes('not found') ? 'notFound' : err.message)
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
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-1 basis-56 flex-col gap-2 text-sm text-muted">
          {t.first}
          <NickField value={a} placeholder={t.nickPlaceholder} onChange={setA}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
        </label>
        <label className="flex flex-1 basis-56 flex-col gap-2 text-sm text-muted">
          {t.second}
          <NickField value={b} placeholder={t.nickPlaceholder} onChange={setB}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
        </label>
        <button type="submit" disabled={loading}
          className="h-12 rounded-xl bg-accent px-7 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
          {loading ? t.loading : t.submit}
        </button>
      </form>

      {error && <Card className="px-6 py-5 text-soft">{error === 'notFound' ? t.notFound : error}</Card>}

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
              <Segmented label={t.periodLabel} options={t.periods} value={period} onChange={setPeriod} />
            )}
            <span className="text-sm text-muted">
              {showRecent
                ? t.recentNote
                : t.allNote}
            </span>
          </div>

          <Card className="flex flex-col p-7">
            {rows.map(row => {
              const meta = { label: t.labels[row.name] ?? row.name, fmt: FORMATS[row.name] ?? (v => v) }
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
                ? t.tie(winsA, winsB)
                : t.ahead(winsA > winsB ? data.a.nickname : data.b.nickname, Math.max(winsA, winsB), rows.length)}
            </p>
          </Card>

          <MetTogether key={`${data.a.nickname}/${data.b.nickname}`} a={data.a.nickname} b={data.b.nickname} />

          <CompareMaps maps={data.maps} nickA={data.a.nickname} nickB={data.b.nickname} />
        </>
      )}
    </div>
  )
}
