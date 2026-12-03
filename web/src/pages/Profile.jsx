import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Card, EloChart, FormStreak, LevelRing, ResultBadge, Segmented, StatCard, StyleBar } from '../components/ui'
import { MATCH_WORDS, plural } from '../format'
import { ROLES } from '../roles'


// Округляем так же, как показываем: если на экране цифры равны, стрелку не рисуем.
function trend(recent, all, digits) {
  const r = Number(recent.toFixed(digits))
  const a = Number(all.toFixed(digits))
  if (r === a) return undefined
  return r > a ? 'up' : 'down'
}

// de_ancient → Ancient
function mapName(map) {
  const name = map.replace(/^de_/, '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function Profile() {
  const [query, setQuery] = useState('aeng1')
  const [player, setPlayer] = useState(null)
  const [history, setHistory] = useState([])
  const [matches, setMatches] = useState(null)
  const [matchesError, setMatchesError] = useState(false)
  const [period, setPeriod] = useState('recent')
  const [loading, setLoading] = useState(true) // при открытии сразу грузим aeng1
  const [error, setError] = useState('')
  // Какой ник искать. Каждый поиск — новый объект, поэтому повторный поиск
  // того же ника тоже перезапускает загрузку.
  const [search, setSearch] = useState({ nick: 'aeng1' })

  // Эффект «синхронизирует» страницу с выбранным ником: ник сменился — загружаем заново.
  // Состояние меняем только в .then/.catch — то есть когда пришёл ответ сервера.
  useEffect(() => {
    let ignore = false // станет true, если пользователь успел начать новый поиск
    const name = encodeURIComponent(search.nick)

    // Строго по очереди: запрос профиля записывает текущий ELO в базу,
    // и история должна уже его увидеть.
    getJSON(`/api/player/${name}`)
      .then(p => getJSON(`/api/player/${name}/history`).then(h => [p, h]))
      .then(([p, h]) => {
        if (ignore) return
        setPlayer(p)
        setHistory(h.history)
        // Матчи приходят вместе с профилем. null — FACEIT их не отдал, профиль всё равно показываем.
        setMatches(p.matches)
        setMatchesError(p.matches === null)
      })
      .catch(e => {
        if (ignore) return
        setError(e.message)
        setPlayer(null)
      })
      .finally(() => { if (!ignore) setLoading(false) })

    // Функция очистки: React вызовет её перед следующим запуском эффекта.
    return () => { ignore = true }
  }, [search])

  function onSubmit(e) {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setError('')
    setMatches(null)
    setMatchesError(false)
    setSearch({ nick: query.trim() })
  }

  const s = player?.stats
  const recent = player?.recent
  // Если формы нет (recent = null), показываем «всё время» без переключателя.
  const showRecent = Boolean(recent) && period === 'recent'
  // Подпись берём из реального числа матчей: у новичка их может быть меньше 20.
  const periods = recent ? [
    { value: 'recent', label: `Последние ${recent.matches} ${plural(recent.matches, MATCH_WORDS)}` },
    { value: 'all', label: 'Всё время' },
  ] : []
  const cur = showRecent ? recent : s

  return (
    <div className="flex flex-col gap-7">
      <form onSubmit={onSubmit} className="flex flex-wrap gap-3">
        <label className="flex h-11 min-w-60 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A93A6" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            aria-label="Найти игрока по нику" placeholder="Ник на FACEIT"
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#8A93A6]" />
        </label>
        <button type="submit" disabled={loading}
          className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E] disabled:opacity-60">
          {loading ? 'Загрузка…' : 'Найти'}
        </button>
      </form>

      {error && (
        <Card className="px-6 py-5 text-soft">
          {error.includes('not found') ? 'Игрок не найден. Проверь ник.' : error}
        </Card>
      )}

      {player && (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-8 p-9">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex h-22 w-22 items-center justify-center rounded-full border-2 border-accent bg-white/5 font-display text-4xl font-extrabold shadow-[0_0_32px_rgba(61,245,208,0.35)]">
                {player.nickname[0]?.toUpperCase()}
              </div>
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-4xl font-extrabold tracking-tight">{player.nickname}</h1>
                  <span className="rounded-lg bg-white/5 px-2.5 py-1 text-sm font-semibold uppercase text-soft">
                    {player.country}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent">
                    {ROLES[player.role] ?? player.role}
                  </span>
                  <span className="text-sm text-muted">{s.matches} {plural(s.matches, MATCH_WORDS)} на FACEIT</span>
                  {matches?.length > 0 && <FormStreak results={matches.slice(0, 5).map(m => m.result)} />}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-9">
              <LevelRing level={player.level} elo={player.elo} />
              <div className="flex flex-col">
                <span className="text-sm text-muted">ELO</span>
                <span className="font-display text-5xl font-extrabold tracking-tight tabular-nums">{player.elo}</span>
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {recent && (
                <Segmented label="Период статистики" options={periods} value={period} onChange={setPeriod} />
              )}
              {!showRecent && <span className="text-sm text-muted">Всё время — включая матчи CS:GO</span>}
            </div>
            <div className="flex flex-wrap gap-4">
              <StatCard label="Винрейт" value={`${Math.round(cur.win_rate)}%`}
                trend={showRecent ? trend(recent.win_rate, s.win_rate, 0) : undefined} />
              <StatCard label="K/D" value={cur.kd.toFixed(2)}
                trend={showRecent ? trend(recent.kd, s.kd, 2) : undefined} />
              <StatCard label="ADR" value={cur.adr.toFixed(1)}
                trend={showRecent ? trend(recent.adr, s.adr, 1) : undefined} />
              <StatCard label="Хедшоты" value={`${Math.round(cur.headshots)}%`}
                trend={showRecent ? trend(recent.headshots, s.headshots, 0) : undefined} neutral />
              <StatCard label="Матчей" value={cur.matches} />
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <Card className="flex min-w-0 flex-[2_1_560px] flex-col gap-5 p-7">
              <h2 className="font-display text-xl font-bold">История ELO</h2>
              <EloChart points={history} />
            </Card>

            <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 p-7">
              <h2 className="font-display text-xl font-bold">Стиль игры</h2>
              <StyleBar label="Убийства с AWP" value={`${Math.round(s.sniper_rate * 100)}%`} percent={s.sniper_rate * 100} />
              <StyleBar label="Первым в бой" value={`${Math.round(s.entry_rate * 100)}% раундов`} percent={s.entry_rate * 100} />
              <StyleBar label="Выигрывает первую дуэль" value={`${Math.round(s.entry_success * 100)}%`} percent={s.entry_success * 100} />
              <StyleBar label="Флешки срабатывают" value={`${Math.round(s.flash_success * 100)}%`} percent={s.flash_success * 100} />
              <StyleBar label="Клатчи 1 на 1" value={`${Math.round(s.clutch_1v1 * 100)}%`} percent={s.clutch_1v1 * 100} />
            </Card>
          </div>

          <Card className="flex flex-col gap-5 p-7">
            <h2 className="font-display text-xl font-bold">Последние матчи</h2>
            {matchesError && <p className="text-sm text-muted">Не удалось загрузить матчи. Попробуй позже.</p>}
            {!matchesError && !matches && <p className="text-sm text-muted">Загрузка…</p>}
            {matches?.length === 0 && <p className="text-sm text-muted">Матчей CS2 пока нет.</p>}
            {matches?.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="text-left text-muted">
                      <th scope="col" className="px-2 py-3 font-medium">Карта</th>
                      <th scope="col" className="px-2 py-3 font-medium">Результат</th>
                      <th scope="col" className="px-2 py-3 font-medium">Счёт</th>
                      <th scope="col" className="px-2 py-3 font-medium">K–D</th>
                      <th scope="col" className="px-2 py-3 font-medium">K/D</th>
                      <th scope="col" className="px-2 py-3 font-medium">ADR</th>
                      <th scope="col" className="px-2 py-3 font-medium">Дата</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map(m => (
                      <tr key={m.id} className="border-t border-white/5">
                        <td className="px-2 py-3.5 font-semibold">{mapName(m.map)}</td>
                        <td className="px-2 py-3.5"><ResultBadge win={m.result} /></td>
                        <td className={`px-2 py-3.5 tabular-nums ${m.result ? 'text-accent' : 'text-loss'}`}>{m.score}</td>
                        <td className="px-2 py-3.5 tabular-nums">{m.kills}–{m.deaths}</td>
                        <td className="px-2 py-3.5 tabular-nums">{m.kd.toFixed(2)}</td>
                        <td className="px-2 py-3.5 tabular-nums">{m.adr.toFixed(1)}</td>
                        <td className="px-2 py-3.5 text-soft">{formatDate(m.played_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
