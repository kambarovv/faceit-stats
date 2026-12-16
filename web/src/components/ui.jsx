import { useState } from 'react'
import { plural } from '../format'
import { enPlural, pl, useT } from '../lang'
import { ELO_PER_WIN, LEVEL_MIN } from '../levels'

const T = {
  ru: {
    higher: 'Выше, чем за всё время',
    lower: 'Ниже, чем за всё время',
    better: 'Лучше, чем за всё время',
    worse: 'Хуже, чем за всё время',
    win: 'Победа',
    loss: 'Поражение',
    winLower: 'победа',
    lossLower: 'поражение',
    streakLabel: (n, text) => `Последние ${n}: ${text} (сначала самый новый)`,
    streakTitle: 'Последние матчи, слева — самый новый',
    levelMaxAria: level => `Уровень ${level}, максимальный`,
    levelAria: (level, toNext) => `Уровень ${level}, до следующего ${toNext} ELO`,
    level: 'Уровень',
    max: 'Максимальный',
    toNext: (next, toNext) => `до ${next}-го: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${plural(n, ['победа', 'победы', 'побед'])}`,
    winsHint: 'Примерно: за победу дают около 25 ELO, точная формула FACEIT не публикуется',
    buffer: n => `запас: ${n} ELO`,
    nearDerank: ' — близко к понижению',
    chartEmpty: 'История появится, когда трекер запишет несколько изменений ELO',
    chartAria: (from, to) => `График ELO: от ${from} до ${to}`,
    chartDiff: n => `ELO за ${n} записей`,
  },
  en: {
    higher: 'Higher than all time',
    lower: 'Lower than all time',
    better: 'Better than all time',
    worse: 'Worse than all time',
    win: 'Win',
    loss: 'Loss',
    winLower: 'win',
    lossLower: 'loss',
    streakLabel: (n, text) => `Last ${n}: ${text} (newest first)`,
    streakTitle: 'Recent matches, newest on the left',
    levelMaxAria: level => `Level ${level}, max`,
    levelAria: (level, toNext) => `Level ${level}, ${toNext} ELO to next`,
    level: 'Level',
    max: 'Max level',
    toNext: (next, toNext) => `to level ${next}: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${enPlural(n, 'win', 'wins')}`,
    winsHint: "Rough estimate: a win gives about 25 ELO; FACEIT doesn't publish the exact formula",
    buffer: n => `buffer: ${n} ELO`,
    nearDerank: ' — close to derank',
    chartEmpty: 'History will appear once the tracker records a few ELO changes',
    chartAria: (from, to) => `ELO chart: from ${from} to ${to}`,
    chartDiff: n => `ELO over ${n} ${enPlural(n, 'record', 'records')}`,
  },
  uz: {
    higher: 'Butun vaqtdagidan yuqori',
    lower: 'Butun vaqtdagidan past',
    better: 'Butun vaqtdagidan yaxshi',
    worse: 'Butun vaqtdagidan yomon',
    win: "G'alaba",
    loss: "Mag'lubiyat",
    winLower: "g'alaba",
    lossLower: "mag'lubiyat",
    streakLabel: (n, text) => `So'nggi ${n}: ${text} (avval eng yangisi)`,
    streakTitle: "So'nggi o'yinlar, chapda — eng yangisi",
    levelMaxAria: level => `${level}-daraja, eng yuqori`,
    levelAria: (level, toNext) => `${level}-daraja, keyingisigacha ${toNext} ELO`,
    level: 'Daraja',
    max: 'Eng yuqori',
    toNext: (next, toNext) => `${next}-darajagacha: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} g'alaba`,
    winsHint: "Taxminan: g'alaba uchun 25 ELO atrofida beriladi, FACEIT aniq formulani e'lon qilmaydi",
    buffer: n => `zaxira: ${n} ELO`,
    nearDerank: ' — darajadan tushishga yaqin',
    chartEmpty: "Tarix treker bir nechta ELO o'zgarishini yozib olgach paydo bo'ladi",
    chartAria: (from, to) => `ELO grafigi: ${from} — ${to}`,
    chartDiff: n => `ELO, ${n} ta yozuv`,
  },
  uk: {
    higher: 'Вище, ніж за весь час',
    lower: 'Нижче, ніж за весь час',
    better: 'Краще, ніж за весь час',
    worse: 'Гірше, ніж за весь час',
    win: 'Перемога',
    loss: 'Поразка',
    winLower: 'перемога',
    lossLower: 'поразка',
    streakLabel: (n, text) => `Останні ${n}: ${text} (спочатку найновіший)`,
    streakTitle: 'Останні матчі, ліворуч — найновіший',
    levelMaxAria: level => `Рівень ${level}, максимальний`,
    levelAria: (level, toNext) => `Рівень ${level}, до наступного ${toNext} ELO`,
    level: 'Рівень',
    max: 'Максимальний',
    toNext: (next, toNext) => `до ${next}-го: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${pl('uk', n, { one: 'перемога', few: 'перемоги', many: 'перемог', other: 'перемоги' })}`,
    winsHint: 'Приблизно: за перемогу дають близько 25 ELO, точну формулу FACEIT не публікує',
    buffer: n => `запас: ${n} ELO`,
    nearDerank: ' — близько до пониження',
    chartEmpty: 'Історія з’явиться, коли трекер запише кілька змін ELO',
    chartAria: (from, to) => `Графік ELO: від ${from} до ${to}`,
    chartDiff: n => `ELO за ${n} ${pl('uk', n, { one: 'запис', few: 'записи', many: 'записів', other: 'запису' })}`,
  },
  pt: {
    higher: 'Maior que no geral',
    lower: 'Menor que no geral',
    better: 'Melhor que no geral',
    worse: 'Pior que no geral',
    win: 'Vitória',
    loss: 'Derrota',
    winLower: 'vitória',
    lossLower: 'derrota',
    streakLabel: (n, text) => `Últimas ${n}: ${text} (mais recente primeiro)`,
    streakTitle: 'Partidas recentes, a mais nova à esquerda',
    levelMaxAria: level => `Nível ${level}, máximo`,
    levelAria: (level, toNext) => `Nível ${level}, faltam ${toNext} ELO para o próximo`,
    level: 'Nível',
    max: 'Nível máximo',
    toNext: (next, toNext) => `para o nível ${next}: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${pl('pt', n, { one: 'vitória', other: 'vitórias' })}`,
    winsHint: 'Estimativa: uma vitória dá cerca de 25 ELO; a FACEIT não divulga a fórmula exata',
    buffer: n => `margem: ${n} ELO`,
    nearDerank: ' — perto de cair de nível',
    chartEmpty: 'O histórico aparece quando o tracker registrar algumas mudanças de ELO',
    chartAria: (from, to) => `Gráfico de ELO: de ${from} a ${to}`,
    chartDiff: n => `ELO em ${n} ${pl('pt', n, { one: 'registro', other: 'registros' })}`,
  },
  es: {
    higher: 'Más alto que en total',
    lower: 'Más bajo que en total',
    better: 'Mejor que en total',
    worse: 'Peor que en total',
    win: 'Victoria',
    loss: 'Derrota',
    winLower: 'victoria',
    lossLower: 'derrota',
    streakLabel: (n, text) => `Últimas ${n}: ${text} (la más reciente primero)`,
    streakTitle: 'Partidas recientes, la más nueva a la izquierda',
    levelMaxAria: level => `Nivel ${level}, máximo`,
    levelAria: (level, toNext) => `Nivel ${level}, faltan ${toNext} ELO para el siguiente`,
    level: 'Nivel',
    max: 'Nivel máximo',
    toNext: (next, toNext) => `al nivel ${next}: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${pl('es', n, { one: 'victoria', other: 'victorias' })}`,
    winsHint: 'Aproximado: una victoria da unos 25 ELO; FACEIT no publica la fórmula exacta',
    buffer: n => `margen: ${n} ELO`,
    nearDerank: ' — cerca de bajar de nivel',
    chartEmpty: 'El historial aparecerá cuando el tracker registre algunos cambios de ELO',
    chartAria: (from, to) => `Gráfico de ELO: de ${from} a ${to}`,
    chartDiff: n => `ELO en ${n} ${pl('es', n, { one: 'registro', other: 'registros' })}`,
  },
  de: {
    higher: 'Höher als insgesamt',
    lower: 'Niedriger als insgesamt',
    better: 'Besser als insgesamt',
    worse: 'Schlechter als insgesamt',
    win: 'Sieg',
    loss: 'Niederlage',
    winLower: 'Sieg',
    lossLower: 'Niederlage',
    streakLabel: (n, text) => `Letzte ${n}: ${text} (neueste zuerst)`,
    streakTitle: 'Letzte Matches, das neueste links',
    levelMaxAria: level => `Level ${level}, Maximum`,
    levelAria: (level, toNext) => `Level ${level}, noch ${toNext} ELO bis zum nächsten`,
    level: 'Level',
    max: 'Max-Level',
    toNext: (next, toNext) => `bis Level ${next}: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${pl('de', n, { one: 'Sieg', other: 'Siege' })}`,
    winsHint: 'Grobe Schätzung: Ein Sieg bringt etwa 25 ELO; FACEIT veröffentlicht die genaue Formel nicht',
    buffer: n => `Puffer: ${n} ELO`,
    nearDerank: ' — kurz vor dem Derank',
    chartEmpty: 'Der Verlauf erscheint, sobald der Tracker ein paar ELO-Änderungen gespeichert hat',
    chartAria: (from, to) => `ELO-Verlauf: von ${from} bis ${to}`,
    chartDiff: n => `ELO über ${n} ${pl('de', n, { one: 'Eintrag', other: 'Einträge' })}`,
  },
  pl: {
    higher: 'Wyżej niż ogólnie',
    lower: 'Niżej niż ogólnie',
    better: 'Lepiej niż ogólnie',
    worse: 'Gorzej niż ogólnie',
    win: 'Wygrana',
    loss: 'Przegrana',
    winLower: 'wygrana',
    lossLower: 'przegrana',
    streakLabel: (n, text) => `Ostatnie ${n}: ${text} (od najnowszego)`,
    streakTitle: 'Ostatnie mecze, najnowszy po lewej',
    levelMaxAria: level => `Poziom ${level}, maksymalny`,
    levelAria: (level, toNext) => `Poziom ${level}, do następnego ${toNext} ELO`,
    level: 'Poziom',
    max: 'Maksymalny',
    toNext: (next, toNext) => `do ${next}. poziomu: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} ${pl('pl', n, { one: 'wygrana', few: 'wygrane', many: 'wygranych', other: 'wygranej' })}`,
    winsHint: 'Mniej więcej: za wygraną dostajesz około 25 ELO, FACEIT nie publikuje dokładnego wzoru',
    buffer: n => `zapas: ${n} ELO`,
    nearDerank: ' — blisko spadku poziomu',
    chartEmpty: 'Historia pojawi się, gdy tracker zapisze kilka zmian ELO',
    chartAria: (from, to) => `Wykres ELO: od ${from} do ${to}`,
    chartDiff: n => `ELO z ${n} ${pl('pl', n, { one: 'wpisu', other: 'wpisów' })}`,
  },
  tr: {
    higher: 'Tüm zamanlardan yüksek',
    lower: 'Tüm zamanlardan düşük',
    better: 'Tüm zamanlardan iyi',
    worse: 'Tüm zamanlardan kötü',
    win: 'Galibiyet',
    loss: 'Mağlubiyet',
    winLower: 'galibiyet',
    lossLower: 'mağlubiyet',
    streakLabel: (n, text) => `Son ${n}: ${text} (en yenisi önce)`,
    streakTitle: 'Son maçlar, en yenisi solda',
    levelMaxAria: level => `Seviye ${level}, en yüksek`,
    levelAria: (level, toNext) => `Seviye ${level}, sonrakine ${toNext} ELO`,
    level: 'Seviye',
    max: 'En yüksek seviye',
    toNext: (next, toNext) => `${next}. seviyeye: ${toNext} ELO`,
    winsToNext: n => `≈ ${n} galibiyet`,
    winsHint: 'Tahmini: bir galibiyet yaklaşık 25 ELO verir; FACEIT tam formülü yayınlamıyor',
    buffer: n => `pay: ${n} ELO`,
    nearDerank: ' — seviye düşmeye yakın',
    chartEmpty: 'Takipçi birkaç ELO değişikliği kaydedince geçmiş burada görünecek',
    chartAria: (from, to) => `ELO grafiği: ${from} – ${to}`,
    chartDiff: n => `${n} kayıtta ELO`,
  },
}

export function Card({ className = '', children }) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl ${className}`}>
      {children}
    </section>
  )
}

// trend: 'up' | 'down' | undefined — стрелка рядом с цифрой (сравнение с «всё время»).
// neutral: показать только «выше/ниже», без оценки «лучше/хуже» (например, для HS%).
// Значок «инкогнито» (шляпа и очки) — для всех, у кого нет аватарки.
function IncognitoIcon({ size }) {
  return (
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11h18" />
      <path d="M5 11l1.5-6.5a1 1 0 0 1 1.3-.7L12 5l4.2-1.2a1 1 0 0 1 1.3.7L19 11" />
      <circle cx="7.5" cy="16.5" r="2.5" />
      <circle cx="16.5" cy="16.5" r="2.5" />
      <path d="M10 16.5c1.3-.8 2.7-.8 4 0" />
    </svg>
  )
}

// Аватарка игрока. Нет картинки или она не загрузилась — значок-инкогнито.
// key={src} сбрасывает «сломанность», когда открыли другого игрока.
export function Avatar({ src, size = 64, ring = 'accent', glow = false }) {
  return <AvatarImage key={src || 'none'} src={src} size={size} ring={ring} glow={glow} />
}

function AvatarImage({ src, size, ring, glow }) {
  const [broken, setBroken] = useState(false)
  const border = ring === 'rival' ? 'border-rival' : 'border-accent'
  return (
    <div style={{ width: size, height: size }}
      className={`flex flex-none items-center justify-center overflow-hidden rounded-full border-2 bg-white/5 text-soft ${border} ${
        glow ? 'shadow-[0_0_32px_rgba(61,245,208,0.35)]' : ''}`}>
      {src && !broken
        ? <img src={src} alt="" width={size} height={size} onError={() => setBroken(true)}
            className="h-full w-full object-cover" referrerPolicy="no-referrer" />
        : <IncognitoIcon size={size} />}
    </div>
  )
}

export function StatCard({ label, value, trend, neutral = false }) {
  return (
    <Card className="flex min-w-0 flex-1 basis-32 flex-col gap-2 px-4 py-4 sm:basis-36 sm:px-6 sm:py-5">
      <span className="text-sm text-muted">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-display text-2xl font-bold tabular-nums sm:text-3xl">{value}</span>
        {trend && <TrendArrow up={trend === 'up'} neutral={neutral} />}
      </span>
    </Card>
  )
}

function TrendArrow({ up, neutral }) {
  const t = useT(T)
  const label = neutral
    ? (up ? t.higher : t.lower)
    : (up ? t.better : t.worse)
  const color = neutral ? 'text-soft' : up ? 'text-accent' : 'text-muted'
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label} className={color}>
      <title>{label}</title>
      {up ? <path d="M12 19V5M5 12l7-7 7 7" /> : <path d="M12 5v14M5 12l7 7 7-7" />}
    </svg>
  )
}

// Переключатель из нескольких кнопок (segmented control).
// options: [{ value, label }]
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label}
      className="inline-flex self-start rounded-xl border border-white/10 bg-white/[0.04] p-1">
      {options.map(o => {
        const active = o.value === value
        return (
          <button key={o.value} type="button" aria-pressed={active} onClick={() => onChange(o.value)}
            className={`h-11 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors sm:px-4 ${
              active ? 'bg-accent/15 text-accent' : 'text-muted hover:text-white'}`}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function ResultBadge({ win }) {
  const t = useT(T)
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
      win ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
      {win ? t.win : t.loss}
    </span>
  )
}

// Серия последних матчей: W W W L L (слева — самый новый).
// results — массив true/false, сначала самый новый матч.
export function FormStreak({ results }) {
  const t = useT(T)
  if (!results.length) return null
  const text = results.map(win => (win ? t.winLower : t.lossLower)).join(', ')
  return (
    <span role="img" aria-label={t.streakLabel(results.length, text)}
      title={t.streakTitle} className="inline-flex gap-1">
      {results.map((win, i) => (
        <span key={i} aria-hidden="true"
          className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${
            win ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
          {win ? 'W' : 'L'}
        </span>
      ))}
    </span>
  )
}

// aside — блок, который стоит в одной строке с кольцом (в профиле — ELO).
// На телефоне: кольцо слева, aside справа, подписи по центру под ними; от sm — всё в строку.
export function LevelRing({ level, elo, aside = null }) {
  const t = useT(T)
  const r = 34
  const length = 2 * Math.PI * r
  const isMax = level >= 10
  const from = LEVEL_MIN[level - 1] ?? 0
  const to = LEVEL_MIN[level] ?? from
  const progress = isMax ? 1 : Math.min(1, Math.max(0, (elo - from) / (to - from)))
  const toNext = isMax ? 0 : to - elo
  const winsToNext = Math.ceil(toNext / ELO_PER_WIN)
  // Запас: сколько ELO можно потерять, оставаясь на этом уровне. На 1-м уровне падать некуда.
  const buffer = level > 1 ? elo - from + 1 : null

  return (
    <div className={aside
      ? 'flex w-full min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:w-auto sm:flex-nowrap sm:justify-start'
      : 'flex items-center gap-4'}>
      <div className="relative order-1 h-[84px] w-[84px] flex-none">
        <svg width="84" height="84" viewBox="0 0 84 84" role="img"
          aria-label={isMax ? t.levelMaxAria(level) : t.levelAria(level, toNext)}>
          <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="6"
            strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - progress)}
            transform="rotate(-90 42 42)" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-display text-3xl font-extrabold">
          {level}
        </div>
      </div>
      <div className={aside
        ? 'order-3 flex w-full min-w-0 flex-col items-center gap-1 text-center sm:order-2 sm:w-auto sm:items-start sm:text-left'
        : 'flex min-w-0 flex-col gap-1'}>
        <span className="text-sm text-muted">{t.level}</span>
        <span className="text-sm text-soft">
          {isMax ? t.max : t.toNext(level + 1, toNext)}
          {!isMax && winsToNext > 0 && (
            <span className="text-muted" title={t.winsHint}> · {t.winsToNext(winsToNext)}</span>
          )}
        </span>
        {buffer !== null && buffer > 0 && (
          <span className={`text-sm ${buffer <= 25 ? 'text-loss' : 'text-muted'}`}>
            {t.buffer(buffer)}{buffer <= 25 ? t.nearDerank : ''}
          </span>
        )}
      </div>
      {aside && <div className="order-2 flex-none sm:order-3 sm:ml-5">{aside}</div>}
    </div>
  )
}

export function StyleBar({ label, value, percent }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-soft">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, percent)}%` }} />
      </div>
    </div>
  )
}

// empty — текст, когда точек меньше двух (линию рисовать не из чего).
export function EloChart({ points, empty }) {
  const t = useT(T)
  if (points.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 text-center text-sm text-muted">
        {empty ?? t.chartEmpty}
      </div>
    )
  }

  const w = 640, h = 200, pad = 10
  const values = points.map(p => p.elo)
  const min = Math.min(...values) - 20
  const max = Math.max(...values) + 20
  const xy = values.map((v, i) => [
    pad + (i * (w - 2 * pad)) / (values.length - 1),
    pad + (1 - (v - min) / (max - min)) * (h - 2 * pad),
  ])
  const line = xy.map(([x, y]) => `${x},${y}`).join(' ')
  const [lastX, lastY] = xy[xy.length - 1]
  const area = `M ${xy.map(([x, y]) => `${x} ${y}`).join(' L ')} L ${lastX} ${h} L ${pad} ${h} Z`
  const diff = values[values.length - 1] - values[0]

  return (
    <>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="220" preserveAspectRatio="none" role="img"
        aria-label={t.chartAria(values[0], values[values.length - 1])}>
        {[50, 100, 150].map(y => (
          <line key={y} x1="0" y1={y} x2={w} y2={y} stroke="rgba(255,255,255,0.06)" />
        ))}
        <path d={area} fill="var(--color-accent)" fillOpacity="0.1" />
        <polyline points={line} fill="none" stroke="var(--color-accent)" strokeWidth="2.5"
          strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <circle cx={lastX} cy={lastY} r="5" fill="var(--color-ink)" stroke="var(--color-accent)" strokeWidth="3" />
      </svg>
      <span className="text-sm text-muted">
        {diff >= 0 ? '+' : ''}{diff} {t.chartDiff(points.length)}
      </span>
    </>
  )
}
