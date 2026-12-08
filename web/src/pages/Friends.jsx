import { useEffect, useState } from 'react'
import { useAuth } from '../useAuth'
import { Card, Segmented } from '../components/ui'
import { ROLES } from '../roles'
import { useT, useLang, locale } from '../lang'
import NickField from '../components/NickField'
import { compareHref, playerHref } from '../route'

// recentKey — рейтинг за последние матчи. У энтри, снайпера и клатчера его нет:
// в данных матчей FACEIT этих показателей нет, поэтому они всегда «за всё время».
// Названия и подписи карточек — в T.boards (по ключу), здесь только логика.
const BOARDS = [
  { key: 'kd', recentKey: 'kd_recent', fmt: v => v.toFixed(2) },
  { key: 'entry_success', fmt: v => `${Math.round(v)}%` },
  { key: 'sniper_rate', fmt: v => `${Math.round(v)}%` },
  { key: 'clutch_1v1', fmt: v => `${Math.round(v)}%` },
  { key: 'utility_damage', fmt: v => v.toFixed(1) },
  // Рост ELO не зависит от переключателя: всегда последние 7 дней из нашей истории.
  { key: 'elo_week', fmt: signed, growth: true },
]

const T = {
  ru: {
    boards: {
      kd: { title: 'Лучший райфлер', metric: 'K/D' },
      entry_success: { title: 'Лучший энтри', metric: 'Выигранные первые дуэли' },
      sniper_rate: { title: 'Лучший снайпер', metric: 'Доля убийств с AWP' },
      clutch_1v1: { title: 'Лучший клатчер', metric: 'Выигранные клатчи 1 на 1' },
      utility_damage: { title: 'Лучший саппорт', metric: 'Урон гранатами за раунд' },
      elo_week: { title: 'Больше всех вырос', metric: 'Изменение ELO' },
    },
    periods: { recent: 'Последние матчи', all: 'Всё время' },
    errors: {
      'friends limit reached (20)': 'Максимум 20 друзей',
    },
    notFound: 'Игрок не найден. Проверь ник.',
    title: 'Друзья',
    subtitle: 'Кто лучший в вашей компании — по ролям',
    lobbyNote: 'Друзья играют на разных уровнях, а FACEIT подбирает соперников по ELO. Поэтому K/D, первые дуэли и клатчи сравниваем с учётом уровня соперников: мелкое «≈» — значение в лобби самого сильного из вас, места — по нему.',
    friendNick: 'Ник друга на FACEIT',
    adding: 'Добавляю…',
    add: 'Добавить',
    loading: 'Загружаю статистику друзей…',
    empty: 'Пока никого нет. Добавь друга по нику на FACEIT.',
    periodLabel: 'Период рейтинга',
    byRole: 'Рейтинг по ролям',
    periodRecent: 'последние матчи (до 20)',
    periodAll: 'за всё время',
    since: day => `с ${day}`,
    week: 'за 7 дней',
    noHistory: 'Истории ELO пока нет — она копится раз в час.',
    noMatches: 'нет матчей',
    allPlayers: 'Все игроки',
    player: 'Игрок',
    level: 'Уровень',
    role: 'Роль',
    kdRecent: 'последние матчи',
    kdAll: 'всё время',
    actions: 'Действия',
    you: 'вы',
    compareLabel: nick => `Сравнить себя с ${nick}`,
    compareTitle: 'Сравнить со мной',
    removeLabel: nick => `Удалить ${nick} из друзей`,
    overtakesTitle: 'Обгоны за неделю',
    theyPassed: (nick, their, mine) => `${nick} теперь выше тебя по ELO: ${their} против твоих ${mine}`,
    youPassed: (nick, mine, their) => `Ты теперь выше ${nick} по ELO: ${mine} против ${their}`,
  },
  en: {
    boards: {
      kd: { title: 'Top Rifler', metric: 'K/D' },
      entry_success: { title: 'Top Entry', metric: 'Opening duels won' },
      sniper_rate: { title: 'Top Sniper', metric: 'AWP kill share' },
      clutch_1v1: { title: 'Top Clutcher', metric: '1v1 clutches won' },
      utility_damage: { title: 'Top Support', metric: 'Utility damage per round' },
      elo_week: { title: 'Biggest climber', metric: 'ELO change' },
    },
    periods: { recent: 'Recent matches', all: 'All time' },
    errors: {
      'friends limit reached (20)': 'You can have up to 20 friends',
    },
    notFound: 'Player not found. Check the nickname.',
    title: 'Friends',
    subtitle: 'Who’s the best in your squad — by role',
    lobbyNote: 'Friends play at different levels, and FACEIT matches you with opponents of similar ELO. So K/D, opening duels and clutches are compared adjusted for opponent strength: the small "≈" is the value in the strongest friend’s lobby, and places follow it.',
    friendNick: 'Friend’s FACEIT nickname',
    adding: 'Adding…',
    add: 'Add',
    loading: 'Loading friends’ stats…',
    empty: 'No one here yet. Add a friend by their FACEIT nickname.',
    periodLabel: 'Leaderboard period',
    byRole: 'Leaderboard by role',
    periodRecent: 'recent matches (up to 20)',
    periodAll: 'all time',
    since: day => `since ${day}`,
    week: 'last 7 days',
    noHistory: 'No ELO history yet — it’s recorded every hour.',
    noMatches: 'no matches',
    allPlayers: 'All players',
    player: 'Player',
    level: 'Level',
    role: 'Role',
    kdRecent: 'recent matches',
    kdAll: 'all time',
    actions: 'Actions',
    you: 'you',
    compareLabel: nick => `Compare yourself with ${nick}`,
    compareTitle: 'Compare with me',
    removeLabel: nick => `Remove ${nick} from friends`,
    overtakesTitle: 'Overtakes this week',
    theyPassed: (nick, their, mine) => `${nick} passed you in ELO: ${their} vs your ${mine}`,
    youPassed: (nick, mine, their) => `You passed ${nick} in ELO: ${mine} vs ${their}`,
  },
}

// +25, −18, 0 — знак пишем всегда, чтобы рост и падение различались не только цветом.
function signed(v) {
  if (v > 0) return `+${v}`
  if (v < 0) return `−${Math.abs(v)}`
  return '0'
}

function formatDay(iso, lang) {
  return new Date(iso).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short' })
}

// Кто кого обогнал по ELO за неделю. ELO неделю назад = текущий ELO − рост за 7 дней
// (рост берём из рейтинга rankings.elo_week). У кого роста нет (нет истории) — пропускаем.
// Возвращает до 3 обгонов: сначала твои, потом друзей; в каждой группе — по разнице ELO сейчас.
function findOvertakes(players, growth, myNick) {
  const weekByNick = new Map(growth.map(e => [e.nickname.toLowerCase(), e.value]))
  const me = players.find(p => p.nickname.toLowerCase() === myNick)
  const myWeek = me && weekByNick.get(myNick)
  if (myWeek === undefined) return []
  const myPast = me.elo - myWeek

  const mine = [] // ты обогнал
  const theirs = [] // обогнали тебя
  for (const p of players) {
    const key = p.nickname.toLowerCase()
    if (key === myNick || !weekByNick.has(key)) continue
    const past = p.elo - weekByNick.get(key)
    if (past < myPast && p.elo > me.elo) theirs.push({ nickname: p.nickname, elo: p.elo, gap: p.elo - me.elo })
    if (past > myPast && p.elo < me.elo) mine.push({ nickname: p.nickname, elo: p.elo, gap: me.elo - p.elo })
  }
  const byGap = (a, b) => b.gap - a.gap
  return [
    ...mine.sort(byGap).map(o => ({ ...o, mine: true })),
    ...theirs.sort(byGap).map(o => ({ ...o, mine: false })),
  ].slice(0, 3).map(o => ({ ...o, myElo: me.elo }))
}

export default function Friends() {
  const { me, authed } = useAuth()
  const t = useT(T)
  const roles = useT(ROLES)
  const { lang } = useLang()
  const periods = [
    { value: 'recent', label: t.periods.recent },
    { value: 'all', label: t.periods.all },
  ]
  const [data, setData] = useState(null)
  const [nick, setNick] = useState('')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('recent')

  // Увеличиваем, когда нужно перезагрузить рейтинг (после добавления/удаления друга).
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey(k => k + 1)

  // Состояние меняем только в .then/.catch — когда пришёл ответ сервера.
  // authed стабилен (useCallback в auth.jsx), поэтому эффект не крутится по кругу.
  useEffect(() => {
    let ignore = false
    authed('/api/friends/leaderboard')
      .then(d => { if (!ignore) setData(d) })
      .catch(err => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [authed, reloadKey])

  async function addFriend(e) {
    e.preventDefault()
    if (!nick.trim()) return
    setError('')
    setAdding(true)
    try {
      await authed(`/api/friends/${encodeURIComponent(nick.trim())}`, { method: 'POST' })
      setNick('')
      reload()
    } catch (err) {
      setError(err.message.includes('not found') ? t.notFound : t.errors[err.message] ?? err.message)
    } finally {
      setAdding(false)
    }
  }

  async function removeFriend(nickname) {
    setError('')
    try {
      await authed(`/api/friends/${encodeURIComponent(nickname)}`, { method: 'DELETE' })
      reload()
    } catch (err) {
      setError(err.message)
    }
  }

  const myNick = me?.faceit_nickname?.toLowerCase()
  const players = data?.players ?? []
  // Переключатель показываем, только если хотя бы у одного игрока есть форма.
  const hasRecent = players.some(p => p.recent)
  const showRecent = hasRecent && period === 'recent'
  const overtakes = data ? findOvertakes(players, data.rankings?.elo_week ?? [], myNick) : []

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
          <p className="text-muted">{t.subtitle}</p>
          <p className="text-xs text-muted">{t.lobbyNote}</p>
        </div>
        <form onSubmit={addFriend} className="flex flex-wrap gap-2.5">
          <NickField value={nick} onChange={setNick} wrapperClassName="min-w-60 flex-1"
            aria-label={t.friendNick} placeholder={t.friendNick}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
          <button type="submit" disabled={adding}
            className="h-12 rounded-xl bg-accent px-5 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {adding ? t.adding : t.add}
          </button>
        </form>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}

      {loading && !data && <p className="text-muted">{t.loading}</p>}

      {data && players.length === 0 && (
        <Card className="px-6 py-8 text-center text-muted">
          {t.empty}
        </Card>
      )}

      {players.length > 0 && (
        <>
          {/* Сначала новость простыми словами: кто кого обогнал. Нет обгонов — карточки нет. */}
          {overtakes.length > 0 && (
            <Card className="flex flex-col gap-2 px-6 py-5">
              <h2 className="font-display text-lg font-bold">{t.overtakesTitle}</h2>
              <ul className="flex flex-col gap-1.5">
                {overtakes.map(o => (
                  <li key={o.nickname} className={o.mine ? 'font-semibold text-accent' : 'text-soft'}>
                    {o.mine ? t.youPassed(o.nickname, o.myElo, o.elo) : t.theyPassed(o.nickname, o.elo, o.myElo)}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {hasRecent && (
            <Segmented label={t.periodLabel} options={periods} value={period} onChange={setPeriod} />
          )}

          {/* Карточки одного ряда делят общую сетку (subgrid): заголовки — в одной строке сетки, списки — в следующей.
              Поэтому списки начинаются на одной высоте, даже если подпись у одной карточки в две строки. */}
          <section aria-label={t.byRole} className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-x-4 gap-y-4">
            {BOARDS.map(board => {
              const useRecent = showRecent && board.recentKey
              const ranked = data.rankings[useRecent ? board.recentKey : board.key] ?? []
              // У кого нет недавних матчей, в рейтинг формы не попадает. Ставим их в конец с «—»,
              // чтобы во всех карточках было одинаковое число строк.
              const missing = useRecent
                ? players.filter(p => !ranked.some(e => e.nickname === p.nickname)).map(p => ({ nickname: p.nickname, value: null }))
                : []
              const entries = [...ranked, ...missing]
              const text = t.boards[board.key]
              let periodText = useRecent ? t.periodRecent : t.periodAll
              if (board.growth) {
                periodText = data.elo_week_from ? t.since(formatDay(data.elo_week_from, lang)) : t.week
              }
              return (
              <Card key={board.key} className="row-span-2 grid min-w-0 grid-rows-subgrid gap-y-4 p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-lg font-bold">{text.title}</h2>
                  <span className="text-sm text-muted">
                    {text.metric} · {periodText}
                  </span>
                </div>
                {board.growth && entries.length === 0 ? (
                  <p className="text-sm text-muted">{t.noHistory}</p>
                ) : (
                <ol className="flex flex-col gap-2">
                  {entries.map((entry, i) => {
                    const first = i === 0 && entry.value !== null
                    return (
                      <li key={entry.nickname}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${first ? 'bg-accent/10' : ''}`}>
                        <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-md text-xs font-bold ${first ? 'bg-accent text-[#06110E]' : 'bg-white/5 text-soft'}`}>
                          {entry.value === null ? '—' : i + 1}
                        </span>
                        <a href={playerHref(entry.nickname)}
                          className={`min-w-0 flex-1 truncate hover:text-accent ${first ? 'font-bold' : 'font-medium'}`}>
                          {entry.nickname}
                        </a>
                        <span className={`font-display font-bold tabular-nums ${
                          board.growth && entry.value < 0 ? 'text-loss' : first ? 'text-accent' : 'text-soft'}`}>
                          {entry.value === null
                            ? <span className="text-sm font-medium text-muted">{t.noMatches}</span>
                            : board.fmt(entry.value)}
                          {/* Места — с учётом уровня соперников: мелко — значение в лобби самого сильного. */}
                          {entry.adj != null && board.fmt(entry.adj) !== board.fmt(entry.value) && (
                            <span className="block text-right text-[11px] font-medium text-muted">≈ {board.fmt(entry.adj)}</span>
                          )}
                        </span>
                      </li>
                    )
                  })}
                </ol>
                )}
              </Card>
              )
            })}
          </section>

          <Card className="flex flex-col gap-4 p-7">
            <h2 className="font-display text-xl font-bold">{t.allPlayers}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th scope="col" className="px-2 py-3 font-medium">{t.player}</th>
                    <th scope="col" className="px-2 py-3 font-medium">{t.level}</th>
                    <th scope="col" className="px-2 py-3 font-medium">ELO</th>
                    <th scope="col" className="px-2 py-3 font-medium">{t.role}</th>
                    <th scope="col" className="px-2 py-3 font-medium">
                      K/D <span className="font-normal">· {showRecent ? t.kdRecent : t.kdAll}</span>
                    </th>
                    <th scope="col" className="px-2 py-3"><span className="sr-only">{t.actions}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {players.map(p => {
                    const isMe = p.nickname.toLowerCase() === myNick
                    return (
                      <tr key={p.player_id} className="border-t border-white/5">
                        <td className="px-2 py-3.5">
                          <span className="inline-flex items-center gap-2.5">
                            <a href={playerHref(p.nickname)} className="font-semibold hover:text-accent">{p.nickname}</a>
                            {isMe && <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-soft">{t.you}</span>}
                          </span>
                        </td>
                        <td className="px-2 py-3.5 tabular-nums">{p.level}</td>
                        <td className="px-2 py-3.5 tabular-nums">{p.elo}</td>
                        <td className="px-2 py-3.5 text-soft">{roles[p.role] ?? p.role}</td>
                        <td className="px-2 py-3.5 tabular-nums">
                          {showRecent ? (p.recent ? p.recent.kd.toFixed(2) : '—') : p.stats.kd.toFixed(2)}
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex justify-end gap-2">
                          {!isMe && me?.faceit_nickname && (
                            <a href={compareHref(me.faceit_nickname, p.nickname)}
                              aria-label={t.compareLabel(p.nickname)} title={t.compareTitle}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-accent">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                              </svg>
                            </a>
                          )}
                          {!isMe && (
                            <button type="button" onClick={() => removeFriend(p.nickname)}
                              aria-label={t.removeLabel(p.nickname)}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-white">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M6 6l12 12M18 6L6 18" />
                              </svg>
                            </button>
                          )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
