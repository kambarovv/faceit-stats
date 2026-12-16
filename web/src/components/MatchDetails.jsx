import { enPlural, pl, useT } from '../lang'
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
  uz: {
    loading: "O'yin yuklanmoqda…",
    loadError: err => `O'yinni yuklab bo'lmadi: ${err}`,
    noTable: "FACEIT bu o'yin jadvalini bermadi.",
    rounds: n => `${n} ta raund`,
    win: "G'alaba",
    loss: "Mag'lubiyat",
    player: "O'yinchi",
    kills: "O'ldirishlar",
    deaths: "O'limlar",
    assists: 'Assistlar',
  },
  uk: {
    loading: 'Завантажую матч…',
    loadError: err => `Не вдалося завантажити матч: ${err}`,
    noTable: 'FACEIT не віддав таблицю цього матчу.',
    rounds: n => `${n} ${pl('uk', n, { one: 'раунд', few: 'раунди', many: 'раундів', other: 'раунду' })}`,
    win: 'Перемога',
    loss: 'Поразка',
    player: 'Гравець',
    kills: 'Вбивства',
    deaths: 'Смерті',
    assists: 'Асисти',
  },
  pt: {
    loading: 'Carregando partida…',
    loadError: err => `Não deu pra carregar a partida: ${err}`,
    noTable: 'O FACEIT não mandou o placar desta partida.',
    rounds: n => `${n} ${pl('pt', n, { one: 'round', other: 'rounds' })}`,
    win: 'Vitória',
    loss: 'Derrota',
    player: 'Jogador',
    kills: 'Abates',
    deaths: 'Mortes',
    assists: 'Assistências',
  },
  es: {
    loading: 'Cargando partida…',
    loadError: err => `No se pudo cargar la partida: ${err}`,
    noTable: 'FACEIT no devolvió el marcador de esta partida.',
    rounds: n => `${n} ${pl('es', n, { one: 'ronda', other: 'rondas' })}`,
    win: 'Victoria',
    loss: 'Derrota',
    player: 'Jugador',
    kills: 'Bajas',
    deaths: 'Muertes',
    assists: 'Asistencias',
  },
  de: {
    loading: 'Lade Spiel…',
    loadError: err => `Spiel konnte nicht geladen werden: ${err}`,
    noTable: 'FACEIT hat das Scoreboard für dieses Spiel nicht geliefert.',
    rounds: n => `${n} ${pl('de', n, { one: 'Runde', other: 'Runden' })}`,
    win: 'Sieg',
    loss: 'Niederlage',
    player: 'Spieler',
    kills: 'Kills',
    deaths: 'Tode',
    assists: 'Assists',
  },
  pl: {
    loading: 'Ładuję mecz…',
    loadError: err => `Nie udało się załadować meczu: ${err}`,
    noTable: 'FACEIT nie zwrócił tabeli tego meczu.',
    rounds: n => `${n} ${pl('pl', n, { one: 'runda', few: 'rundy', many: 'rund', other: 'rundy' })}`,
    win: 'Wygrana',
    loss: 'Przegrana',
    player: 'Gracz',
    kills: 'Zabójstwa',
    deaths: 'Śmierci',
    assists: 'Asysty',
  },
  tr: {
    loading: 'Maç yükleniyor…',
    loadError: err => `Maç yüklenemedi: ${err}`,
    noTable: 'FACEIT bu maçın skor tablosunu vermedi.',
    rounds: n => `${n} raunt`,
    win: 'Galibiyet',
    loss: 'Mağlubiyet',
    player: 'Oyuncu',
    kills: 'Öldürme',
    deaths: 'Ölüm',
    assists: 'Asist',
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
    <div className="flex flex-col gap-5 rounded-2xl bg-white/[0.03] p-2.5 sm:p-4">
      <p className="text-sm text-muted">{mapName(data.map)} · {t.rounds(data.rounds)}</p>
      {teams.map(team => (
        <div key={team.name} className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="font-semibold">{team.name.replace(/^team_/, '')}</span>
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${team.win ? 'bg-accent/15 text-accent' : 'bg-loss/15 text-loss'}`}>
              {team.win ? t.win : t.loss} · {team.score}
            </span>
          </div>
          <table className="w-full border-collapse text-sm sm:min-w-140">
            <thead>
              <tr className="text-left text-muted">
                <th scope="col" className="px-1.5 py-2 font-medium sm:px-2">{t.player}</th>
                <th scope="col" className="px-1.5 py-2 font-medium sm:px-2"><abbr title={t.kills} className="no-underline">K</abbr></th>
                <th scope="col" className="px-1.5 py-2 font-medium sm:px-2"><abbr title={t.deaths} className="no-underline">D</abbr></th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell"><abbr title={t.assists} className="no-underline">A</abbr></th>
                <th scope="col" className="px-1.5 py-2 font-medium sm:px-2">K/D</th>
                <th scope="col" className="px-1.5 py-2 font-medium sm:px-2">ADR</th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell">HS%</th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell">MVP</th>
              </tr>
            </thead>
            <tbody>
              {team.players.map(p => {
                const me = p.id === playerId
                return (
                  <tr key={p.id} className={`border-t border-white/5 ${me ? 'bg-accent/10' : ''}`}>
                    <td className={`max-w-[7rem] truncate px-1.5 py-2.5 sm:max-w-none sm:px-2 ${me ? 'font-bold text-accent' : 'font-medium'}`} title={p.nickname}>{p.nickname}</td>
                    <td className="px-1.5 py-2.5 tabular-nums sm:px-2">{p.kills}</td>
                    <td className="px-1.5 py-2.5 tabular-nums sm:px-2">{p.deaths}</td>
                    <td className="hidden px-2 py-2.5 tabular-nums sm:table-cell">{p.assists}</td>
                    <td className="px-1.5 py-2.5 tabular-nums sm:px-2">{p.kd.toFixed(2)}</td>
                    <td className="px-1.5 py-2.5 tabular-nums sm:px-2">{p.adr.toFixed(1)}</td>
                    <td className="hidden px-2 py-2.5 tabular-nums sm:table-cell">{Math.round(p.headshots)}%</td>
                    <td className="hidden px-2 py-2.5 tabular-nums sm:table-cell">{p.mvps}</td>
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
