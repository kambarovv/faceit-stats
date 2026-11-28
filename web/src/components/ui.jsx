export const ROLES = {
  rifler: 'Райфлер',
  sniper: 'Снайпер',
  entry: 'Энтри',
  support: 'Саппорт',
}

// Пороги уровней FACEIT для CS2: минимальный ELO каждого уровня
const LEVEL_MIN = [100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001]

export function Card({ className = '', children }) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl ${className}`}>
      {children}
    </section>
  )
}

export function StatCard({ label, value }) {
  return (
    <Card className="flex flex-1 basis-44 flex-col gap-2 px-6 py-5">
      <span className="text-sm text-muted">{label}</span>
      <span className="font-display text-3xl font-bold tabular-nums">{value}</span>
    </Card>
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

export function EloChart({ points }) {
  if (points.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-muted">
        История появится, когда трекер запишет несколько изменений ELO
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
