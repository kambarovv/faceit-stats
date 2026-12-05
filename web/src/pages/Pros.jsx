import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { useT } from '../lang'
import { Avatar, Card } from '../components/ui'
import { compareHref, playerHref } from '../route'
import { useAuth } from '../useAuth'

// Про-команды и FACEIT-аккаунты их игроков. Список команд — internal/handlers/pros.json,
// показываем только подтверждённые аккаунты (галочка FACEIT).
const T = {
  ru: {
    title: 'Про-игроки на FACEIT',
    subtitle: 'Топовые команды CS2 и FACEIT-аккаунты их игроков',
    loading: 'Загрузка…',
    empty: 'Не удалось загрузить список. Попробуй чуть позже.',
    verdict: (team, elo) => `Самый высокий средний ELO — у ${team}: ${elo}`,
    avg: 'средний ELO',
    level: n => `${n} ур.`,
    partial: (n, total) => `Найдено аккаунтов: ${n} из ${total} — средний ELO по ним`,
    compare: nick => `Сравнить себя с ${nick}`,
    note: 'Показываем только подтверждённые аккаунты FACEIT. Составы команд меняются — список обновляем вручную.',
  },
  en: {
    title: 'Pro players on FACEIT',
    subtitle: 'Top CS2 teams and their players’ FACEIT accounts',
    loading: 'Loading…',
    empty: 'Couldn’t load the list. Try again a bit later.',
    verdict: (team, elo) => `Highest average ELO: ${team}, ${elo}`,
    avg: 'average ELO',
    level: n => `lvl ${n}`,
    partial: (n, total) => `${n} of ${total} accounts found — average is over them`,
    compare: nick => `Compare yourself with ${nick}`,
    note: 'Only verified FACEIT accounts are shown. Rosters change — the list is updated by hand.',
  },
}

export default function Pros() {
  const t = useT(T)
  const { me } = useAuth()
  const myNick = me?.faceit_nickname || ''
  const [teams, setTeams] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getJSON('/api/pros').then(d => setTeams(d.teams ?? [])).catch(e => setError(e.message))
  }, [])

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}
      {!teams && !error && <Card className="px-6 py-10 text-center text-muted">{t.loading}</Card>}
      {teams?.length === 0 && <Card className="px-6 py-5 text-soft">{t.empty}</Card>}

      {teams?.length > 0 && (
        <>
          {/* Вывод сверху: команды уже отсортированы сервером по среднему ELO. */}
          <Card className="px-7 py-6">
            <p className="font-display text-lg font-bold">{t.verdict(teams[0].team, teams[0].avg_elo)}</p>
          </Card>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-4">
            {teams.map(team => (
              <Card key={team.team} className="flex flex-col gap-3 p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-xl font-extrabold">{team.team}</h2>
                  <span className="text-sm text-muted">
                    {t.avg} <span className="font-semibold tabular-nums text-white">{team.avg_elo}</span>
                  </span>
                </div>
                <ul className="flex flex-col">
                  {team.players.map(p => (
                    <li key={p.nickname} className="flex items-center gap-3 border-t border-white/5 py-1.5">
                      <Avatar src={p.avatar} size={32} />
                      <a href={playerHref(p.nickname)}
                        className="flex h-11 min-w-0 flex-1 items-center truncate font-semibold hover:text-accent">
                        {p.nickname}
                      </a>
                      {p.country && (
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-xs font-semibold uppercase text-soft">
                          {p.country}
                        </span>
                      )}
                      <span className="w-12 text-right text-xs text-muted">{t.level(p.level)}</span>
                      <span className="w-12 text-right font-display font-bold tabular-nums">{p.elo}</span>
                      {myNick && (
                        <a href={compareHref(myNick, p.nickname)} aria-label={t.compare(p.nickname)} title={t.compare(p.nickname)}
                          className="inline-flex h-11 w-9 flex-none items-center justify-center text-muted hover:text-accent">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                          </svg>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
                {team.players.length < team.roster && (
                  <p className="text-xs text-muted">{t.partial(team.players.length, team.roster)}</p>
                )}
              </Card>
            ))}
          </div>

          <p className="text-sm text-muted">{t.note}</p>
        </>
      )}
    </div>
  )
}
