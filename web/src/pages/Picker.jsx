import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Avatar, Card, Segmented } from '../components/ui'
import { MATCH_WORDS, plural } from '../format'
import { enPlural, useT } from '../lang'
import { go, pageHref, playerHref } from '../route'
import { useAuth } from '../useAuth'

// Перевес (в процентах винрейта), с которого советуем брать или банить карту.
const EDGE_MIN = 5

const T = {
  ru: {
    title: 'Пик карт',
    subtitle: 'Вставь ссылку на комнату матча — покажем, какие карты брать и какие банить',
    linkLabel: 'Ссылка на комнату FACEIT',
    linkPlaceholder: 'https://www.faceit.com/ru/cs2/room/1-…',
    submit: 'Анализировать',
    loading: 'Загрузка…',
    help: 'Открой комнату матча на FACEIT и скопируй ссылку из адресной строки браузера.',
    badLink: 'Это не похоже на ссылку на комнату FACEIT. Скопируй адрес целиком из адресной строки.',
    notFound: 'Матч не найден. Проверь ссылку.',
    notReady: 'Команды ещё не собраны. Попробуй, когда все игроки примут матч.',
    myTeam: 'Моя команда',
    pick: 'Берите',
    ban: 'Баньте',
    even: 'Явных перевесов нет — команды на картах примерно равны. Берите то, что удобнее вашей команде.',
    picked: 'Выбрана',
    pickedVerdict: (map, edge) => edge === null
      ? `Карта матча — ${map}: сравнить не получится, слишком мало матчей.`
      : edge >= EDGE_MIN ? `Карта матча — ${map}: перевес у вас, ${fmtEdge(edge)}.`
        : edge <= -EDGE_MIN ? `Карта матча — ${map}: перевес у соперника, ${fmtEdge(edge)}.`
          : `Карта матча — ${map}: команды примерно равны (${fmtEdge(edge)}).`,
    status: {
      VOTING: 'Идёт выбор карт',
      CONFIGURING: 'Сервер готовится',
      READY: 'Матч скоро начнётся',
      ONGOING: 'Матч идёт',
      FINISHED: 'Матч завершён',
      CANCELLED: 'Матч отменён',
    },
    us: 'Вы',
    them: 'Соперник',
    level: level => `${level} ур.`,
    maps: 'Карты',
    lowData: 'мало матчей',
    know: (n, total) => `знают карту: ${n} из ${total}`,
    matches: n => `${n} ${plural(n, MATCH_WORDS)}`,
    lifetime: 'Статистика за всё время, включая матчи CS:GO. «Знают карту» — у игрока 10+ матчей на ней.',
    allMaps: 'Выбор карт уже закончился, поэтому показываем все карты, на которых играли игроки.',
    noMaps: 'У игроков нет общей статистики по картам.',
    edgeLabel: 'Перевес вашей команды',
  },
  en: {
    title: 'Map picker',
    subtitle: 'Paste a match room link — see which maps to pick and which to ban',
    linkLabel: 'FACEIT room link',
    linkPlaceholder: 'https://www.faceit.com/en/cs2/room/1-…',
    submit: 'Analyze',
    loading: 'Loading…',
    help: 'Open the match room on FACEIT and copy the link from your browser\'s address bar.',
    badLink: 'That doesn\'t look like a FACEIT room link. Copy the full address from the address bar.',
    notFound: 'Match not found. Check the link.',
    notReady: 'Teams aren\'t ready yet. Try again once everyone has accepted the match.',
    myTeam: 'My team',
    pick: 'Pick',
    ban: 'Ban',
    even: 'No clear edge — the teams are roughly even on every map. Pick what your team is comfortable with.',
    picked: 'Picked',
    pickedVerdict: (map, edge) => edge === null
      ? `Match map — ${map}: not enough matches to compare.`
      : edge >= EDGE_MIN ? `Match map — ${map}: your team has the edge, ${fmtEdge(edge)}.`
        : edge <= -EDGE_MIN ? `Match map — ${map}: the opponents have the edge, ${fmtEdge(edge)}.`
          : `Match map — ${map}: the teams are about even (${fmtEdge(edge)}).`,
    status: {
      VOTING: 'Map veto in progress',
      CONFIGURING: 'Server is being set up',
      READY: 'Match starts soon',
      ONGOING: 'Match in progress',
      FINISHED: 'Match finished',
      CANCELLED: 'Match cancelled',
    },
    us: 'You',
    them: 'Opponent',
    level: level => `Lvl ${level}`,
    maps: 'Maps',
    lowData: 'too few matches',
    know: (n, total) => `know the map: ${n} of ${total}`,
    matches: n => `${n} ${enPlural(n, 'match', 'matches')}`,
    lifetime: 'All-time stats, including CS:GO matches. "Know the map" means 10+ matches on it.',
    allMaps: 'The veto is over, so we show every map the players have played.',
    noMaps: 'The players have no map stats to compare.',
    edgeLabel: 'Your team\'s edge',
  },
}

// Ошибки API → ключ текста в T.
const ERROR_KEYS = { 400: 'badLink', 404: 'notFound', 422: 'notReady' }

// +12% / −15% (настоящий знак минус, как в типографике).
function fmtEdge(edge) {
  const n = Math.round(edge)
  if (n > 0) return `+${n}%`
  if (n < 0) return `−${Math.abs(n)}%`
  return '0%'
}

// Приводим название карты к одному виду, чтобы сравнить «Dust II» и «de_dust2»:
// маленькие буквы, без «de_», « ii» → «2», только буквы и цифры.
function normMap(name) {
  return name.toLowerCase().replace(/^de_/, '').replace(/\s+ii\b/, '2').replace(/[^a-z0-9]/g, '')
}

// «team_lilpeepfan-» → «lilpeepfan-»: FACEIT называет команды по капитану.
function teamName(name) {
  return (name || '').replace(/^team_/, '')
}

// Из каких полей ответа берём «свою» и «чужую» сторону, и с каким знаком перевес.
// edge в API считается для команды A, поэтому для команды B переворачиваем знак.
function perspective(map, side) {
  const other = side === 'a' ? 'b' : 'a'
  const edge = map.edge === null ? null : side === 'a' ? map.edge : -map.edge
  return { mine: map[side], theirs: map[other], edge }
}

// Совет: до 2 карт с перевесом от +5% (берём) и одна худшая карта с −5% и ниже (баним).
function advice(maps, side) {
  const withEdge = maps
    .map(m => ({ map: m.map, edge: perspective(m, side).edge }))
    .filter(m => m.edge !== null)
  const pick = withEdge.filter(m => m.edge >= EDGE_MIN).sort((x, y) => y.edge - x.edge).slice(0, 2)
  const worst = withEdge.filter(m => m.edge <= -EDGE_MIN).sort((x, y) => x.edge - y.edge)[0]
  return { pick, ban: worst ?? null }
}

function Roster({ team, color, label }) {
  const t = useT(T)
  return (
    <Card className="flex min-w-0 flex-1 basis-72 flex-col gap-4 p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`truncate font-display text-lg font-bold ${color === 'rival' ? 'text-rival' : 'text-accent'}`}>
          {teamName(team.name)}
        </h2>
        <span className="flex-none text-sm text-muted">{label}</span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {team.players.map(p => (
          <li key={p.nickname} className="flex items-center gap-3">
            <Avatar src={p.avatar} size={36} ring={color} />
            <a href={playerHref(p.nickname)} className="min-w-0 flex-1 truncate font-medium hover:text-accent">
              {p.nickname}
            </a>
            <span className="flex-none rounded-md bg-white/5 px-2 py-0.5 text-xs text-soft tabular-nums">
              {t.level(p.level)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

// Полоска винрейта: подпись, полоса, проценты.
function WinBar({ label, rate, color }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 flex-none truncate text-sm text-soft">{label}</span>
      <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5">
        <div className={`h-full rounded-full ${color === 'rival' ? 'bg-rival' : 'bg-accent'}`}
          style={{ width: `${Math.min(100, Math.max(0, rate))}%` }} />
      </div>
      <span className={`w-12 flex-none text-right font-display font-bold tabular-nums ${color === 'rival' ? 'text-rival' : 'text-accent'}`}>
        {Math.round(rate)}%
      </span>
    </div>
  )
}

function EdgeBadge({ edge }) {
  const t = useT(T)
  if (edge === null) {
    return <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-muted">{t.lowData}</span>
  }
  const cls = edge >= EDGE_MIN ? 'bg-accent/15 text-accent'
    : edge <= -EDGE_MIN ? 'bg-loss/15 text-loss'
      : 'bg-white/5 text-soft'
  return (
    <span title={t.edgeLabel} className={`rounded-md px-2 py-0.5 text-sm font-bold tabular-nums ${cls}`}>
      <span className="sr-only">{t.edgeLabel}: </span>{fmtEdge(edge)}
    </span>
  )
}

// initialMatch — ссылка или id матча из адреса (?match=...). Есть — анализируем сразу.
export default function Picker({ initialMatch = '' }) {
  const t = useT(T)
  const { me } = useAuth() ?? {}
  const [link, setLink] = useState(initialMatch)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(initialMatch))
  const [error, setError] = useState('')
  // Какой матч загружать. Новый объект — новый запрос (даже для той же ссылки).
  const [query, setQuery] = useState(() => (initialMatch ? { match: initialMatch } : null))
  // Команду выбрали вручную — 'a' или 'b'. null — выбираем сами (см. side ниже).
  const [chosen, setChosen] = useState(null)

  useEffect(() => {
    if (!query) return
    let ignore = false
    getJSON(`/api/picker?match=${encodeURIComponent(query.match)}`)
      .then(d => { if (!ignore) setData(d) })
      .catch(err => {
        if (ignore) return
        // Для известных ошибок запоминаем ключ текста из T, остальные — как прислал api.js.
        setError(ERROR_KEYS[err.status] ?? err.message)
        setData(null)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [query])

  function onSubmit(e) {
    e.preventDefault()
    const value = link.trim()
    if (!value) return
    // Новая ссылка — меняем адрес (страницей с анализом можно поделиться). Та же — просто обновляем.
    if (value !== initialMatch) {
      go(`${pageHref('picker')}?match=${encodeURIComponent(value)}`)
      return
    }
    setLoading(true)
    setError('')
    setQuery({ match: value })
  }

  // Моя команда: выбранная вручную, иначе та, где есть мой ник, иначе команда A.
  const myNick = me?.faceit_nickname?.toLowerCase()
  const inB = Boolean(myNick && data?.b.players.some(p => p.nickname.toLowerCase() === myNick))
  const side = chosen ?? (inB ? 'b' : 'a')
  const other = side === 'a' ? 'b' : 'a'

  const maps = data?.maps ?? []
  const tip = data ? advice(maps, side) : null
  const pickedSet = new Set((data?.picked ?? []).map(normMap))
  const pickedMap = maps.find(m => pickedSet.has(normMap(m.map)))

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <label htmlFor="picker-link" className="text-sm text-muted">{t.linkLabel}</label>
        <div className="flex flex-wrap gap-3">
          <input id="picker-link" type="text" inputMode="url" autoComplete="off" spellCheck="false"
            value={link} onChange={e => setLink(e.target.value)} placeholder={t.linkPlaceholder}
            className="h-12 min-w-0 flex-1 basis-64 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
          <button type="submit" disabled={loading}
            className="h-12 rounded-xl bg-accent px-7 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {loading ? t.loading : t.submit}
          </button>
        </div>
        <p className="text-sm text-muted">{t.help}</p>
      </form>

      {error && <Card className="px-6 py-5 text-soft">{t[error] ?? error}</Card>}

      {data && (
        <>
          {/* Сначала вывод одной строкой, потом подробности. */}
          <Card className="flex flex-col gap-3 p-6 sm:p-7">
            {pickedMap && (
              <p className="font-display text-lg font-bold">
                {t.pickedVerdict(pickedMap.map, perspective(pickedMap, side).edge)}
              </p>
            )}
            {tip.pick.length === 0 && !tip.ban ? (
              <p className={pickedMap ? 'text-soft' : 'font-display text-lg font-bold'}>{t.even}</p>
            ) : (
              <p className={`flex flex-wrap gap-x-2 gap-y-1 ${pickedMap ? 'text-soft' : 'font-display text-xl font-bold'}`}>
                {tip.pick.length > 0 && (
                  <span>
                    {t.pick}:{' '}
                    {tip.pick.map((m, i) => (
                      <span key={m.map}>
                        {i > 0 && ', '}
                        {m.map} <span className="text-accent tabular-nums">({fmtEdge(m.edge)})</span>
                      </span>
                    ))}
                  </span>
                )}
                {tip.pick.length > 0 && tip.ban && <span aria-hidden="true" className="text-muted">·</span>}
                {tip.ban && (
                  <span>
                    {t.ban}: {tip.ban.map} <span className="text-loss tabular-nums">({fmtEdge(tip.ban.edge)})</span>
                  </span>
                )}
              </p>
            )}
            {t.status[data.status] && <span className="text-sm text-muted">{t.status[data.status]}</span>}
          </Card>

          <Segmented label={t.myTeam} value={side} onChange={setChosen}
            options={[
              { value: 'a', label: teamName(data.a.name) },
              { value: 'b', label: teamName(data.b.name) },
            ]} />

          <div className="flex flex-wrap gap-4">
            <Roster team={data[side]} color="accent" label={t.us} />
            <Roster team={data[other]} color="rival" label={t.them} />
          </div>

          <Card className="flex flex-col gap-1 p-6 sm:p-7">
            <h2 className="pb-2 font-display text-xl font-bold">{t.maps}</h2>
            {maps.length === 0 && <p className="text-muted">{t.noMaps}</p>}
            {maps.map(m => {
              const p = perspective(m, side)
              const isPicked = pickedSet.has(normMap(m.map))
              return (
                <div key={m.map}
                  className={`flex flex-col gap-2.5 border-t border-white/5 py-4 first-of-type:border-t-0 ${p.edge === null ? 'opacity-60' : ''}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold">{m.map}</span>
                    {isPicked && (
                      <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-[#06110E]">{t.picked}</span>
                    )}
                    <span className="ml-auto"><EdgeBadge edge={p.edge} /></span>
                  </div>
                  <WinBar label={t.us} rate={p.mine.win_rate} color="accent" />
                  <WinBar label={t.them} rate={p.theirs.win_rate} color="rival" />
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span>
                      <span className="text-accent">{t.us}:</span> {t.matches(p.mine.matches)} · {t.know(p.mine.players, data[side].players.length)}
                    </span>
                    <span>
                      <span className="text-rival">{t.them}:</span> {t.matches(p.theirs.matches)} · {t.know(p.theirs.players, data[other].players.length)}
                    </span>
                  </div>
                </div>
              )
            })}
          </Card>

          <div className="flex flex-col gap-1 text-sm text-muted">
            {data.match_pool === false && <p>{t.allMaps}</p>}
            <p>{t.lifetime}</p>
          </div>
        </>
      )}
    </div>
  )
}
