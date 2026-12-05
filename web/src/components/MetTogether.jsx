import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { MATCH_WORDS, MATCH_WORDS_IN, plural } from '../format'
import { enPlural, useT } from '../lang'
import { Card } from './ui'

const T = {
  ru: {
    title: 'Встречались ли?',
    never: (n, a) => `Не встречались в последних ${n} ${plural(n, MATCH_WORDS_IN)} ${a}`,
    together: (n, pct) => `Играли вместе ${n} ${plural(n, MATCH_WORDS)} — ${pct}% побед`,
    // «выиграл/выиграла» не пишем: пол игрока мы не знаем. «Победы: aeng1 — 6, 911 — 2».
    against: n => `Против друг друга — ${n} ${plural(n, MATCH_WORDS)}, победы:`,
    won: n => `— ${n}`,
    togetherTile: 'В одной команде',
    togetherSub: (wins, n) => `${wins} ${plural(wins, ['победа', 'победы', 'побед'])} из ${n}`,
    againstTile: 'Друг против друга',
    footer: (n, a) => `Ищем в последних ${n} ${plural(n, MATCH_WORDS_IN)} ${a}`,
    loading: 'Ищем общие матчи…',
    error: 'Не удалось проверить общие матчи.',
  },
  en: {
    title: 'Have they met?',
    never: (n, a) => `Haven’t met in ${a}’s last ${n} ${enPlural(n, 'match', 'matches')}`,
    together: (n, pct) => `Played together in ${n} ${enPlural(n, 'match', 'matches')} — ${pct}% wins`,
    against: n => `Head to head — ${n} ${enPlural(n, 'match', 'matches')}:`,
    won: n => `won ${n}`,
    togetherTile: 'Same team',
    togetherSub: (wins, n) => `${wins} ${enPlural(wins, 'win', 'wins')} of ${n}`,
    againstTile: 'Head to head',
    footer: (n, a) => `Searched ${a}’s last ${n} ${enPlural(n, 'match', 'matches')}`,
    loading: 'Looking for shared matches…',
    error: "Couldn't check shared matches.",
  },
}

// Маленькая плитка с одним фактом: подпись сверху, крупное значение, пояснение снизу.
function Tile({ label, children }) {
  return (
    <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1 rounded-2xl bg-white/[0.03] px-5 py-4">
      <span className="text-sm text-muted">{label}</span>
      {children}
    </div>
  )
}

// Встречались ли два игрока: вместе в одной команде или друг против друга.
// a и b — ники из сравнения. Ищем в последних матчах игрока a (считает бэкенд).
export default function MetTogether({ a, b }) {
  const t = useT(T)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let ignore = false // станет true, если компонент убрали со страницы до ответа
    getJSON(`/api/met?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`)
      .then(d => { if (!ignore) setData(d) })
      .catch(() => { if (!ignore) setError(true) })
    return () => { ignore = true }
  }, [a, b])

  // Ошибка или загрузка — одна тихая строка, сравнение от этого не ломается.
  if (error || !data) {
    return (
      <Card className="px-7 py-5">
        <p className="text-sm text-muted">{error ? t.error : t.loading}</p>
      </Card>
    )
  }

  const { checked, together, wins_together: winsTogether, against, wins_a: winsA } = data
  const winsB = against - winsA
  const pct = together > 0 ? Math.round((winsTogether / together) * 100) : 0
  const met = together > 0 || against > 0

  // Ник игрока своим цветом: a — бирюзовый, b — сиреневый, как на странице сравнения.
  const nickA = <span className="font-semibold text-accent">{a}</span>
  const nickB = <span className="font-semibold text-rival">{b}</span>

  return (
    <Card className="flex flex-col gap-5 p-7">
      <h2 className="font-display text-xl font-bold">{t.title}</h2>

      {/* Сначала вывод одной-двумя фразами */}
      <div className="flex flex-col gap-1 text-soft">
        {!met && <p>{t.never(checked, a)}</p>}
        {together > 0 && <p>{t.together(together, pct)}</p>}
        {against > 0 && (
          <p>
            {t.against(against)}{' '}
            <span className="break-words">{nickA} {t.won(winsA)}</span>,{' '}
            <span className="break-words">{nickB} — {winsB}</span>
          </p>
        )}
      </div>

      {/* Подробности — плитки только для того, что было */}
      {met && (
        <div className="flex flex-wrap gap-3">
          {together > 0 && (
            <Tile label={t.togetherTile}>
              <span className="font-display text-2xl font-bold tabular-nums">{pct}%</span>
              <span className="text-sm text-muted">{t.togetherSub(winsTogether, together)}</span>
            </Tile>
          )}
          {against > 0 && (
            <Tile label={t.againstTile}>
              <span className="font-display text-2xl font-bold tabular-nums">
                <span className="text-accent">{winsA}</span>
                <span className="text-muted"> : </span>
                <span className="text-rival">{winsB}</span>
              </span>
              <span className="flex min-w-0 justify-between gap-2 text-sm">
                <span className="truncate text-accent">{a}</span>
                <span className="truncate text-rival">{b}</span>
              </span>
            </Tile>
          )}
        </div>
      )}

      <p className="text-xs text-muted">{t.footer(checked, a)}</p>
    </Card>
  )
}
