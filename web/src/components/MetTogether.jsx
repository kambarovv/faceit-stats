import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { MATCH_WORDS, MATCH_WORDS_IN, plural } from '../format'
import { enPlural, pl, useT } from '../lang'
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
  uz: {
    title: 'Uchrashishganmi?',
    never: (n, a) => `${a}ning oxirgi ${n} ta o'yinida uchrashishmagan`,
    together: (n, pct) => `Birga ${n} ta o'yin o'ynashgan — ${pct}% g'alaba`,
    against: n => `Bir-biriga qarshi — ${n} ta o'yin, g'alabalar:`,
    won: n => `— ${n}`,
    togetherTile: 'Bir jamoada',
    togetherSub: (wins, n) => `${n} tadan ${wins} ta g'alaba`,
    againstTile: 'Bir-biriga qarshi',
    footer: (n, a) => `${a}ning oxirgi ${n} ta o'yinidan qidirdik`,
    loading: "Umumiy o'yinlarni qidiryapmiz…",
    error: "Umumiy o'yinlarni tekshirib bo'lmadi.",
  },
  uk: {
    title: 'Чи перетиналися?',
    never: (n, a) => `Не перетиналися в останніх ${n} ${pl('uk', n, { one: 'матчі', few: 'матчах', many: 'матчах', other: 'матчу' })} ${a}`,
    together: (n, pct) => `Грали разом: ${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })} — ${pct}% перемог`,
    against: n => `Один проти одного — ${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })}, перемоги:`,
    won: n => `— ${n}`,
    togetherTile: 'В одній команді',
    togetherSub: (wins, n) => `${wins} ${pl('uk', wins, { one: 'перемога', few: 'перемоги', many: 'перемог', other: 'перемоги' })} з ${n}`,
    againstTile: 'Один проти одного',
    footer: (n, a) => `Шукаємо в останніх ${n} ${pl('uk', n, { one: 'матчі', few: 'матчах', many: 'матчах', other: 'матчу' })} ${a}`,
    loading: 'Шукаємо спільні матчі…',
    error: 'Не вдалося перевірити спільні матчі.',
  },
  pt: {
    title: 'Já se cruzaram?',
    never: (n, a) => pl('pt', n, { one: `Não se cruzaram na última partida de ${a}`, other: `Não se cruzaram nas últimas ${n} partidas de ${a}` }),
    together: (n, pct) => `Jogaram juntos em ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })} — ${pct}% de vitórias`,
    against: n => `Um contra o outro — ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}, vitórias:`,
    won: n => `— ${n}`,
    togetherTile: 'Mesmo time',
    togetherSub: (wins, n) => `${wins} ${pl('pt', wins, { one: 'vitória', other: 'vitórias' })} de ${n}`,
    againstTile: 'Um contra o outro',
    footer: (n, a) => pl('pt', n, { one: `Buscamos na última partida de ${a}`, other: `Buscamos nas últimas ${n} partidas de ${a}` }),
    loading: 'Procurando partidas em comum…',
    error: 'Não deu pra verificar as partidas em comum.',
  },
  es: {
    title: '¿Se han cruzado?',
    never: (n, a) => pl('es', n, { one: `No se han cruzado en la última partida de ${a}`, other: `No se han cruzado en las últimas ${n} partidas de ${a}` }),
    together: (n, pct) => `Jugaron juntos ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })} — ${pct}% de victorias`,
    against: n => `Cara a cara — ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}, victorias:`,
    won: n => `— ${n}`,
    togetherTile: 'Mismo equipo',
    togetherSub: (wins, n) => `${wins} ${pl('es', wins, { one: 'victoria', other: 'victorias' })} de ${n}`,
    againstTile: 'Cara a cara',
    footer: (n, a) => pl('es', n, { one: `Buscamos en la última partida de ${a}`, other: `Buscamos en las últimas ${n} partidas de ${a}` }),
    loading: 'Buscando partidas en común…',
    error: 'No se pudieron comprobar las partidas en común.',
  },
  de: {
    title: 'Schon begegnet?',
    never: (n, a) => pl('de', n, { one: `Im letzten Spiel von ${a} nicht begegnet`, other: `In den letzten ${n} Spielen von ${a} nicht begegnet` }),
    together: (n, pct) => `Zusammen gespielt: ${n} ${pl('de', n, { one: 'Spiel', other: 'Spiele' })} — ${pct}% Siege`,
    against: n => `Gegeneinander — ${n} ${pl('de', n, { one: 'Spiel', other: 'Spiele' })}, Siege:`,
    won: n => `— ${n}`,
    togetherTile: 'Im selben Team',
    togetherSub: (wins, n) => `${wins} ${pl('de', wins, { one: 'Sieg', other: 'Siege' })} von ${n}`,
    againstTile: 'Gegeneinander',
    footer: (n, a) => pl('de', n, { one: `Durchsucht: das letzte Spiel von ${a}`, other: `Durchsucht: die letzten ${n} Spiele von ${a}` }),
    loading: 'Suche gemeinsame Spiele…',
    error: 'Gemeinsame Spiele konnten nicht geprüft werden.',
  },
  pl: {
    title: 'Czy się spotkali?',
    never: (n, a) => `Nie spotkali się w ostatnich ${n} ${pl('pl', n, { one: 'meczu', few: 'meczach', many: 'meczach', other: 'meczu' })} gracza ${a}`,
    together: (n, pct) => `Grali razem: ${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })} — ${pct}% wygranych`,
    against: n => `Przeciwko sobie — ${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })}, wygrane:`,
    won: n => `— ${n}`,
    togetherTile: 'W jednej drużynie',
    togetherSub: (wins, n) => `${wins} ${pl('pl', wins, { one: 'wygrana', few: 'wygrane', many: 'wygranych', other: 'wygranej' })} z ${n}`,
    againstTile: 'Przeciwko sobie',
    footer: (n, a) => `Szukamy w ostatnich ${n} ${pl('pl', n, { one: 'meczu', few: 'meczach', many: 'meczach', other: 'meczu' })} gracza ${a}`,
    loading: 'Szukamy wspólnych meczów…',
    error: 'Nie udało się sprawdzić wspólnych meczów.',
  },
  tr: {
    title: 'Hiç karşılaştılar mı?',
    never: (n, a) => `${a} için son ${n} maçta karşılaşmadılar`,
    together: (n, pct) => `${n} maçta birlikte oynadılar — %${pct} galibiyet`,
    against: n => `Karşı karşıya — ${n} maç, galibiyetler:`,
    won: n => `— ${n}`,
    togetherTile: 'Aynı takımda',
    togetherSub: (wins, n) => `${n} maçta ${wins} galibiyet`,
    againstTile: 'Karşı karşıya',
    footer: (n, a) => `${a} için son ${n} maça bakıldı`,
    loading: 'Ortak maçlar aranıyor…',
    error: 'Ortak maçlar kontrol edilemedi.',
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
      <Card className="px-5 sm:px-7 py-5">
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
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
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
