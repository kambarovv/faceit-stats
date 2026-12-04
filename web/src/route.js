// Адреса страниц живут после # — так сайт понимает их без настройки сервера.
//   (пусто)            — профиль, поиск пустой
//   #player/<ник>      — профиль игрока (этой ссылкой можно поделиться)
//   #compare           — сравнение, поля пустые
//   #compare/<a>/<b>   — сравнение двух игроков, запускается сразу
//   #friends, #info, #settings
//   #verify/<код>, #reset/<код> — ссылки из писем

export const TABS = [
  ['profile', 'Профиль'],
  ['compare', 'Сравнение'],
  ['friends', 'Друзья'],
  ['info', 'Справка'],
]
const OTHER = ['settings', 'privacy']

function decode(part) {
  try {
    return decodeURIComponent(part)
  } catch {
    return '' // испорченная ссылка — ведём себя как будто ника нет
  }
}

export function parseRoute(hash = window.location.hash) {
  const [tab, ...rest] = hash.replace(/^#/, '').split('/')
  if (tab === 'verify' || tab === 'reset') return { tab, code: rest.join('/') }
  if (tab === 'player') return { tab: 'profile', nick: decode(rest[0] ?? '') }
  if (tab === 'compare') return { tab, a: decode(rest[0] ?? ''), b: decode(rest[1] ?? '') }
  if (TABS.some(([t]) => t === tab) || OTHER.includes(tab)) return { tab }
  return { tab: 'profile' }
}

export const playerHref = nick => `#player/${encodeURIComponent(nick)}`
export const compareHref = (a, b) => `#compare/${encodeURIComponent(a)}/${encodeURIComponent(b)}`

// Перейти по адресу из кода (например, после поиска). Сработает hashchange в App.
export function go(href) {
  window.location.hash = href
}
