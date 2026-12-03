import { useState } from 'react'

// Пороги уровней FACEIT для CS2: минимальный ELO каждого уровня
const LEVEL_MIN = [100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001]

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
    <Card className="flex flex-1 basis-36 flex-col gap-2 px-5 py-5 sm:px-6">
      <span className="text-sm text-muted">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-display text-3xl font-bold tabular-nums">{value}</span>
        {trend && <TrendArrow up={trend === 'up'} neutral={neutral} />}
      </span>
    </Card>
  )
}

function TrendArrow({ up, neutral }) {
  const label = neutral
    ? (up ? 'Выше, чем за всё время' : 'Ниже, чем за всё время')
    : (up ? 'Лучше, чем за всё время' : 'Хуже, чем за всё время')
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
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
      win ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
      {win ? 'Победа' : 'Поражение'}
    </span>
  )
}

// Серия последних матчей: W W W L L (слева — самый новый).
// results — массив true/false, сначала самый новый матч.
export function FormStreak({ results }) {
  if (!results.length) return null
  const text = results.map(win => (win ? 'победа' : 'поражение')).join(', ')
  return (
    <span role="img" aria-label={`Последние ${results.length}: ${text} (сначала самый новый)`}
      title="Последние матчи, слева — самый новый" className="inline-flex gap-1">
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

export function LevelRing({ level, elo }) {
  const r = 34
  const length = 2 * Math.PI * r
  const isMax = level >= 10
  const from = LEVEL_MIN[level - 1] ?? 0
  const to = LEVEL_MIN[level] ?? from
  const progress = isMax ? 1 : Math.min(1, Math.max(0, (elo - from) / (to - from)))
  const toNext = isMax ? 0 : to - elo
  // Запас: сколько ELO можно потерять, оставаясь на этом уровне. На 1-м уровне падать некуда.
  const buffer = level > 1 ? elo - from + 1 : null

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-[84px] w-[84px]">
        <svg width="84" height="84" viewBox="0 0 84 84" role="img"
          aria-label={isMax ? `Уровень ${level}, максимальный` : `Уровень ${level}, до следующего ${toNext} ELO`}>
          <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="6"
            strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - progress)}
            transform="rotate(-90 42 42)" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-display text-3xl font-extrabold">
          {level}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted">Уровень</span>
        <span className="text-sm text-soft">
          {isMax ? 'Максимальный' : `до ${level + 1}-го: ${toNext} ELO`}
        </span>
        {buffer !== null && buffer > 0 && (
          <span className={`text-sm ${buffer <= 25 ? 'text-loss' : 'text-muted'}`}>
            запас: {buffer} ELO{buffer <= 25 ? ' — близко к понижению' : ''}
          </span>
        )}
      </div>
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
export function EloChart({ points, empty = 'История появится, когда трекер запишет несколько изменений ELO' }) {
  if (points.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 text-center text-sm text-muted">
        {empty}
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
        aria-label={`График ELO: от ${values[0]} до ${values[values.length - 1]}`}>
        {[50, 100, 150].map(y => (
          <line key={y} x1="0" y1={y} x2={w} y2={y} stroke="rgba(255,255,255,0.06)" />
        ))}
        <path d={area} fill="var(--color-accent)" fillOpacity="0.1" />
        <polyline points={line} fill="none" stroke="var(--color-accent)" strokeWidth="2.5"
          strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <circle cx={lastX} cy={lastY} r="5" fill="var(--color-ink)" stroke="var(--color-accent)" strokeWidth="3" />
      </svg>
      <span className="text-sm text-muted">
        {diff >= 0 ? '+' : ''}{diff} ELO за {points.length} записей
      </span>
    </>
  )
}
