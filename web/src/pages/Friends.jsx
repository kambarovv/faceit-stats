import { useEffect, useState } from 'react'
import { useAuth } from '../useAuth'
import { Card, Segmented } from '../components/ui'
import { ROLES } from '../roles'
import NickField from '../components/NickField'
import { compareHref, playerHref } from '../route'

// recentKey — рейтинг за последние матчи. У энтри, снайпера и клатчера его нет:
// в данных матчей FACEIT этих показателей нет, поэтому они всегда «за всё время».
const BOARDS = [
  { key: 'kd', recentKey: 'kd_recent', title: 'Лучший райфлер', metric: 'K/D', fmt: v => v.toFixed(2) },
  { key: 'entry_success', title: 'Лучший энтри', metric: 'Выигранные первые дуэли', fmt: v => `${Math.round(v)}%` },
  { key: 'sniper_rate', title: 'Лучший снайпер', metric: 'Доля убийств с AWP', fmt: v => `${Math.round(v)}%` },
  { key: 'clutch_1v1', title: 'Лучший клатчер', metric: 'Выигранные клатчи 1 на 1', fmt: v => `${Math.round(v)}%` },
  { key: 'utility_damage', title: 'Лучший саппорт', metric: 'Урон гранатами за раунд', fmt: v => v.toFixed(1) },
  // Рост ELO не зависит от переключателя: всегда последние 7 дней из нашей истории.
  { key: 'elo_week', title: 'Больше всех вырос', metric: 'Изменение ELO', fmt: signed, growth: true },
]

// +25, −18, 0 — знак пишем всегда, чтобы рост и падение различались не только цветом.
function signed(v) {
  if (v > 0) return `+${v}`
  if (v < 0) return `−${Math.abs(v)}`
  return '0'
}

function formatDay(iso) {
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

const PERIODS = [
  { value: 'recent', label: 'Последние матчи' },
  { value: 'all', label: 'Всё время' },
]

const ERRORS = {
  'friends limit reached (20)': 'Максимум 20 друзей',
}

export default function Friends() {
  const { me, authed } = useAuth()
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
      setError(err.message.includes('not found') ? 'Игрок не найден. Проверь ник.' : ERRORS[err.message] ?? err.message)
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

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-extrabold tracking-tight">Друзья</h1>
          <p className="text-muted">Кто лучший в вашей компании — по ролям</p>
        </div>
        <form onSubmit={addFriend} className="flex flex-wrap gap-2.5">
          <NickField value={nick} onChange={setNick} wrapperClassName="min-w-60 flex-1"
            aria-label="Ник друга на FACEIT" placeholder="Ник друга на FACEIT"
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
          <button type="submit" disabled={adding}
            className="h-12 rounded-xl bg-accent px-5 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {adding ? 'Добавляю…' : 'Добавить'}
          </button>
        </form>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}

      {loading && !data && <p className="text-muted">Загружаю статистику друзей…</p>}

      {data && players.length === 0 && (
        <Card className="px-6 py-8 text-center text-muted">
          Пока никого нет. Добавь друга по нику на FACEIT.
        </Card>
      )}

      {players.length > 0 && (
        <>
          {hasRecent && (
            <Segmented label="Период рейтинга" options={PERIODS} value={period} onChange={setPeriod} />
          )}

          {/* Карточки одного ряда делят общую сетку (subgrid): заголовки — в одной строке сетки, списки — в следующей.
              Поэтому списки начинаются на одной высоте, даже если подпись у одной карточки в две строки. */}
          <section aria-label="Рейтинг по ролям" className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-x-4 gap-y-4">
            {BOARDS.map(board => {
              const useRecent = showRecent && board.recentKey
              const ranked = data.rankings[useRecent ? board.recentKey : board.key] ?? []
              // У кого нет недавних матчей, в рейтинг формы не попадает. Ставим их в конец с «—»,
              // чтобы во всех карточках было одинаковое число строк.
              const missing = useRecent
                ? players.filter(p => !ranked.some(e => e.nickname === p.nickname)).map(p => ({ nickname: p.nickname, value: null }))
                : []
              const entries = [...ranked, ...missing]
              let periodText = useRecent ? 'последние матчи (до 20)' : 'за всё время'
              if (board.growth) {
                periodText = data.elo_week_from ? `с ${formatDay(data.elo_week_from)}` : 'за 7 дней'
              }
              return (
              <Card key={board.key} className="row-span-2 grid min-w-0 grid-rows-subgrid gap-y-4 p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-lg font-bold">{board.title}</h2>
                  <span className="text-sm text-muted">
                    {board.metric} · {periodText}
                  </span>
                </div>
                {board.growth && entries.length === 0 ? (
                  <p className="text-sm text-muted">Истории ELO пока нет — она копится раз в час.</p>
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
                            ? <span className="text-sm font-medium text-muted">нет матчей</span>
                            : board.fmt(entry.value)}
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
            <h2 className="font-display text-xl font-bold">Все игроки</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th scope="col" className="px-2 py-3 font-medium">Игрок</th>
                    <th scope="col" className="px-2 py-3 font-medium">Уровень</th>
                    <th scope="col" className="px-2 py-3 font-medium">ELO</th>
                    <th scope="col" className="px-2 py-3 font-medium">Роль</th>
                    <th scope="col" className="px-2 py-3 font-medium">
                      K/D <span className="font-normal">· {showRecent ? 'последние матчи' : 'всё время'}</span>
                    </th>
                    <th scope="col" className="px-2 py-3"><span className="sr-only">Действия</span></th>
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
                            {isMe && <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-soft">вы</span>}
                          </span>
                        </td>
                        <td className="px-2 py-3.5 tabular-nums">{p.level}</td>
                        <td className="px-2 py-3.5 tabular-nums">{p.elo}</td>
                        <td className="px-2 py-3.5 text-soft">{ROLES[p.role] ?? p.role}</td>
                        <td className="px-2 py-3.5 tabular-nums">
                          {showRecent ? (p.recent ? p.recent.kd.toFixed(2) : '—') : p.stats.kd.toFixed(2)}
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex justify-end gap-2">
                          {!isMe && me?.faceit_nickname && (
                            <a href={compareHref(me.faceit_nickname, p.nickname)}
                              aria-label={`Сравнить себя с ${p.nickname}`} title="Сравнить со мной"
                              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-accent">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                              </svg>
                            </a>
                          )}
                          {!isMe && (
                            <button type="button" onClick={() => removeFriend(p.nickname)}
                              aria-label={`Удалить ${p.nickname} из друзей`}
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
