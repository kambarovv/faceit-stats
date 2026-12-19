import { useEffect, useMemo, useState } from 'react'
import { getJSON } from '../api'
import { locale, pl, useLang, useT } from '../lang'
import { Card, Segmented } from './ui'

// Календарь активности (квадратик на каждый день за год, как на GitHub) и «сейчас против прошлого».
// Оба блока — из одного запроса GET /api/player/{nick}/activity?tz= (сервер держит ответ час).
// Цвет дня: бирюзовый — побед больше, красный — поражений больше, серый — поровну; ярче — больше матчей.

const T = {
  en: {
    calTitle: 'Activity',
    calSum: (m, d) => `${m} ${m === 1 ? 'match' : 'matches'} on ${d} ${d === 1 ? 'day' : 'days'} in the last year`,
    streak: n => `Longest streak: ${n} ${n === 1 ? 'day' : 'days'} in a row`,
    more: 'More wins', less: 'More losses', even: 'Even',
    day: (date, m, w, l) => `${date}: ${m} ${m === 1 ? 'match' : 'matches'}, ${w} W – ${l} L`,
    noDay: date => `${date}: no matches`,
    tap: 'Hover or tap a day to see its matches.',
    truncated: 'Only the last 1000 matches are shown.',
    empty: 'No matches in the last year.',
    pastTitle: 'Now vs the past',
    pastSub: 'Last 20 matches vs 20 matches before that date',
    ago: n => `${n} ${n === 1 ? 'month' : 'months'} ago`,
    agoShort: n => `${n} mo`,
    now: 'Now', winrate: 'Win rate',
    better: (n, of) => `Better in ${n} of ${of}`,
    pastEmpty: 'Not enough matches in the past to compare.',
    failed: "Couldn't load activity — try again later.",
  },
  ru: {
    calTitle: 'Активность',
    calSum: (m, d) => `${m} ${pl('ru', m, { one: 'матч', few: 'матча', many: 'матчей' })} за год, ${d} ${pl('ru', d, { one: 'игровой день', few: 'игровых дня', many: 'игровых дней' })}`,
    streak: n => `Самая длинная серия: ${n} ${pl('ru', n, { one: 'день', few: 'дня', many: 'дней' })} подряд`,
    more: 'Больше побед', less: 'Больше поражений', even: 'Поровну',
    day: (date, m, w, l) => `${date}: ${m} ${pl('ru', m, { one: 'матч', few: 'матча', many: 'матчей' })}, ${w} W – ${l} L`,
    noDay: date => `${date}: матчей нет`,
    tap: 'Нажми на день, чтобы увидеть матчи.',
    truncated: 'Показаны только последние 1000 матчей.',
    empty: 'За последний год матчей нет.',
    pastTitle: 'Сейчас и в прошлом',
    pastSub: 'Последние 20 матчей против 20 матчей до этой даты',
    ago: n => `${n} ${pl('ru', n, { one: 'месяц', few: 'месяца', many: 'месяцев' })} назад`,
    agoShort: n => `${n} мес.`,
    now: 'Сейчас', winrate: 'Винрейт',
    better: (n, of) => `Лучше в ${n} из ${of}`,
    pastEmpty: 'В прошлом слишком мало матчей — сравнивать не с чем.',
    failed: 'Не удалось загрузить активность — попробуй позже.',
  },
  uz: {
    calTitle: 'Faollik',
    calSum: (m, d) => `Oxirgi yilda ${d} kunda ${m} ta o'yin`,
    streak: n => `Eng uzun seriya: ketma-ket ${n} kun`,
    more: "Ko'proq g'alaba", less: "Ko'proq mag'lubiyat", even: 'Teng',
    day: (date, m, w, l) => `${date}: ${m} ta o'yin, ${w} W – ${l} L`,
    noDay: date => `${date}: o'yin yo'q`,
    tap: "O'yinlarni ko'rish uchun kunni bos.",
    truncated: "Faqat oxirgi 1000 ta o'yin ko'rsatilgan.",
    empty: "Oxirgi yilda o'yinlar yo'q.",
    pastTitle: "Hozir va o'tmishda",
    pastSub: "Oxirgi 20 ta o'yin va shu sanagacha bo'lgan 20 ta o'yin",
    ago: n => `${n} oy oldin`,
    agoShort: n => `${n} oy`,
    now: 'Hozir', winrate: "G'alaba foizi",
    better: (n, of) => `${of} tadan ${n} tasida yaxshiroq`,
    pastEmpty: "O'tmishda o'yinlar juda kam — solishtirib bo'lmaydi.",
    failed: "Faollikni yuklab bo'lmadi — keyinroq urinib ko'r.",
  },
  uk: {
    calTitle: 'Активність',
    calSum: (m, d) => `${m} ${pl('uk', m, { one: 'матч', few: 'матчі', many: 'матчів' })} за рік, ${d} ${pl('uk', d, { one: 'ігровий день', few: 'ігрові дні', many: 'ігрових днів' })}`,
    streak: n => `Найдовша серія: ${n} ${pl('uk', n, { one: 'день', few: 'дні', many: 'днів' })} поспіль`,
    more: 'Більше перемог', less: 'Більше поразок', even: 'Порівну',
    day: (date, m, w, l) => `${date}: ${m} ${pl('uk', m, { one: 'матч', few: 'матчі', many: 'матчів' })}, ${w} W – ${l} L`,
    noDay: date => `${date}: матчів немає`,
    tap: 'Натисни на день, щоб побачити матчі.',
    truncated: 'Показано лише останні 1000 матчів.',
    empty: 'За останній рік матчів немає.',
    pastTitle: 'Зараз і в минулому',
    pastSub: 'Останні 20 матчів проти 20 матчів до цієї дати',
    ago: n => `${n} ${pl('uk', n, { one: 'місяць', few: 'місяці', many: 'місяців' })} тому`,
    agoShort: n => `${n} міс.`,
    now: 'Зараз', winrate: 'Вінрейт',
    better: (n, of) => `Краще в ${n} з ${of}`,
    pastEmpty: 'У минулому замало матчів — нема з чим порівнювати.',
    failed: 'Не вдалося завантажити активність — спробуй пізніше.',
  },
  pt: {
    calTitle: 'Atividade',
    calSum: (m, d) => `${m} ${m === 1 ? 'partida' : 'partidas'} em ${d} ${d === 1 ? 'dia' : 'dias'} no último ano`,
    streak: n => `Maior sequência: ${n} ${n === 1 ? 'dia' : 'dias'} seguidos`,
    more: 'Mais vitórias', less: 'Mais derrotas', even: 'Empate',
    day: (date, m, w, l) => `${date}: ${m} ${m === 1 ? 'partida' : 'partidas'}, ${w} V – ${l} D`,
    noDay: date => `${date}: sem partidas`,
    tap: 'Toque em um dia para ver as partidas.',
    truncated: 'Só as últimas 1000 partidas são mostradas.',
    empty: 'Nenhuma partida no último ano.',
    pastTitle: 'Agora e no passado',
    pastSub: 'Últimas 20 partidas vs 20 partidas antes dessa data',
    ago: n => `há ${n} ${n === 1 ? 'mês' : 'meses'}`,
    agoShort: n => `${n} ${n === 1 ? 'mês' : 'meses'}`,
    now: 'Agora', winrate: 'Taxa de vitória',
    better: (n, of) => `Melhor em ${n} de ${of}`,
    pastEmpty: 'Poucas partidas no passado para comparar.',
    failed: 'Não foi possível carregar a atividade — tente mais tarde.',
  },
  es: {
    calTitle: 'Actividad',
    calSum: (m, d) => `${m} ${m === 1 ? 'partida' : 'partidas'} en ${d} ${d === 1 ? 'día' : 'días'} en el último año`,
    streak: n => `Racha más larga: ${n} ${n === 1 ? 'día' : 'días'} seguidos`,
    more: 'Más victorias', less: 'Más derrotas', even: 'Empate',
    day: (date, m, w, l) => `${date}: ${m} ${m === 1 ? 'partida' : 'partidas'}, ${w} V – ${l} D`,
    noDay: date => `${date}: sin partidas`,
    tap: 'Toca un día para ver sus partidas.',
    truncated: 'Solo se muestran las últimas 1000 partidas.',
    empty: 'No hay partidas en el último año.',
    pastTitle: 'Ahora y en el pasado',
    pastSub: 'Últimas 20 partidas frente a 20 partidas antes de esa fecha',
    ago: n => `hace ${n} ${n === 1 ? 'mes' : 'meses'}`,
    agoShort: n => `${n} ${n === 1 ? 'mes' : 'meses'}`,
    now: 'Ahora', winrate: 'Victorias',
    better: (n, of) => `Mejor en ${n} de ${of}`,
    pastEmpty: 'Muy pocas partidas en el pasado para comparar.',
    failed: 'No se pudo cargar la actividad — inténtalo más tarde.',
  },
  de: {
    calTitle: 'Aktivität',
    calSum: (m, d) => `${m} ${m === 1 ? 'Match' : 'Matches'} an ${d} ${d === 1 ? 'Tag' : 'Tagen'} im letzten Jahr`,
    streak: n => `Längste Serie: ${n} ${n === 1 ? 'Tag' : 'Tage'} am Stück`,
    more: 'Mehr Siege', less: 'Mehr Niederlagen', even: 'Ausgeglichen',
    day: (date, m, w, l) => `${date}: ${m} ${m === 1 ? 'Match' : 'Matches'}, ${w} S – ${l} N`,
    noDay: date => `${date}: keine Matches`,
    tap: 'Tippe auf einen Tag, um seine Matches zu sehen.',
    truncated: 'Nur die letzten 1000 Matches werden gezeigt.',
    empty: 'Keine Matches im letzten Jahr.',
    pastTitle: 'Jetzt und früher',
    pastSub: 'Letzte 20 Matches gegen 20 Matches vor diesem Datum',
    ago: n => `vor ${n} ${n === 1 ? 'Monat' : 'Monaten'}`,
    agoShort: n => `${n} Mon.`,
    now: 'Jetzt', winrate: 'Siegquote',
    better: (n, of) => `Besser in ${n} von ${of}`,
    pastEmpty: 'Zu wenige frühere Matches für einen Vergleich.',
    failed: 'Aktivität konnte nicht geladen werden — versuch es später.',
  },
  pl: {
    calTitle: 'Aktywność',
    calSum: (m, d) => `${m} ${pl('pl', m, { one: 'mecz', few: 'mecze', many: 'meczów' })} w ${d} ${d === 1 ? 'dzień' : 'dni'} w ostatnim roku`,
    streak: n => `Najdłuższa seria: ${n} ${n === 1 ? 'dzień' : 'dni'} z rzędu`,
    more: 'Więcej wygranych', less: 'Więcej porażek', even: 'Remis',
    day: (date, m, w, l) => `${date}: ${m} ${pl('pl', m, { one: 'mecz', few: 'mecze', many: 'meczów' })}, ${w} W – ${l} P`,
    noDay: date => `${date}: brak meczów`,
    tap: 'Dotknij dnia, aby zobaczyć mecze.',
    truncated: 'Pokazano tylko ostatnie 1000 meczów.',
    empty: 'Brak meczów w ostatnim roku.',
    pastTitle: 'Teraz i w przeszłości',
    pastSub: 'Ostatnie 20 meczów vs 20 meczów przed tą datą',
    ago: n => `${n} ${pl('pl', n, { one: 'miesiąc', few: 'miesiące', many: 'miesięcy' })} temu`,
    agoShort: n => `${n} mies.`,
    now: 'Teraz', winrate: 'Wygrane',
    better: (n, of) => `Lepiej w ${n} z ${of}`,
    pastEmpty: 'Za mało meczów w przeszłości, by porównać.',
    failed: 'Nie udało się wczytać aktywności — spróbuj później.',
  },
  tr: {
    calTitle: 'Aktivite',
    calSum: (m, d) => `Son bir yılda ${d} günde ${m} maç`,
    streak: n => `En uzun seri: art arda ${n} gün`,
    more: 'Daha çok galibiyet', less: 'Daha çok mağlubiyet', even: 'Eşit',
    day: (date, m, w, l) => `${date}: ${m} maç, ${w} G – ${l} M`,
    noDay: date => `${date}: maç yok`,
    tap: 'Maçları görmek için bir güne dokun.',
    truncated: 'Yalnızca son 1000 maç gösteriliyor.',
    empty: 'Son bir yılda maç yok.',
    pastTitle: 'Şimdi ve geçmişte',
    pastSub: 'Son 20 maç ile o tarihten önceki 20 maç',
    ago: n => `${n} ay önce`,
    agoShort: n => `${n} ay`,
    now: 'Şimdi', winrate: 'Kazanma oranı',
    better: (n, of) => `${of} ölçütün ${n} tanesinde daha iyi`,
    pastEmpty: 'Karşılaştırmak için geçmişte yeterli maç yok.',
    failed: 'Aktivite yüklenemedi — daha sonra tekrar dene.',
  },
}

const CELL = 12 // клетка вместе с промежутком, px в координатах SVG
const GAP = 3
const MONDAY_FIRST = d => (d.getUTCDay() + 6) % 7 // 0 = понедельник

// Дата "2026-03-14" → объект Date в UTC (часы не важны, считаем только дни).
const parseDay = s => new Date(s + 'T00:00:00Z')
const dayKey = d => d.toISOString().slice(0, 10)

function dayColor(day) {
  if (!day) return 'rgba(255,255,255,0.06)'
  const { matches: m, wins: w } = day
  const alpha = m >= 7 ? 1 : m >= 4 ? 0.75 : m >= 2 ? 0.55 : 0.35
  const rgb = w * 2 > m ? '61,245,208' : w * 2 < m ? '255,107,122' : '154,163,178'
  return `rgba(${rgb},${alpha})`
}

export default function Activity({ nickname }) {
  const t = useT(T)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let alive = true
    // Часовой пояс — в минутах к востоку от UTC; getTimezoneOffset() отдаёт с обратным знаком.
    const tz = -new Date().getTimezoneOffset()
    getJSON(`/api/player/${encodeURIComponent(nickname)}/activity?tz=${tz}`)
      .then(d => { if (alive) setData(d) })
      .catch(() => { if (alive) setError(true) })
    return () => { alive = false }
  }, [nickname])

  if (error) return <Card className="p-5 text-sm text-muted sm:p-7">{t.failed}</Card>
  if (!data) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Card className="h-56 animate-pulse" />
        <Card className="h-64 animate-pulse" />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <Calendar data={data} />
      <PastSelf data={data} />
    </div>
  )
}

function Calendar({ data }) {
  const t = useT(T)
  const { lang } = useLang()
  const [picked, setPicked] = useState(null)

  const byDate = useMemo(() => Object.fromEntries(data.days.map(d => [d.date, d])), [data])
  const fmt = useMemo(() => new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', timeZone: 'UTC' }), [lang])
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(locale(lang), { month: 'short', timeZone: 'UTC' }), [lang])

  const total = data.days.reduce((s, d) => s + d.matches, 0)
  const streak = useMemo(() => longestStreak(data.days), [data])

  const describe = key => {
    const d = byDate[key]
    const date = fmt.format(parseDay(key))
    return d ? t.day(date, d.matches, d.wins, d.matches - d.wins) : t.noDay(date)
  }

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t.calTitle}</h2>
        <p className="text-sm text-muted">
          {total > 0 ? t.calSum(total, data.days.length) : t.empty}
          {streak > 1 && <> · {t.streak(streak)}</>}
        </p>
      </div>

      {/* Год целиком не влезет в телефон — там показываем последние полгода. */}
      <div className="hidden sm:block">
        <Grid data={data} weeks={53} byDate={byDate} monthFmt={monthFmt} picked={picked} onPick={setPicked} describe={describe} />
      </div>
      <div className="sm:hidden">
        <Grid data={data} weeks={26} byDate={byDate} monthFmt={monthFmt} picked={picked} onPick={setPicked} describe={describe} />
      </div>

      <p className="min-h-5 text-sm text-soft" aria-live="polite">{picked ? describe(picked) : t.tap}</p>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
        <Legend color="rgba(61,245,208,0.75)" label={t.more} />
        <Legend color="rgba(255,107,122,0.75)" label={t.less} />
        <Legend color="rgba(154,163,178,0.75)" label={t.even} />
      </div>
      {data.truncated && <p className="text-xs text-muted">{t.truncated}</p>}
    </Card>
  )
}

function Legend({ color, label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-3 w-3 rounded-sm" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  )
}

// Сетка: столбец — неделя (с понедельника), строка — день недели. Последний столбец — текущая неделя.
function Grid({ data, weeks, byDate, monthFmt, picked, onPick, describe }) {
  const to = parseDay(data.to)
  const from = parseDay(data.from)
  // Понедельник первой показанной недели.
  const start = new Date(to)
  start.setUTCDate(to.getUTCDate() - MONDAY_FIRST(to) - (weeks - 1) * 7)

  const cells = []
  const months = []
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const day = new Date(start)
      day.setUTCDate(start.getUTCDate() + w * 7 + d)
      if (day > to || day < from) continue
      const key = dayKey(day)
      if (day.getUTCDate() === 1 || (w === 0 && d === 0)) {
        months.push({ w, label: monthFmt.format(day) })
      }
      cells.push({ key, x: w * CELL, y: 16 + d * CELL })
    }
  }
  // Подпись месяца, слишком близкая к предыдущей (обрезанный первый месяц), мешает — убираем.
  const labels = months.filter((m, i) => i === 0 ? months.length < 2 || months[1].w - m.w >= 3 : true)

  const width = weeks * CELL
  const height = 16 + 7 * CELL
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={describe(data.to)}>
      {labels.map(m => (
        <text key={`${m.w}-${m.label}`} x={m.w * CELL} y={10} className="fill-current text-muted" fontSize="9">{m.label}</text>
      ))}
      {cells.map(c => (
        <rect key={c.key} x={c.x} y={c.y} width={CELL - GAP} height={CELL - GAP} rx="2"
          fill={dayColor(byDate[c.key])}
          stroke={picked === c.key ? '#fff' : 'none'} strokeWidth="1"
          onClick={() => onPick(c.key)} onMouseEnter={() => onPick(c.key)} className="cursor-pointer">
          <title>{describe(c.key)}</title>
        </rect>
      ))}
    </svg>
  )
}

// Самая длинная серия дней подряд с матчами (дни уже отсортированы по дате).
function longestStreak(days) {
  let best = 0
  let run = 0
  let prev = null
  for (const d of days) {
    const cur = parseDay(d.date)
    run = prev && cur - prev === 86400000 ? run + 1 : 1
    best = Math.max(best, run)
    prev = cur
  }
  return best
}

function PastSelf({ data }) {
  const t = useT(T)
  const { lang } = useLang()
  const [months, setMonths] = useState(data.past[data.past.length > 1 ? 1 : 0]?.months)
  const past = data.past.find(p => p.months === months)

  const num = (v, digits) => new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v)

  if (!data.now || !past) {
    return (
      <Card className="flex flex-col gap-2 p-5 sm:p-7">
        <h2 className="font-display text-xl font-bold">{t.pastTitle}</h2>
        <p className="text-sm text-muted">{t.pastEmpty}</p>
      </Card>
    )
  }

  const rows = [
    past.elo > 0 && data.elo > 0 && { name: 'ELO', then: past.elo, now: data.elo, digits: 0 },
    { name: 'K/D', then: past.form.kd, now: data.now.kd, digits: 2 },
    { name: 'ADR', then: past.form.adr, now: data.now.adr, digits: 1 },
    { name: t.winrate, then: past.form.win_rate, now: data.now.win_rate, digits: 0, unit: '%' },
    { name: 'HS', then: past.form.headshots, now: data.now.headshots, digits: 0, unit: '%', neutral: true },
  ].filter(Boolean)
  const judged = rows.filter(r => !r.neutral)
  const better = judged.filter(r => r.now > r.then).length

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t.pastTitle}</h2>
        <p className="text-sm text-muted">{t.pastSub}</p>
      </div>
      {data.past.length > 1 && (
        <Segmented label={t.pastTitle} value={months} onChange={setMonths}
          options={data.past.map(p => ({ value: p.months, label: t.agoShort(p.months) }))} />
      )}
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th scope="col" className="py-2 font-medium" />
            <th scope="col" className="py-2 text-right font-medium">{t.ago(past.months)}</th>
            <th scope="col" className="py-2 text-right font-medium">{t.now}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const diff = r.now - r.then
            const up = diff > 0
            const tiny = Math.abs(diff) < 10 ** -r.digits / 2
            const color = tiny || r.neutral ? 'text-soft' : up ? 'text-accent' : 'text-loss'
            return (
              <tr key={r.name} className="border-t border-white/5">
                <th scope="row" className="py-3 text-left font-medium text-soft">{r.name}</th>
                <td className="py-3 text-right tabular-nums text-muted">{num(r.then, r.digits)}{r.unit}</td>
                <td className="py-3 text-right tabular-nums">
                  <span className="font-semibold">{num(r.now, r.digits)}{r.unit}</span>
                  {!tiny && (
                    <span className={`ml-2 text-xs ${color}`}>{up ? '+' : '−'}{num(Math.abs(diff), r.digits)}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="text-sm font-semibold">
        <span className={better * 2 > judged.length ? 'text-accent' : better * 2 < judged.length ? 'text-loss' : 'text-soft'}>
          {t.better(better, judged.length)}
        </span>
      </p>
    </Card>
  )
}
