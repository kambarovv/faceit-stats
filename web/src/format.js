// plural(5, ['матч', 'матча', 'матчей']) → 'матчей'
// Русские правила: 1 матч, 2–4 матча, 5–20 матчей, 21 матч, 22 матча, 111 матчей.
export function plural(n, [one, few, many]) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

export const MATCH_WORDS = ['матч', 'матча', 'матчей']

// de_ancient → Ancient
export function mapName(map) {
  const name = map.replace(/^de_/, '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

// Падежи: «в последних 100 матчах» (предложный), «по последним 100 матчам» (дательный).
export const MATCH_WORDS_IN = ['матче', 'матчах', 'матчах']
export const MATCH_WORDS_BY = ['матчу', 'матчам', 'матчам']
