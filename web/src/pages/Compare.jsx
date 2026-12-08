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
    stronger: nick => `С учётом уровня соперников сильнее ${nick}`,
    even: 'С учётом уровня соперников — примерно на равных',
    strength: (nick, elo) => `${nick}: игра тянет на ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} играет против соперников сильнее (≈ ${elo} ELO), поэтому цифры ${weak} пересчитаны под его лобби: мелкие цифры «≈» — сколько это стоило бы там. Хедшоты не пересчитываем — это манера стрельбы.`,
    sameLobby: 'Уровень соперников у обоих примерно одинаковый — сравниваем цифры как есть.',
    inLobby: v => `≈ ${v} у сильных`,
    how: 'Как считаем: FACEIT подбирает соперников по ELO. Каждые 1000 ELO разницы считаем игрой «вдвое сложнее»: K/D и шансы на победу делим на 2, ADR — примерно на 1.4 (урон падает мягче, чем K/D). Это оценка, точной формулы FACEIT не публикует.',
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
    stronger: nick => `Adjusted for opponent strength, ${nick} is stronger`,
    even: 'Adjusted for opponent strength — roughly even',
    strength: (nick, elo) => `${nick}: plays like ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} faces stronger opponents (≈ ${elo} ELO), so ${weak}'s numbers are converted to that lobby: the small "≈" numbers show what they'd be worth there. Headshots aren't converted — that's aiming style.`,
    sameLobby: 'Both face opponents of about the same level — numbers are compared as they are.',
    inLobby: v => `≈ ${v} vs stronger`,
    how: 'How it works: FACEIT matches you with opponents of similar ELO. Every 1000 ELO of difference counts as "twice as hard": K/D and the odds of winning are halved, ADR drops about 1.4× (damage falls more gently than K/D). It\'s an estimate — FACEIT doesn\'t publish an exact formula.',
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

// Число, округлённое так же, как показываем (для сравнения «кто больше»).
const FORMAT_NUM = (name, v) => parseFloat((FORMATS[name] ?? String)(v))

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
  // Победителя в строке выбираем по пересчитанным значениям (adj_a, adj_b): с учётом уровня соперников.
  // Округляем как на экране, чтобы «0.98 против 0.98» не считалось чьей-то победой.
  const winsA = rows.filter(r => FORMAT_NUM(r.name, r.adj_a) > FORMAT_NUM(r.name, r.adj_b)).length
  const winsB = rows.filter(r => FORMAT_NUM(r.name, r.adj_b) > FORMAT_NUM(r.name, r.adj_a)).length
  // «Игра тянет на N ELO» за выбранный период. Разница до 30 ELO — «на равных» (это шум).
  const strength = data ? (showRecent ? data.strength?.recent : data.strength?.all) : null
  const strongerNick = strength && Math.abs(strength.a - strength.b) > 30
    ? (strength.a > strength.b ? data.a.nickname : data.b.nickname) : null
  // У кого лобби слабее (его цифры пересчитаны). Разница до 50 ELO — лобби одинаковые.
  const eloGap = data ? data.a.elo - data.b.elo : 0
  const weakSide = Math.abs(eloGap) < 50 ? null : eloGap > 0 ? 'b' : 'a'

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

          {strength && (
            <Card className="flex flex-col gap-2 px-7 py-6">
              <p className="font-display text-lg font-bold">
                {strongerNick ? t.stronger(strongerNick) : t.even}
              </p>
              <p className="text-sm">
                <span className="text-accent">{t.strength(data.a.nickname, strength.a)}</span>
                <span className="text-muted"> · </span>
                <span className="text-rival">{t.strength(data.b.nickname, strength.b)}</span>
              </p>
              <p className="text-sm text-soft">
                {weakSide
                  ? t.lobby(data[weakSide].nickname, data[weakSide === 'a' ? 'b' : 'a'].nickname, Math.max(data.a.elo, data.b.elo))
                  : t.sameLobby}
              </p>
              <p className="text-xs text-muted">{t.how}</p>
            </Card>
          )}

          <Card className="flex flex-col p-7">
            {rows.map(row => {
              const meta = { label: t.labels[row.name] ?? row.name, fmt: FORMATS[row.name] ?? (v => v) }
              // Полоски и цвет — по пересчитанным значениям, крупные цифры — настоящие.
              const top = Math.max(row.adj_a, row.adj_b) || 1
              const aWins = FORMAT_NUM(row.name, row.adj_a) > FORMAT_NUM(row.name, row.adj_b)
              const bWins = FORMAT_NUM(row.name, row.adj_b) > FORMAT_NUM(row.name, row.adj_a)
              // Мелкая подпись «≈ X у сильных» — только у игрока из более слабого лобби и только если значение поменялось.
              const note = side => row.adjusted && weakSide === side &&
                meta.fmt(row[`adj_${side}`]) !== meta.fmt(row[side]) ? t.inLobby(meta.fmt(row[`adj_${side}`])) : null
              return (
                <div key={row.name} className="flex items-center gap-3.5 border-b border-white/5 py-3.5">
                  <span className="flex w-20 flex-none flex-col items-end">
                    <span className={`font-display text-xl tabular-nums ${aWins ? 'font-extrabold text-accent' : 'font-semibold text-muted'}`}>
                      {meta.fmt(row.a)}
                    </span>
                    {note('a') && <span className="whitespace-nowrap text-[11px] text-muted">{note('a')}</span>}
                  </span>
                  <div className="flex h-2 min-w-0 flex-1 justify-end overflow-hidden rounded-full bg-white/5">
                    <div className={`h-full rounded-full ${aWins ? 'bg-accent' : 'bg-white/20'}`}
                      style={{ width: `${(row.adj_a / top) * 100}%` }} />
                  </div>
                  <span className="w-32 flex-none text-center text-sm text-soft">{meta.label}</span>
                  <div className="flex h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5">
                    <div className={`h-full rounded-full ${bWins ? 'bg-rival' : 'bg-white/20'}`}
                      style={{ width: `${(row.adj_b / top) * 100}%` }} />
                  </div>
                  <span className="flex w-20 flex-none flex-col items-start">
                    <span className={`font-display text-xl tabular-nums ${bWins ? 'font-extrabold text-rival' : 'font-semibold text-muted'}`}>
                      {meta.fmt(row.b)}
                    </span>
                    {note('b') && <span className="whitespace-nowrap text-[11px] text-muted">{note('b')}</span>}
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
