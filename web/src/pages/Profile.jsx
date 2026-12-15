import { Fragment, useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Avatar, Card, EloChart, FormStreak, LevelRing, ResultBadge, Segmented, StatCard, StyleBar } from '../components/ui'
import MapStats from '../components/MapStats'
import MatchDetails from '../components/MatchDetails'
import Teammates from '../components/Teammates'
import Badges from '../components/Badges'
import PlayerCard from '../components/PlayerCard'
import NickField from '../components/NickField'
import { MATCH_WORDS, mapName, plural } from '../format'
import { enPlural, locale, useLang, useT } from '../lang'
import { ROLES } from '../roles'
import { compareHref, go, pageHref, playerHref, wrappedHref } from '../route'
import { drawPlayerCard } from '../shareCard'
import { useAuth } from '../useAuth'

// Год для кнопки «Итоги года» — берём один раз при загрузке модуля.
const YEAR = new Date().getFullYear()

const T = {
  ru: {
    recent: n => `Последние ${n} ${plural(n, MATCH_WORDS)}`,
    allTime: 'Всё время',
    allTimeCard: 'За всё время',
    trackLimit: 'сейчас отслеживается слишком много игроков, попробуй позже',
    linkCopied: 'Ссылка скопирована',
    copyFailed: 'Не удалось скопировать — скопируй адрес из строки браузера',
    imageSaved: 'Картинка скачана',
    searchAria: 'Найти игрока по нику',
    nickPlaceholder: 'Ник на FACEIT',
    loading: 'Загрузка…',
    find: 'Найти',
    notFound: 'Игрок не найден. Проверь ник.',
    intro: 'Введи ник на FACEIT, чтобы увидеть статистику игрока.',
    faceitSr: '(открыть профиль на FACEIT в новой вкладке)',
    compareWith: nick => `Сравнить с ${nick}`,
    compareOther: 'Сравнить с другим игроком',
    compare: 'Сравнить',
    link: 'Ссылка',
    image: 'Картинка',
    wrapped: year => `Итоги ${year}`,
    matchesOnFaceit: n => `${n} ${plural(n, MATCH_WORDS)} на FACEIT`,
    periodLabel: 'Период статистики',
    allTimeNote: 'Всё время — включая матчи CS:GO',
    lastMatch: date => `Последний матч — ${date}`,
    staleTitle: 'Форма устарела.',
    staleText: (date, days) => `Последний матч сыгран ${date} — ${days} ${plural(days, ['день', 'дня', 'дней'])} назад.`,
    staleNote: 'Эти цифры показывают, как игрок играл тогда, а не сейчас.',
    winRate: 'Винрейт',
    headshots: 'Хедшоты',
    eloHistory: 'История ELO',
    tracked: 'ELO отслеживается',
    loginToTrack: 'Войди, чтобы следить за ELO',
    saving: 'Сохраняю…',
    track: 'Следить за ELO',
    failed: err => `Не удалось: ${err}`,
    chartTracked: 'ELO записывается раз в час. График появится, когда ELO изменится — после следующих матчей.',
    chartAuthed: 'Нажми «Следить за ELO» — сайт будет записывать ELO игрока каждый час и рисовать график.',
    chartGuest: 'Войди в аккаунт и нажми «Следить за ELO» — сайт будет записывать ELO игрока каждый час.',
    playStyle: 'Стиль игры',
    awpKills: 'Убийства с AWP',
    entry: 'Первым в бой',
    entryValue: n => `${n}% раундов`,
    entrySuccess: 'Выигрывает первую дуэль',
    flashes: 'Флешки срабатывают',
    clutch: 'Клатчи 1 на 1',
    recentMatches: 'Последние матчи',
    matchesError: 'Не удалось загрузить матчи. Попробуй позже.',
    noMatches: 'Матчей CS2 пока нет.',
    map: 'Карта',
    result: 'Результат',
    score: 'Счёт',
    date: 'Дата',
    details: 'Подробности',
    detailsAria: map => `Подробности матча на ${map}`,
  },
  en: {
    recent: n => `Last ${n} ${enPlural(n, 'match', 'matches')}`,
    allTime: 'All time',
    allTimeCard: 'All time',
    trackLimit: 'too many players are being tracked right now, try again later',
    linkCopied: 'Link copied',
    copyFailed: "Couldn't copy — copy the address from the browser bar",
    imageSaved: 'Image downloaded',
    searchAria: 'Find a player by nickname',
    nickPlaceholder: 'FACEIT nickname',
    loading: 'Loading…',
    find: 'Search',
    notFound: 'Player not found. Check the nickname.',
    intro: 'Enter a FACEIT nickname to see the player’s stats.',
    faceitSr: '(open FACEIT profile in a new tab)',
    compareWith: nick => `Compare with ${nick}`,
    compareOther: 'Compare with another player',
    compare: 'Compare',
    link: 'Link',
    image: 'Image',
    wrapped: year => `${year} Wrapped`,
    matchesOnFaceit: n => `${n} ${enPlural(n, 'match', 'matches')} on FACEIT`,
    periodLabel: 'Stats period',
    allTimeNote: 'All time — including CS:GO matches',
    lastMatch: date => `Last match — ${date}`,
    staleTitle: 'Form is outdated.',
    staleText: (date, days) => `Last match played on ${date} — ${days} ${enPlural(days, 'day', 'days')} ago.`,
    staleNote: 'These numbers show how the player played back then, not now.',
    winRate: 'Win rate',
    headshots: 'Headshots',
    eloHistory: 'ELO history',
    tracked: 'ELO is tracked',
    loginToTrack: 'Sign in to track ELO',
    saving: 'Saving…',
    track: 'Track ELO',
    failed: err => `Failed: ${err}`,
    chartTracked: 'ELO is recorded every hour. The chart will appear once ELO changes — after the next matches.',
    chartAuthed: 'Click “Track ELO” — the site will record this player’s ELO every hour and draw a chart.',
    chartGuest: 'Sign in and click “Track ELO” — the site will record this player’s ELO every hour.',
    playStyle: 'Play style',
    awpKills: 'AWP kills',
    entry: 'Opens the round',
    entryValue: n => `${n}% of rounds`,
    entrySuccess: 'Wins the opening duel',
    flashes: 'Successful flashes',
    clutch: '1v1 clutches',
    recentMatches: 'Recent matches',
    matchesError: "Couldn't load matches. Try again later.",
    noMatches: 'No CS2 matches yet.',
    map: 'Map',
    result: 'Result',
    score: 'Score',
    date: 'Date',
    details: 'Details',
    detailsAria: map => `Match details on ${map}`,
  },
}


// Округляем так же, как показываем: если на экране цифры равны, стрелку не рисуем.
function trend(recent, all, digits) {
  const r = Number(recent.toFixed(digits))
  const a = Number(all.toFixed(digits))
  if (r === a) return undefined
  return r > a ? 'up' : 'down'
}

// Форма старше этого — предупреждаем: игрок давно не играл, цифры уже не про текущую игру.
const STALE_DAYS = 30
const DAY = 24 * 60 * 60 * 1000

function formatDay(iso, lang) {
  return new Date(iso).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long' })
}

function formatDate(iso, lang) {
  return new Date(iso).toLocaleString(locale(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// nick — ник из адреса (#player/<ник>). Пустой — показываем только поиск.
export default function Profile({ nick }) {
  const t = useT(T)
  const roles = useT(ROLES)
  const { lang } = useLang()
  const { me, token, authed } = useAuth()
  const [query, setQuery] = useState('')
  const [player, setPlayer] = useState(null)
  const [history, setHistory] = useState([])
  const [matches, setMatches] = useState(null)
  const [matchesError, setMatchesError] = useState(false)
  const [period, setPeriod] = useState('recent')
  const [loading, setLoading] = useState(Boolean(nick))
  const [error, setError] = useState('')
  // Какой ник искать. Каждый поиск — новый объект, поэтому повторный поиск
  // того же ника тоже перезапускает загрузку. null — ещё ничего не искали.
  // Если ник пришёл в адресе — сразу ищем его.
  const [search, setSearch] = useState(() => (nick ? { nick } : null))
  // Время открытия страницы — для «N дней назад». Берём один раз: в отрисовке Date.now() нельзя.
  const [now] = useState(() => Date.now())
  // Кнопка «Следить за ELO»: null — пока не нажимали (берём player.tracked), иначе результат нажатия.
  const [tracking, setTracking] = useState({ state: null, error: '' })
  // Раскрытый матч и уже загруженные таблицы матчей: { [id]: данные | 'loading' | { error } }.
  const [openMatch, setOpenMatch] = useState(null)
  const [details, setDetails] = useState({})
  // Подсказка после «Ссылка» / «Картинка»: '' — ничего не показываем.
  const [shareMsg, setShareMsg] = useState('')

  // Эффект «синхронизирует» страницу с выбранным ником: ник сменился — загружаем заново.
  // Состояние меняем только в .then/.catch — то есть когда пришёл ответ сервера.
  useEffect(() => {
    if (!search) return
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
    openPlayer(query.trim())
  }

  // Новый ник — меняем адрес (App пересоздаст страницу и загрузит игрока).
  // Тот же ник, что в адресе, — адрес не меняется, поэтому просто загружаем заново.
  function openPlayer(name) {
    if (!name) return
    if (name === nick) startSearch(name)
    else go(playerHref(name))
  }

  function startSearch(name) {
    setLoading(true)
    setError('')
    setMatches(null)
    setMatchesError(false)
    setTracking({ state: null, error: '' })
    setOpenMatch(null)
    setSearch({ nick: name })
  }

  const s = player?.stats

  // Кнопка «Сравнить»: вошёл и указал ник — сравниваем себя с этим игроком (сразу, без ввода).
  // Не вошёл — открываем сравнение, где первый игрок уже заполнен. На своём профиле кнопку не показываем.
  const myNick = me?.faceit_nickname || ''
  const isMe = player && myNick.toLowerCase() === player.nickname.toLowerCase()
  const compareLink = !player || isMe ? null
    : myNick ? compareHref(myNick, player.nickname) : compareHref(player.nickname, '')
  const recent = player?.recent
  // Если формы нет (recent = null), показываем «всё время» без переключателя.
  const showRecent = Boolean(recent) && period === 'recent'
  // Подпись берём из реального числа матчей: у новичка их может быть меньше 20.
  const periods = recent ? [
    { value: 'recent', label: t.recent(recent.matches) },
    { value: 'all', label: t.allTime },
  ] : []
  const cur = showRecent ? recent : s

  const tracked = tracking.state === 'on' || (tracking.state === null && player?.tracked)
  async function track() {
    setTracking({ state: 'saving', error: '' })
    try {
      await authed(`/api/track/${encodeURIComponent(player.nickname)}`, { method: 'POST' })
      setTracking({ state: 'on', error: '' })
    } catch (e) {
      setTracking({
        state: null,
        error: e.message === 'tracking limit reached'
          ? t.trackLimit
          : e.message,
      })
    }
  }

  function flash(text) {
    setShareMsg(text)
    setTimeout(() => setShareMsg(''), 2500)
  }

  const shareURL = player ? `${window.location.origin}${playerHref(player.nickname)}` : ''

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareURL)
      flash(t.linkCopied)
    } catch {
      flash(t.copyFailed)
    }
  }

  // Картинка-карточка: на телефоне открываем меню «Поделиться», на компьютере — скачиваем файл.
  async function shareImage() {
    const label = showRecent ? periods[0].label : t.allTimeCard
    const blob = await drawPlayerCard(player, cur, label, lang)
    const file = new File([blob], `${player.nickname}-cs2form.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${player.nickname} — CS2 Form`, url: shareURL })
      } catch {
        // человек закрыл меню «Поделиться» — это не ошибка
      }
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    a.click()
    URL.revokeObjectURL(a.href)
    flash(t.imageSaved)
  }

  // Раскрыть/свернуть матч. Таблицу грузим только при первом раскрытии, потом берём из details.
  function toggleMatch(id) {
    if (openMatch === id) {
      setOpenMatch(null)
      return
    }
    setOpenMatch(id)
    if (details[id] && !details[id].error) return
    setDetails(d => ({ ...d, [id]: 'loading' }))
    getJSON(`/api/match/${encodeURIComponent(id)}`)
      .then(m => setDetails(d => ({ ...d, [id]: m })))
      .catch(e => setDetails(d => ({ ...d, [id]: { error: e.message } })))
  }

  // Сколько дней назад сыгран последний матч (null — матчей нет).
  const lastDays = recent?.last_played ? Math.floor((now - new Date(recent.last_played)) / DAY) : null
  const stale = lastDays !== null && lastDays > STALE_DAYS

  return (
    <div className="flex flex-col gap-7">
      <form onSubmit={onSubmit} className="flex flex-wrap gap-3">
        <label className="flex h-11 min-w-60 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A93A6" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <NickField type="search" value={query} onChange={setQuery} onPick={openPlayer}
            aria-label={t.searchAria} placeholder={t.nickPlaceholder}
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#8A93A6]" />
        </label>
        <button type="submit" disabled={loading}
          className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E] disabled:opacity-60">
          {loading ? t.loading : t.find}
        </button>
      </form>

      {error && (
        <Card className="px-6 py-5 text-soft">
          {error.includes('not found') ? t.notFound : error}
        </Card>
      )}

      {!player && !loading && !error && (
        <Card className="px-6 py-10 text-center text-muted">
          {t.intro}
        </Card>
      )}

      {player && (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-8 p-9">
            <div className="flex min-w-0 flex-1 basis-80 flex-wrap items-center gap-6">
              <Avatar src={player.avatar} size={88} glow />
              <div className="flex min-w-0 flex-1 basis-60 flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-4xl font-extrabold tracking-tight">{player.nickname}</h1>
                  <span className="rounded-lg bg-white/5 px-2.5 py-1 text-sm font-semibold uppercase text-soft">
                    {player.country}
                  </span>
                </div>
                {/* Кнопки — отдельной строкой: так они не теснят блок с ELO справа.
                    -ml-2.5: текст первой кнопки встаёт ровно под ником (у кнопок свой отступ px-2.5). */}
                <div className="-ml-2.5 flex flex-wrap items-center gap-x-1">
                  {player.faceit_url && (
                    <a href={player.faceit_url} target="_blank" rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-white">
                      FACEIT
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                      </svg>
                      <span className="sr-only">{t.faceitSr}</span>
                    </a>
                  )}
                  {compareLink && (
                    <a href={compareLink} aria-label={myNick ? t.compareWith(myNick) : t.compareOther}
                      title={myNick ? t.compareWith(myNick) : t.compare}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-accent">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                      </svg>
                      {t.compare}
                    </a>
                  )}
                  <button type="button" onClick={copyLink} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
                    </svg>
                    {t.link}
                  </button>
                  <button type="button" onClick={shareImage} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" />
                      <path d="M21 15l-5-5L5 21" />
                    </svg>
                    {t.image}
                  </button>
                  {/* Итоги года этого игрока — сезонная фишка, отдельная страница /wrapped/<ник>. */}
                  <a href={wrappedHref(player.nickname)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-accent hover:underline">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />
                    </svg>
                    {t.wrapped(YEAR)}
                  </a>
                  {shareMsg && <span role="status" className="text-sm text-accent">{shareMsg}</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent">
                    {roles[player.role] ?? player.role}
                  </span>
                  <span className="text-sm text-muted">{t.matchesOnFaceit(s.matches)}</span>
                  {matches?.length > 0 && <FormStreak results={matches.slice(0, 5).map(m => m.result)} />}
                </div>
              </div>
            </div>
            <div className="flex flex-none flex-wrap items-center gap-9">
              <LevelRing level={player.level} elo={player.elo} />
              <div className="flex flex-col">
                <span className="text-sm text-muted">ELO</span>
                <span className="font-display text-5xl font-extrabold tracking-tight tabular-nums">{player.elo}</span>
              </div>
            </div>
          </Card>

          <Badges badges={player.badges} />

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {recent && (
                <Segmented label={t.periodLabel} options={periods} value={period} onChange={setPeriod} />
              )}
              {!showRecent && <span className="text-sm text-muted">{t.allTimeNote}</span>}
              {showRecent && lastDays !== null && !stale && (
                <span className="text-sm text-muted">{t.lastMatch(formatDay(recent.last_played, lang))}</span>
              )}
            </div>
            {showRecent && stale && (
              <Card className="flex items-start gap-3 border-loss/30 px-5 py-4 text-sm">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-loss)" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 flex-none">
                  <path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
                <span className="text-soft">
                  <span className="font-semibold text-loss">{t.staleTitle}</span>{' '}
                  {t.staleText(formatDay(recent.last_played, lang), lastDays)}{' '}
                  {t.staleNote}
                </span>
              </Card>
            )}
            <div className="flex flex-wrap gap-4">
              <StatCard label={t.winRate} value={`${Math.round(cur.win_rate)}%`}
                trend={showRecent ? trend(recent.win_rate, s.win_rate, 0) : undefined} />
              <StatCard label="K/D" value={cur.kd.toFixed(2)}
                trend={showRecent ? trend(recent.kd, s.kd, 2) : undefined} />
              <StatCard label="ADR" value={cur.adr.toFixed(1)}
                trend={showRecent ? trend(recent.adr, s.adr, 1) : undefined} />
              <StatCard label={t.headshots} value={`${Math.round(cur.headshots)}%`}
                trend={showRecent ? trend(recent.headshots, s.headshots, 0) : undefined} neutral />
            </div>
          </div>

          <PlayerCard player={player} />

          <div className="flex flex-wrap gap-5">
            <Card className="flex min-w-0 flex-[2_1_560px] flex-col gap-5 p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">{t.eloHistory}</h2>
                {tracked ? (
                  <span className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-accent">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                    {t.tracked}
                  </span>
                ) : !token ? (
                  <a href={pageHref('friends')}
                    className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-soft hover:text-white">
                    {t.loginToTrack}
                  </a>
                ) : (
                  <button type="button" onClick={track} disabled={tracking.state === 'saving'}
                    className="h-11 rounded-xl border border-accent/40 px-4 text-sm font-semibold text-accent hover:bg-accent/10 disabled:opacity-60">
                    {tracking.state === 'saving' ? t.saving : t.track}
                  </button>
                )}
              </div>
              {tracking.error && <p className="text-sm text-loss">{t.failed(tracking.error)}</p>}
              <EloChart points={history}
                empty={tracked
                  ? t.chartTracked
                  : token
                    ? t.chartAuthed
                    : t.chartGuest} />
            </Card>

            <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 p-7">
              <h2 className="font-display text-xl font-bold">{t.playStyle}</h2>
              <StyleBar label={t.awpKills} value={`${Math.round(s.sniper_rate * 100)}%`} percent={s.sniper_rate * 100} />
              <StyleBar label={t.entry} value={t.entryValue(Math.round(s.entry_rate * 100))} percent={s.entry_rate * 100} />
              <StyleBar label={t.entrySuccess} value={`${Math.round(s.entry_success * 100)}%`} percent={s.entry_success * 100} />
              <StyleBar label={t.flashes} value={`${Math.round(s.flash_success * 100)}%`} percent={s.flash_success * 100} />
              <StyleBar label={t.clutch} value={`${Math.round(s.clutch_1v1 * 100)}%`} percent={s.clutch_1v1 * 100} />
            </Card>
          </div>

          <MapStats maps={player.maps} recentMaps={player.recent_maps} />
          {/* Тиммейты грузятся отдельно: профиль не ждёт ещё один запрос к FACEIT. */}
          <Teammates key={player.nickname} nickname={player.nickname} />

          <Card className="flex flex-col gap-5 p-7">
            <h2 className="font-display text-xl font-bold">{t.recentMatches}</h2>
            {matchesError && <p className="text-sm text-muted">{t.matchesError}</p>}
            {!matchesError && !matches && <p className="text-sm text-muted">{t.loading}</p>}
            {matches?.length === 0 && <p className="text-sm text-muted">{t.noMatches}</p>}
            {matches?.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="text-left text-muted">
                      <th scope="col" className="px-2 py-3 font-medium">{t.map}</th>
                      <th scope="col" className="px-2 py-3 font-medium">{t.result}</th>
                      <th scope="col" className="px-2 py-3 font-medium">{t.score}</th>
                      <th scope="col" className="px-2 py-3 font-medium">K–D</th>
                      <th scope="col" className="px-2 py-3 font-medium">K/D</th>
                      <th scope="col" className="px-2 py-3 font-medium">ADR</th>
                      <th scope="col" className="px-2 py-3 font-medium">{t.date}</th>
                      <th scope="col" className="px-2 py-3"><span className="sr-only">{t.details}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map(m => (
                      <Fragment key={m.id}>
                      <tr className="border-t border-white/5">
                        <td className="px-2 py-3.5 font-semibold">{mapName(m.map)}</td>
                        <td className="px-2 py-3.5"><ResultBadge win={m.result} /></td>
                        <td className={`px-2 py-3.5 tabular-nums ${m.result ? 'text-accent' : 'text-loss'}`}>{m.score}</td>
                        <td className="px-2 py-3.5 tabular-nums">{m.kills}–{m.deaths}</td>
                        <td className="px-2 py-3.5 tabular-nums">{m.kd.toFixed(2)}</td>
                        <td className="px-2 py-3.5 tabular-nums">{m.adr.toFixed(1)}</td>
                        <td className="px-2 py-3.5 text-soft">{formatDate(m.played_at, lang)}</td>
                        <td className="px-2 py-1.5 text-right">
                          <button type="button" onClick={() => toggleMatch(m.id)} aria-expanded={openMatch === m.id}
                            aria-label={t.detailsAria(mapName(m.map))}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-white/5 hover:text-white">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                              className={`transition-transform ${openMatch === m.id ? 'rotate-180' : ''}`}>
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                      {openMatch === m.id && (
                        <tr>
                          <td colSpan={8} className="px-0 pb-4">
                            <MatchDetails data={details[m.id]} playerId={player.player_id} />
                          </td>
                        </tr>
                      )}
                      </Fragment>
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
