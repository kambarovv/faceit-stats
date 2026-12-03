import { MATCH_WORDS, plural } from './format'

// Карту с малым числом матчей не называем лучшей/худшей: 1 матч и 100% побед — это случайность.
// За последние 10 матчей карт мало, поэтому порог ниже.
export const MIN_MATCHES = { all: 10, recent: 3 }

// Подпись «Последние 10 матчей» — по реальному числу матчей (у новичка их может быть меньше).
export function recentLabel(recentMaps) {
  const n = recentMaps.reduce((sum, m) => sum + m.matches, 0)
  return `Последние ${n} ${plural(n, MATCH_WORDS)}`
}
