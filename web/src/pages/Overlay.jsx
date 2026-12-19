import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Avatar } from '../components/ui'
import { LEVEL_MIN } from '../levels'
import { mapName } from '../format'
import { useT } from '../lang'

// Виджет для стримеров: /overlay/<ник>. Стример добавляет адрес в OBS как «Источник: браузер» (480×150).
// Без шапки и подвала, фон прозрачный. Данные — раз в минуту (сервер держит ответ 30 секунд).
// «За стрим» — разница с ELO, который виджет увидел первым сегодня (хранится в localStorage этого браузера).

const T = {
  en: { today: 'Today', session: 'This stream', last: 'Last', notFound: 'Player not found', error: 'FACEIT is not responding', win: 'W', loss: 'L', level: 'Level' },
  ru: { today: 'Сегодня', session: 'За стрим', last: 'Последний', notFound: 'Игрок не найден', error: 'FACEIT не отвечает', win: 'W', loss: 'L', level: 'Уровень' },
  uz: { today: 'Bugun', session: 'Strim davomida', last: 'Oxirgi', notFound: "O'yinchi topilmadi", error: 'FACEIT javob bermayapti', win: 'W', loss: 'L', level: 'Daraja' },
  uk: { today: 'Сьогодні', session: 'За стрим', last: 'Останній', notFound: 'Гравця не знайдено', error: 'FACEIT не відповідає', win: 'W', loss: 'L', level: 'Рівень' },
  pt: { today: 'Hoje', session: 'Nesta live', last: 'Última', notFound: 'Jogador não encontrado', error: 'A FACEIT não está respondendo', win: 'V', loss: 'D', level: 'Nível' },
  es: { today: 'Hoy', session: 'En este stream', last: 'Última', notFound: 'Jugador no encontrado', error: 'FACEIT no responde', win: 'V', loss: 'D', level: 'Nivel' },
  de: { today: 'Heute', session: 'Dieser Stream', last: 'Letztes', notFound: 'Spieler nicht gefunden', error: 'FACEIT antwortet nicht', win: 'S', loss: 'N', level: 'Level' },
  pl: { today: 'Dziś', session: 'Na streamie', last: 'Ostatni', notFound: 'Nie znaleziono gracza', error: 'FACEIT nie odpowiada', win: 'W', loss: 'P', level: 'Poziom' },
  tr: { today: 'Bugün', session: 'Bu yayın', last: 'Son', notFound: 'Oyuncu bulunamadı', error: 'FACEIT yanıt vermiyor', win: 'G', loss: 'M', level: 'Seviye' },
}

const POLL_MS = 60_000

// ELO в начале «стрима» — первый ELO, который виджет увидел сегодня.
function sessionStart(nick, elo) {
  const day = new Date().toLocaleDateString('sv') // 2026-12-15 в поясе стримера
  const key = `overlay:${nick.toLowerCase()}:${day}`
  try {
    const saved = Number(localStorage.getItem(key))
    if (saved > 0) return saved
    localStorage.setItem(key, String(elo))
  } catch {
    // localStorage выключен — считаем от текущего ELO
  }
  return elo
}

export default function Overlay({ nick }) {
  const t = useT(T)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  // Фон страницы — прозрачный, чтобы в OBS виджет лежал поверх игры.
  useEffect(() => {
    const prev = document.body.style.background
    document.body.style.background = 'transparent'
    return () => { document.body.style.background = prev }
  }, [])

  useEffect(() => {
    let alive = true
    const tz = -new Date().getTimezoneOffset()
    async function load() {
      try {
        const d = await getJSON(`/api/player/${encodeURIComponent(nick)}/live?tz=${tz}`)
        if (alive) { setData(d); setError('') }
      } catch (e) {
        // Сбой — оставляем старые цифры на экране, а не пустоту посреди стрима.
        if (alive) setError(e.status === 404 ? 'notFound' : 'error')
      }
    }
    load()
    const id = setInterval(load, POLL_MS)
    return () => { alive = false; clearInterval(id) }
  }, [nick])

  if (!data) {
    return error ? <div className="p-4 font-display text-lg font-bold text-white">{t[error]}</div> : null
  }

  const delta = data.elo - sessionStart(data.nickname, data.elo)
  const from = LEVEL_MIN[data.level - 1] ?? 0
  const to = LEVEL_MIN[data.level] ?? from
  const progress = data.level >= 10 ? 1 : Math.min(1, Math.max(0, (data.elo - from) / (to - from)))

  return (
    <div className="inline-flex items-center gap-4 rounded-2xl border border-white/10 bg-[#0B0D12]/85 p-4 pr-6 text-white">
      <Avatar src={data.avatar} size={64} />
      <div className="min-w-0">
        <div className="max-w-56 truncate font-display text-lg font-extrabold leading-tight">{data.nickname}</div>
        <div className="mt-1 flex items-baseline gap-3">
          <span className="font-display text-4xl font-extrabold leading-none">{data.elo}</span>
          <span className="text-sm font-semibold text-soft">{t.level} {data.level}</span>
        </div>
        <div className="mt-2 h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-accent" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5 border-l border-white/10 pl-4 text-sm">
        <div>
          <span className="text-soft">{t.session} </span>
          <span className={`font-display font-extrabold ${delta > 0 ? 'text-accent' : delta < 0 ? 'text-loss' : 'text-white'}`}>
            {delta > 0 ? '+' : ''}{delta} ELO
          </span>
        </div>
        <div>
          <span className="text-soft">{t.today} </span>
          <span className="font-display font-extrabold text-accent">{data.wins} {t.win}</span>
          <span className="text-soft"> · </span>
          <span className="font-display font-extrabold text-loss">{data.losses} {t.loss}</span>
        </div>
        {data.last && (
          <div className="text-soft">
            {t.last}: <span className={`font-semibold ${data.last.win ? 'text-accent' : 'text-loss'}`}>
              {data.last.win ? t.win : t.loss}
            </span> {mapName(data.last.map)} {data.last.score} · {data.last.kills}–{data.last.deaths} <span className="opacity-70">K–D</span>
          </div>
        )}
      </div>
    </div>
  )
}
