import { MATCH_WORDS, plural } from './format'
import { enPlural, pick, pl } from './lang'

// Карту с малым числом матчей не называем лучшей/худшей: 1 матч и 100% побед — это случайность.
// За последние 10 матчей карт мало, поэтому порог ниже.
export const MIN_MATCHES = { all: 10, recent: 3 }

// Подпись «Последние 10 матчей» — по реальному числу матчей (у новичка их может быть меньше).
// lang — язык подписи: здесь не компонент, хук useT вызвать нельзя, поэтому язык передаёт вызывающий.
const RECENT = {
  ru: n => `Последние ${n} ${plural(n, MATCH_WORDS)}`,
  en: n => `Last ${n} ${enPlural(n, 'match', 'matches')}`,
  uz: n => `Oxirgi ${n} ta o'yin`,
  uk: n => `Останні ${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })}`,
  pt: n => pl('pt', n, { one: `Última ${n} partida`, other: `Últimas ${n} partidas` }),
  es: n => pl('es', n, { one: `Último ${n} partido`, other: `Últimos ${n} partidos` }),
  de: n => `Letzte ${n} ${pl('de', n, { one: 'Spiel', other: 'Spiele' })}`,
  pl: n => `Ostatnie ${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })}`,
  tr: n => `Son ${n} maç`,
}

export function recentLabel(recentMaps, lang) {
  const n = recentMaps.reduce((sum, m) => sum + m.matches, 0)
  return pick(RECENT, lang)(n)
}

// Совет по вето: что выбирать и что банить. Сравниваем винрейт карты со средним винрейтом игрока.
// Берём статистику за всё время (от MIN_MATCHES.all матчей) — за 10 матчей карт слишком мало.
// Чтобы не советовать карты, которые убрали из маппула, оставляем те, что были в последних матчах,
// если таких набирается хотя бы три. null — совета нет (мало данных или все карты одинаковы).
export function vetoAdvice(allMaps, recentMaps) {
  let pool = (allMaps ?? []).filter(m => m.matches >= MIN_MATCHES.all)
  const recent = new Set((recentMaps ?? []).map(m => m.map))
  const current = pool.filter(m => recent.has(m.map))
  if (current.length >= 3) pool = current
  if (pool.length < 3) return null

  const matches = pool.reduce((s, m) => s + m.matches, 0)
  const wins = pool.reduce((s, m) => s + (m.win_rate * m.matches) / 100, 0)
  const avg = (wins / matches) * 100
  const sorted = [...pool].sort((a, b) => b.win_rate - a.win_rate)
  // Разница меньше 3% — это шум, а не «сильная» или «слабая» карта.
  const pick = sorted.slice(0, 2).filter(m => m.win_rate >= avg + 3)
  const worst = sorted[sorted.length - 1]
  const ban = worst.win_rate <= avg - 3 ? worst : null
  if (!pick.length && !ban) return null
  return { pick, ban, avg }
}
