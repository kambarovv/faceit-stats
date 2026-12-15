import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Avatar, Card, ResultBadge } from '../components/ui'
import NickField from '../components/NickField'
import { MATCH_WORDS, MATCH_WORDS_IN, mapName, plural } from '../format'
import { enPlural, locale, useLang, useT } from '../lang'
import { go, playerHref, wrappedHref } from '../route'
import { WRAPPED_TITLES, drawWrappedCard } from '../wrappedCard'

const KILL_WORDS = ['убийство', 'убийства', 'убийств']
const WIN_WORDS = ['победа', 'победы', 'побед']
const LOSS_WORDS = ['поражение', 'поражения', 'поражений']

const T = {
  ru: {
    askTitle: 'Итоги года в CS2',
    ask: 'Введи ник — покажем итоги года',
    nickAria: 'Ник на FACEIT',
    nickPlaceholder: 'Ник на FACEIT',
    show: 'Показать',
    loading: 'Собираем твой год…',
    loadingHint: 'Считаем матчи, карты и тиммейтов — это займёт пару секунд',
    notFound: 'Игрок не найден. Проверь ник.',
    retry: 'Попробовать снова',
    noMatches: year => `В ${year} году матчей CS2 на FACEIT не было`,
    noMatchesHint: 'Зато в профиле есть статистика за всё время.',
    openProfile: 'Открыть профиль',
    story: 'Итоги года',
    brand: year => `CS2 Form · Итоги ${year}`,
    prev: 'Предыдущий слайд',
    next: 'Следующий слайд',
    slideOf: (i, n) => `Слайд ${i} из ${n}`,
    // 1. Начало
    introYour: year => `твой ${year} в CS2`,
    levelElo: (level, elo) => `Уровень ${level} · ${elo} ELO`,
    tapHint: 'Нажимай на карточку или стрелки, чтобы листать',
    // 2. Матчи
    matchesLabel: 'Матчей за год',
    winsLine: (wins, wr) => `${wins} ${plural(wins, WIN_WORDS)} — ${wr}%`,
    killsLine: (text, n) => `${text} ${plural(n, KILL_WORDS)} за год`,
    truncated: 'Больше 1000 матчей — итоги по последней тысяче',
    // 3. Стрельба
    formLabel: 'Твоя стрельба',
    kdHint: 'убийств на смерть',
    adrHint: 'урона за раунд',
    hsHint: 'убийств в голову',
    formVerdict: kd => (kd >= 1.4 ? 'Соперники этот год запомнят.'
      : kd >= 1 ? 'Убийств больше, чем смертей — год в плюсе.'
        : 'Есть куда расти — значит, следующий год будет интереснее.'),
    // 4. Месяцы
    bestMonthLabel: 'Лучший месяц',
    bestMonthLine: (wr, n) => `${wr}% побед в ${n} ${plural(n, MATCH_WORDS_IN)}`,
    busiest: (month, n) => `Самый активный месяц — ${month}: ${n} ${plural(n, MATCH_WORDS)}`,
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    // 5. Карты
    topMapLabel: 'Любимая карта',
    mapLine: (n, wr) => `${n} ${plural(n, MATCH_WORDS)} · ${wr}% побед`,
    bestMapLabel: 'Лучший винрейт',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% побед в ${n} ${plural(n, MATCH_WORDS_IN)}`,
    // 6. Матч года
    matchLabel: 'Матч года',
    matchTitle: (kills, map) => `${kills} ${plural(kills, KILL_WORDS)} на ${map}`,
    score: 'Счёт',
    kda: 'У / С / П',
    // 7. Серии
    streaksLabel: 'Серии',
    winStreak: n => `${n} ${plural(n, WIN_WORDS)} подряд`,
    winVerdict: n => (n >= 10 ? 'Это было неудержимо.' : n >= 5 ? 'Отличный разгон.' : 'Каждая победа на счету.'),
    lossStreak: n => `Самая долгая чёрная полоса — ${n} ${plural(n, LOSS_WORDS)} подряд.`,
    lossNote: 'Бывает у всех. Главное — что было после.',
    // 8. Привычки
    habitsLabel: 'Привычки',
    dayLine: 'Чаще всего —',
    timeLine: 'Любимое время —',
    days: ['по воскресеньям', 'по понедельникам', 'по вторникам', 'по средам', 'по четвергам', 'по пятницам', 'по субботам'],
    times: { morning: 'утром', day: 'днём', evening: 'вечером', night: 'ночью' },
    // 9. Тиммейт
    mateLabel: 'Тиммейт года',
    mateLine: (n, wr) => `${n} ${plural(n, MATCH_WORDS)} вместе, ${wr}% побед`,
    // 10. Звание
    titleLabel: 'Звание года',
    // 11. Итог
    summaryLabel: 'Твой год в цифрах',
    cells: {
      matches: 'Матчей', winRate: 'Побед', kd: 'K/D', adr: 'ADR', kills: 'Убийств',
      headshots: 'В голову', bestMatch: 'Матч года', streak: 'Побед подряд',
    },
    download: 'Скачать картинку',
    copy: 'Скопировать ссылку',
    copied: 'Ссылка скопирована',
    copyFailed: 'Не удалось скопировать — скопируй адрес из строки браузера',
    imageSaved: 'Картинка скачана',
    friend: 'Посмотреть итоги друга',
    friendPlaceholder: 'Ник друга',
  },
  en: {
    askTitle: 'Your CS2 year',
    ask: "Enter a nickname — we'll show the year in review",
    nickAria: 'FACEIT nickname',
    nickPlaceholder: 'FACEIT nickname',
    show: 'Show',
    loading: 'Putting your year together…',
    loadingHint: 'Counting matches, maps and teammates — this takes a couple of seconds',
    notFound: 'Player not found. Check the nickname.',
    retry: 'Try again',
    noMatches: year => `No CS2 matches on FACEIT in ${year}`,
    noMatchesHint: 'The profile still has all-time stats.',
    openProfile: 'Open profile',
    story: 'Year in review',
    brand: year => `CS2 Form · ${year} Wrapped`,
    prev: 'Previous slide',
    next: 'Next slide',
    slideOf: (i, n) => `Slide ${i} of ${n}`,
    introYour: year => `your ${year} in CS2`,
    levelElo: (level, elo) => `Level ${level} · ${elo} ELO`,
    tapHint: 'Tap the card or use the arrows to continue',
    matchesLabel: 'Matches this year',
    winsLine: (wins, wr) => `${wins} ${enPlural(wins, 'win', 'wins')} — ${wr}%`,
    killsLine: (text, n) => `${text} ${enPlural(n, 'kill', 'kills')} this year`,
    truncated: 'Over 1000 matches — this recap covers the last thousand',
    formLabel: 'Your aim',
    kdHint: 'kills per death',
    adrHint: 'damage per round',
    hsHint: 'headshot kills',
    formVerdict: kd => (kd >= 1.4 ? 'Your opponents will remember this year.'
      : kd >= 1 ? 'More kills than deaths — a year in the green.'
        : "Room to grow — next year will be more interesting."),
    bestMonthLabel: 'Best month',
    bestMonthLine: (wr, n) => `${wr}% wins in ${n} ${enPlural(n, 'match', 'matches')}`,
    busiest: (month, n) => `Busiest month — ${month}: ${n} ${enPlural(n, 'match', 'matches')}`,
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    topMapLabel: 'Favourite map',
    mapLine: (n, wr) => `${n} ${enPlural(n, 'match', 'matches')} · ${wr}% wins`,
    bestMapLabel: 'Best win rate',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% wins in ${n} ${enPlural(n, 'match', 'matches')}`,
    matchLabel: 'Match of the year',
    matchTitle: (kills, map) => `${kills} ${enPlural(kills, 'kill', 'kills')} on ${map}`,
    score: 'Score',
    kda: 'K / D / A',
    streaksLabel: 'Streaks',
    winStreak: n => `${n} ${enPlural(n, 'win', 'wins')} in a row`,
    winVerdict: n => (n >= 10 ? 'That was unstoppable.' : n >= 5 ? 'A great run.' : 'Every win counts.'),
    lossStreak: n => `Longest rough patch — ${n} ${enPlural(n, 'loss', 'losses')} in a row.`,
    lossNote: 'Happens to everyone. What matters is what came next.',
    habitsLabel: 'Habits',
    dayLine: 'Most often —',
    timeLine: 'Favourite time —',
    days: ['on Sundays', 'on Mondays', 'on Tuesdays', 'on Wednesdays', 'on Thursdays', 'on Fridays', 'on Saturdays'],
    times: { morning: 'mornings', day: 'afternoons', evening: 'evenings', night: 'nights' },
    mateLabel: 'Teammate of the year',
    mateLine: (n, wr) => `${n} ${enPlural(n, 'match', 'matches')} together, ${wr}% wins`,
    titleLabel: 'Title of the year',
    summaryLabel: 'Your year in numbers',
    cells: {
      matches: 'Matches', winRate: 'Win rate', kd: 'K/D', adr: 'ADR', kills: 'Kills',
      headshots: 'Headshots', bestMatch: 'Match of the year', streak: 'Win streak',
    },
    download: 'Download image',
    copy: 'Copy link',
    copied: 'Link copied',
    copyFailed: "Couldn't copy — copy the address from the browser bar",
    imageSaved: 'Image downloaded',
    friend: "See a friend's recap",
    friendPlaceholder: "Friend's nickname",
  },
}

// Свечение за карточкой: на каждом слайде два пятна (бирюзовое и фиолетовое) в новом месте.
// Координаты — в процентах от карточки. Слайдов больше, чем точек, — идём по кругу.
const GLOWS = [
  [[80, 10], [10, 95]],
  [[20, 15], [90, 85]],
  [[85, 80], [15, 10]],
  [[50, 0], [50, 105]],
  [[10, 60], [95, 25]],
  [[70, 95], [25, 5]],
]

// Анимация появления слайда. Только если человек не просил «меньше движения» в настройках системы.
const SLIDE_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .wrapped-slide { animation: wrapped-in 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
}
@keyframes wrapped-in {
  from { opacity: 0; transform: translateY(14px) scale(0.985); }
  to { opacity: 1; transform: none; }
}`

// Главная: без ника — форма, с ником — история.
// App пересоздаёт страницу (key={nick}), поэтому при новом нике всё начинается с нуля.
export default function Wrapped({ nick }) {
  return nick ? <Story nick={nick} /> : <Ask />
}

function Ask() {
  const t = useT(T)
  return (
    <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
      <Sparkle />
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t.askTitle}</h1>
      <p className="text-soft">{t.ask}</p>
      <NickForm placeholder={t.nickPlaceholder} />
    </Card>
  )
}

// Поле ника + кнопка. Выбрали подсказку или нажали Enter — переходим к итогам этого игрока.
function NickForm({ placeholder }) {
  const t = useT(T)
  const [query, setQuery] = useState('')

  function open(name) {
    const clean = name.trim()
    if (clean) go(wrappedHref(clean))
  }

  return (
    <form onSubmit={e => { e.preventDefault(); open(query) }} className="flex w-full flex-wrap gap-3">
      <NickField type="search" value={query} onChange={setQuery} onPick={open}
        aria-label={t.nickAria} placeholder={placeholder} wrapperClassName="min-w-0 flex-1 basis-48"
        className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm outline-none placeholder:text-[#8A93A6] focus:border-accent/50" />
      <button type="submit"
        className="h-11 flex-none rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
        {t.show}
      </button>
    </form>
  )
}

// Загрузка итогов. res: null — грузим, { data } — пришли, { error } — ошибка.
function Story({ nick }) {
  const t = useT(T)
  const [res, setRes] = useState(null)
  const [attempt, setAttempt] = useState(0) // «Попробовать снова» увеличивает число — эффект запускается заново

  useEffect(() => {
    let ignore = false // станет true, если страница закрылась раньше, чем пришёл ответ
    // Часовой пояс — в минутах к востоку от UTC (Москва → 180). getTimezoneOffset() отдаёт с обратным знаком.
    const tz = -new Date().getTimezoneOffset()
    getJSON(`/api/player/${encodeURIComponent(nick)}/wrapped?tz=${tz}`)
      .then(data => { if (!ignore) setRes({ data }) })
      .catch(error => { if (!ignore) setRes({ error }) })
    return () => { ignore = true }
  }, [nick, attempt])

  function retry() {
    setRes(null)
    setAttempt(a => a + 1)
  }

  if (!res) return <Loading />

  if (res.error) {
    const notFound = res.error.status === 404
    return (
      <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
        <p className="font-display text-xl font-bold">{notFound ? t.notFound : res.error.message}</p>
        {notFound
          ? <NickForm placeholder={t.nickPlaceholder} />
          : <button type="button" onClick={retry}
              className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">{t.retry}</button>}
      </Card>
    )
  }

  const w = res.data
  if (!w.matches) {
    return (
      <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
        <Avatar src={w.avatar} size={88} />
        <p className="font-display text-2xl font-extrabold tracking-tight">{t.noMatches(w.year)}</p>
        <p className="text-soft">{t.noMatchesHint}</p>
        <a href={playerHref(w.nickname)}
          className="inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
          {t.openProfile}
        </a>
      </Card>
    )
  }
  return <Slides w={w} />
}

function Loading() {
  const t = useT(T)
  return (
    <section role="status"
      className="relative flex min-h-[70vh] flex-col items-center justify-center gap-6 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] px-6 text-center backdrop-blur-xl">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full motion-safe:animate-pulse"
        style={{ background: 'radial-gradient(circle, rgba(61,245,208,0.16) 0%, transparent 65%)' }} />
      {/* Кольцо крутится, только если в системе не включено «меньше движения» */}
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" className="relative motion-safe:animate-spin">
        <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--color-accent)" strokeWidth="6"
          strokeLinecap="round" strokeDasharray="163" strokeDashoffset="115" />
      </svg>
      <p className="relative font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{t.loading}</p>
      <p className="relative max-w-sm text-sm text-muted">{t.loadingHint}</p>
    </section>
  )
}

// --- Мелкие кусочки слайдов ---

// Маленькая подпись над главным текстом слайда.
function Label({ children }) {
  return <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">{children}</p>
}

// Огромное число. clamp: на телефоне шрифт меньше, на компьютере — до 8rem.
function Big({ children, className = '' }) {
  return (
    <p className={`font-display text-[clamp(4rem,20vw,8rem)] font-extrabold leading-none tracking-tight tabular-nums ${className}`}>
      {children}
    </p>
  )
}

// Крупное слово (название месяца, карты, звания) — чуть меньше числа, длинные слова переносятся.
function Word({ children, className = '' }) {
  return (
    <p className={`break-words font-display text-[clamp(2.5rem,11vw,5.5rem)] font-extrabold leading-[1.05] tracking-tight ${className}`}>
      {children}
    </p>
  )
}

// Плитка с цифрой: K/D, ADR и так далее.
// compact — для длинных значений («95 / 38 / 16»): шрифт меньше, чтобы не вылезать из плитки.
function Tile({ label, value, hint, compact = false }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 sm:px-5">
      <span className="text-sm text-muted">{label}</span>
      <span className={`break-words font-display font-extrabold tabular-nums ${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`}>{value}</span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  )
}

// --- Сама история ---

function Slides({ w }) {
  const t = useT(T)
  const { lang } = useLang()
  const titles = WRAPPED_TITLES[lang] ?? WRAPPED_TITLES.ru
  const [index, setIndex] = useState(0)
  const [shareMsg, setShareMsg] = useState('')

  const num = n => Math.round(n).toLocaleString(locale(lang)) // 12625 → «12 625» (с тонким пробелом)
  const pct = n => Math.round(n)
  const title = titles[w.title]

  // Список слайдов. Слайд без данных (null или 0) просто не попадает в список.
  const slides = [
    { key: 'intro', body: (
      <div className="flex flex-col items-center gap-6 text-center">
        <Avatar src={w.avatar} size={128} glow />
        <h1 className="font-display text-[clamp(2.25rem,9vw,4.5rem)] font-extrabold leading-[1.05] tracking-tight">
          <span className="break-all text-accent">{w.nickname}</span>,<br />{t.introYour(w.year)}
        </h1>
        <p className="text-lg text-soft">{t.levelElo(w.level, w.elo)}</p>
        <p className="text-sm text-muted">{t.tapHint}</p>
      </div>
    ) },
    { key: 'matches', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.matchesLabel}</Label>
        <Big>{num(w.matches)}</Big>
        <p className="font-display text-2xl font-bold sm:text-3xl">
          <span className="text-accent">{t.winsLine(w.wins, pct(w.win_rate))}</span>
        </p>
        <p className="text-lg text-soft">{t.killsLine(num(w.kills), w.kills)}</p>
        {w.truncated && <p className="text-sm text-muted">{t.truncated}</p>}
      </div>
    ) },
    { key: 'form', body: (
      <div className="flex flex-col gap-6">
        <Label>{t.formLabel}</Label>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
          <Tile label="K/D" value={w.kd.toFixed(2)} hint={t.kdHint} />
          <Tile label="ADR" value={w.adr.toFixed(1)} hint={t.adrHint} />
          <Tile label="HS%" value={`${pct(w.headshots)}%`} hint={t.hsHint} />
        </div>
        <p className="font-display text-xl font-bold sm:text-2xl">{t.formVerdict(w.kd)}</p>
      </div>
    ) },
    (w.best_month || w.busiest_month) && { key: 'months', body: (
      <div className="flex flex-col gap-5">
        {w.best_month && (
          <>
            <Label>{t.bestMonthLabel}</Label>
            <Word>{t.months[w.best_month.month - 1]}</Word>
            <p className="font-display text-2xl font-bold text-accent sm:text-3xl">
              {t.bestMonthLine(pct(w.best_month.win_rate), w.best_month.matches)}
            </p>
          </>
        )}
        {w.busiest_month && (
          <p className="text-lg text-soft">
            {t.busiest(t.months[w.busiest_month.month - 1], w.busiest_month.matches)}
          </p>
        )}
      </div>
    ) },
    (w.top_map || w.best_map) && { key: 'maps', body: (
      <div className="flex flex-col gap-5">
        {w.top_map && (
          <>
            <Label>{t.topMapLabel}</Label>
            <Word>{mapName(w.top_map.map)}</Word>
            <p className="text-lg text-soft">
              {t.mapLine(w.top_map.matches, pct(w.top_map.win_rate))} · K/D {w.top_map.kd.toFixed(2)}
            </p>
          </>
        )}
        {/* Лучшая карта — только если это не та же самая, что любимая */}
        {w.best_map && w.best_map.map !== w.top_map?.map && (
          <div className="mt-2 flex flex-col gap-1 rounded-2xl border border-rival/30 bg-rival/[0.06] px-5 py-4">
            <span className="text-sm font-semibold text-rival">{t.bestMapLabel}</span>
            <span className="font-display text-xl font-bold">
              {t.bestMapLine(mapName(w.best_map.map), pct(w.best_map.win_rate), w.best_map.matches)}
            </span>
          </div>
        )}
      </div>
    ) },
    w.best_match && { key: 'match', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.matchLabel}</Label>
        <Word>{t.matchTitle(w.best_match.kills, mapName(w.best_match.map))}</Word>
        <div className="flex flex-wrap items-center gap-3 text-soft">
          <ResultBadge win={w.best_match.result} />
          <span>{t.score} {w.best_match.score}</span>
          <span className="text-muted">·</span>
          <span>{new Date(w.best_match.played_at).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label={t.kda} compact value={`${w.best_match.kills} / ${w.best_match.deaths} / ${w.best_match.assists}`} />
          <Tile label="K/D" value={w.best_match.kd.toFixed(2)} />
          <Tile label="ADR" value={w.best_match.adr.toFixed(1)} />
          <Tile label="HS%" value={`${pct(w.best_match.headshots)}%`} />
        </div>
      </div>
    ) },
    (w.win_streak > 0 || w.loss_streak > 0) && { key: 'streaks', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.streaksLabel}</Label>
        {w.win_streak > 0 && (
          <>
            <Big className="text-accent">{w.win_streak}</Big>
            <p className="font-display text-2xl font-bold sm:text-3xl">{t.winStreak(w.win_streak)}</p>
            <p className="text-lg text-soft">{t.winVerdict(w.win_streak)}</p>
          </>
        )}
        {/* Серию поражений показываем спокойно: красная только цифра, и рядом всегда текст */}
        {w.loss_streak > 0 && (
          <p className="mt-2 border-t border-white/10 pt-5 text-soft">
            {t.lossStreak(w.loss_streak)} <span className="text-muted">{t.lossNote}</span>
          </p>
        )}
      </div>
    ) },
    { key: 'habits', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.habitsLabel}</Label>
        <p className="text-lg text-soft">{t.dayLine}</p>
        <Word className="-mt-3">{t.days[w.fav_day]}</Word>
        {t.times[w.fav_time] && (
          <>
            <p className="mt-2 text-lg text-soft">{t.timeLine}</p>
            <Word className="-mt-3 text-rival">{t.times[w.fav_time]}</Word>
          </>
        )}
      </div>
    ) },
    w.mate && { key: 'mate', body: (
      <div className="flex flex-col items-center gap-5 text-center">
        <Label>{t.mateLabel}</Label>
        <Avatar src={w.mate.avatar} size={120} ring="rival" />
        <a href={playerHref(w.mate.nickname)}
          className="break-all font-display text-[clamp(2.25rem,9vw,4.5rem)] font-extrabold leading-none tracking-tight underline-offset-8 hover:text-rival hover:underline">
          {w.mate.nickname}
        </a>
        <p className="text-lg text-soft">{t.mateLine(w.mate.matches, pct(w.mate.win_rate))}</p>
      </div>
    ) },
    title && { key: 'title', body: (
      <div className="flex flex-col items-center gap-5 text-center">
        <Label>{t.titleLabel}</Label>
        <Medal />
        <p className="break-words font-display text-[clamp(2.75rem,13vw,7rem)] font-extrabold leading-none tracking-tight text-accent">
          {title[0]}
        </p>
        <p className="text-xl text-soft">{title[1]}</p>
      </div>
    ) },
    { key: 'summary', body: (
      <Summary w={w} title={title} num={num} pct={pct} onMsg={setShareMsg} msg={shareMsg} />
    ) },
  ].filter(Boolean)

  const total = slides.length
  const last = total - 1
  const prev = () => setIndex(i => Math.max(0, i - 1))
  const next = () => setIndex(i => Math.min(last, i + 1))

  // Стрелки ← и → на клавиатуре. Пока человек печатает в поле ника — не мешаем.
  useEffect(() => {
    function onKey(e) {
      if (e.target.closest?.('input, textarea')) return
      if (e.key === 'ArrowRight') setIndex(i => Math.min(last, i + 1))
      if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [last])

  // Нажатие на карточку: левая половина — назад, правая — вперёд.
  // Нажатия на ссылки, кнопки и поле ника не трогаем.
  function onCardClick(e) {
    if (e.target.closest('a, button, input, form, ul')) return
    const box = e.currentTarget.getBoundingClientRect()
    if (e.clientX - box.left < box.width / 2) prev()
    else next()
  }

  const slide = slides[index]
  const [accentAt, rivalAt] = GLOWS[index % GLOWS.length]

  return (
    <section aria-roledescription="carousel" aria-label={t.story} onClick={onCardClick}
      className="relative flex min-h-[70vh] cursor-pointer select-none flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl">
      <style>{SLIDE_CSS}</style>

      {/* Два пятна света; на каждом слайде переезжают на новое место (без анимации при «меньше движения») */}
      <Glow at={accentAt} color="rgba(61,245,208,0.17)" />
      <Glow at={rivalAt} color="rgba(169,155,255,0.13)" />

      {/* Полоски прогресса, как в сторис */}
      <div aria-hidden="true" className="relative flex gap-1.5 px-5 pt-5 sm:px-8 sm:pt-7">
        {slides.map((s, i) => (
          <span key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <span className={`block h-full rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-500 ${
              i <= index ? 'w-full' : 'w-0'}`} />
          </span>
        ))}
      </div>
      <p className="relative px-5 pt-3 text-xs font-semibold uppercase tracking-wider text-muted sm:px-8">
        {t.brand(w.year)}
      </p>

      {/* Сам слайд. key — новый слайд создаётся заново, и анимация появления проигрывается снова */}
      <div key={slide.key} role="group" aria-roledescription="slide" aria-label={t.slideOf(index + 1, total)}
        aria-live="polite"
        className="wrapped-slide relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-10 sm:px-12">
        {slide.body}
      </div>

      <div className="relative flex items-center justify-between gap-3 px-5 pb-5 sm:px-8 sm:pb-7">
        <NavButton label={t.prev} onClick={prev} disabled={index === 0} back />
        <span className="text-sm tabular-nums text-muted" aria-hidden="true">{index + 1} / {total}</span>
        <NavButton label={t.next} onClick={next} disabled={index === last} />
      </div>
    </section>
  )
}

function Glow({ at, color }) {
  return (
    <div aria-hidden="true"
      className="pointer-events-none absolute h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full motion-safe:transition-all motion-safe:duration-700 motion-safe:ease-out"
      style={{ left: `${at[0]}%`, top: `${at[1]}%`, background: `radial-gradient(circle, ${color} 0%, transparent 65%)` }} />
  )
}

function NavButton({ label, onClick, disabled, back = false }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white hover:border-accent/50 hover:text-accent disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-white">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {back ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
      </svg>
    </button>
  )
}

// Последний слайд: все главные цифры, картинка, ссылка и итоги друга.
function Summary({ w, title, num, pct, msg, onMsg }) {
  const t = useT(T)
  const { lang } = useLang()

  const cells = [
    [t.cells.matches, num(w.matches)],
    [t.cells.winRate, `${pct(w.win_rate)}%`],
    [t.cells.kd, w.kd.toFixed(2)],
    [t.cells.adr, w.adr.toFixed(1)],
    [t.cells.kills, num(w.kills)],
    [t.cells.headshots, `${pct(w.headshots)}%`],
    w.best_match && [t.cells.bestMatch, `${w.best_match.kills} · ${mapName(w.best_match.map)}`],
    w.win_streak > 0 && [t.cells.streak, w.win_streak],
  ].filter(Boolean)

  function flash(text) {
    onMsg(text)
    setTimeout(() => onMsg(''), 2500)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      flash(t.copied)
    } catch {
      flash(t.copyFailed)
    }
  }

  // Картинка: на телефоне — меню «Поделиться», на компьютере — скачиваем файл (как в Profile.jsx).
  async function shareImage() {
    const blob = await drawWrappedCard(w, lang)
    const file = new File([blob], `${w.nickname}-${w.year}-cs2form.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${w.nickname} — CS2 Form ${w.year}`, url: window.location.href })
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

  const btn = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold'
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Label>{t.summaryLabel}</Label>
          <p className="break-all font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{w.nickname}</p>
        </div>
        {title && (
          <span className="rounded-full border border-accent/35 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent">
            {title[0]}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cells.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <dt className="truncate text-xs text-muted">{label}</dt>
            <dd className="truncate font-display text-2xl font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={shareImage} className={`${btn} bg-accent text-[#06110E]`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          {t.download}
        </button>
        <button type="button" onClick={copyLink} className={`${btn} border border-white/10 bg-white/[0.04] text-soft hover:text-white`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          {t.copy}
        </button>
        <a href={playerHref(w.nickname)} className={`${btn} border border-white/10 bg-white/[0.04] text-soft hover:text-white`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
          {t.openProfile}
        </a>
        {msg && <span role="status" className="text-sm text-accent">{msg}</span>}
      </div>

      <div className="flex flex-col gap-2 border-t border-white/10 pt-5">
        <span className="text-sm text-muted">{t.friend}</span>
        <NickForm placeholder={t.friendPlaceholder} />
      </div>
    </div>
  )
}

// Значок звания года — медаль.
function Medal() {
  return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3h8l-2.5 6h-3z" />
      <circle cx="12" cy="15" r="6" />
      <path d="M12 12l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" />
    </svg>
  )
}

// Искорка над формой «Введи ник».
function Sparkle() {
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </svg>
  )
}
