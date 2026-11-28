import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Card, EloChart, LevelRing, ROLES, StatCard, StyleBar } from '../components/ui'

export default function Profile() {
  const [query, setQuery] = useState('aeng1')
  const [player, setPlayer] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function load(nick) {
    if (!nick.trim()) return
    setLoading(true)
    setError('')
    try {
      const name = encodeURIComponent(nick.trim())
      const p = await getJSON(`/api/player/${name}`)
      const h = await getJSON(`/api/player/${name}/history`)
      setPlayer(p)
      setHistory(h.history)
    } catch (e) {
      setError(e.message)
      setPlayer(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load('aeng1')
  }, [])

  function onSubmit(e) {
    e.preventDefault()
    load(query)
  }

  const s = player?.stats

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
                  <span className="text-sm text-muted">{s.matches} матчей на FACEIT</span>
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

          <div className="flex flex-wrap gap-4">
            <StatCard label="Винрейт" value={`${s.win_rate}%`} />
            <StatCard label="K/D" value={s.kd.toFixed(2)} />
            <StatCard label="ADR" value={s.adr.toFixed(1)} />
            <StatCard label="Хедшоты" value={`${s.headshots}%`} />
            <StatCard label="Матчей" value={s.matches} />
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
        </>
      )}
    </div>
  )
}
