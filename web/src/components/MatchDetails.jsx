import { enPlural, useT } from '../lang'
import { mapName } from '../format'

const T = {
  ru: {
    loading: 'Загружаю матч…',
    loadError: err => `Не удалось загрузить матч: ${err}`,
    noTable: 'FACEIT не отдал таблицу этого матча.',
    rounds: n => `${n} раундов`,
    win: 'Победа',
    loss: 'Поражение',
    player: 'Игрок',
    kills: 'Убийства',
    deaths: 'Смерти',
    assists: 'Помощь в убийстве',
  },
  en: {
    loading: 'Loading match…',
    loadError: err => `Couldn't load the match: ${err}`,
    noTable: "FACEIT didn't return the scoreboard for this match.",
    rounds: n => `${n} ${enPlural(n, 'round', 'rounds')}`,
    win: 'Win',
    loss: 'Loss',
    player: 'Player',
    kills: 'Kills',
    deaths: 'Deaths',
    assists: 'Assists',
  },
}

// Таблицы обеих команд одного матча. playerId — чью строку подсветить.
export default function MatchDetails({ data, playerId }) {
  const t = useT(T)
  if (data === 'loading') return <p className="px-2 py-4 text-sm text-muted">{t.loading}</p>
  if (data?.error) return <p className="px-2 py-4 text-sm text-loss">{t.loadError(data.error)}</p>
  if (!data?.teams?.length) return <p className="px-2 py-4 text-sm text-muted">{t.noTable}</p>

  // Команда игрока — первой.
  const teams = [...data.teams].sort((a, b) =>
    Number(b.players.some(p => p.id === playerId)) - Number(a.players.some(p => p.id === playerId)))

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-white/[0.03] p-4">
      <p className="text-sm text-muted">{mapName(data.map)} · {t.rounds(data.rounds)}</p>
      {teams.map(team => (
        <div key={team.name} className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="font-semibold">{team.name.replace(/^team_/, '')}</span>
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${team.win ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
              {team.win ? t.win : t.loss} · {team.score}
            </span>
          </div>
          <table className="w-full min-w-140 border-collapse text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th scope="col" className="px-2 py-2 font-medium">{t.player}</th>
                <th scope="col" className="px-2 py-2 font-medium"><abbr title={t.kills} className="no-underline">K</abbr></th>
                <th scope="col" className="px-2 py-2 font-medium"><abbr title={t.deaths} className="no-underline">D</abbr></th>
                <th scope="col" className="px-2 py-2 font-medium"><abbr title={t.assists} className="no-underline">A</abbr></th>
                <th scope="col" className="px-2 py-2 font-medium">K/D</th>
                <th scope="col" className="px-2 py-2 font-medium">ADR</th>
                <th scope="col" className="px-2 py-2 font-medium">HS%</th>
                <th scope="col" className="px-2 py-2 font-medium">MVP</th>
              </tr>
            </thead>
            <tbody>
              {team.players.map(p => {
                const me = p.id === playerId
                return (
                  <tr key={p.id} className={`border-t border-white/5 ${me ? 'bg-accent/10' : ''}`}>
                    <td className={`px-2 py-2.5 ${me ? 'font-bold text-accent' : 'font-medium'}`}>{p.nickname}</td>
                    <td className="px-2 py-2.5 tabular-nums">{p.kills}</td>
                    <td className="px-2 py-2.5 tabular-nums">{p.deaths}</td>
                    <td className="px-2 py-2.5 tabular-nums">{p.assists}</td>
                    <td className="px-2 py-2.5 tabular-nums">{p.kd.toFixed(2)}</td>
                    <td className="px-2 py-2.5 tabular-nums">{p.adr.toFixed(1)}</td>
                    <td className="px-2 py-2.5 tabular-nums">{Math.round(p.headshots)}%</td>
                    <td className="px-2 py-2.5 tabular-nums">{p.mvps}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}
