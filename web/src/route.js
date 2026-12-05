// Адреса страниц — настоящие пути, чтобы у каждого профиля была своя страница в поиске.
// Английская версия — те же пути с /en впереди.
//   /                        — профиль, поиск пустой
//   /player/<ник>            — профиль игрока
//   /compare                 — сравнение, поля пустые
//   /compare/<a>-vs-<b>      — сравнение двух игроков, запускается сразу
//   /friends, /info, /settings, /privacy
//   /guides, /guides/<slug>  — статьи (только на русском, /en/guides сервер перенаправляет)
// Ссылки из писем остаются на главной после #: /#verify/<код>, /#reset/<код>, /#unsubscribe/<код>.
// Сервер (internal/web) отдаёт на эти адреса index.html с заголовками для поисковиков.

// Вкладки меню. Подписи на двух языках — в App.jsx.
export const TABS = ['profile', 'compare', 'friends', 'info']
const PAGES = ['compare', 'friends', 'info', 'settings', 'privacy', 'guides']
const EMAIL_LINKS = ['verify', 'reset', 'unsubscribe']

function decode(part) {
  try {
    return decodeURIComponent(part)
  } catch {
    return '' // испорченная ссылка — ведём себя как будто ника нет
  }
}

// Язык — по адресу: /en/... — английский, всё остальное — русский.
export function langFromPath(path = window.location.pathname) {
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'ru'
}

export function parseRoute(loc = window.location) {
  const lang = langFromPath(loc.pathname)

  // Ссылки из писем: код — после #, на главной.
  const [hashTab, ...hashRest] = loc.hash.replace(/^#/, '').split('/')
  if (EMAIL_LINKS.includes(hashTab)) return { lang, tab: hashTab, code: hashRest.join('/') }

  const path = lang === 'en' ? loc.pathname.slice(3) : loc.pathname
  const [tab, ...rest] = path.replace(/^\//, '').replace(/\/$/, '').split('/')
  if (tab === 'player' && rest[0]) return { lang, tab: 'profile', nick: decode(rest[0]) }
  if (tab === 'compare' && rest[0]) {
    // a-vs-b. Ник на FACEIT может содержать «-», поэтому делим по первому «-vs-».
    const pair = decode(rest[0])
    const i = pair.indexOf('-vs-')
    return i < 0 ? { lang, tab, a: pair, b: '' } : { lang, tab, a: pair.slice(0, i), b: pair.slice(i + 4) }
  }
  if (tab === 'guides' && rest[0]) return { lang, tab: 'guide', slug: rest[0] }
  if (PAGES.includes(tab)) return { lang, tab }
  return { lang, tab: 'profile' }
}

// Старые ссылки с # (#player/x, #compare/a/b, #friends) — переводим в новые адреса.
// null — менять нечего.
export function legacyHashPath(hash = window.location.hash) {
  const [tab, ...rest] = hash.replace(/^#/, '').split('/')
  if (!tab || EMAIL_LINKS.includes(tab)) return null
  if (tab === 'player' && rest[0]) return `/player/${rest[0]}`
  if (tab === 'compare' && rest[0]) return `/compare/${rest[0]}-vs-${rest[1] ?? ''}`
  if (PAGES.includes(tab)) return `/${tab}`
  return null
}

// withLang('/player/x') → '/en/player/x', если сейчас открыта английская версия.
export function withLang(path, lang = langFromPath()) {
  if (lang !== 'en') return path
  return path === '/' ? '/en' : `/en${path}`
}

export const pageHref = (tab, lang) => withLang(tab === 'profile' ? '/' : `/${tab}`, lang)
export const playerHref = (nick, lang) => withLang(`/player/${encodeURIComponent(nick)}`, lang)
// b может быть пустым: /compare/aeng1-vs- — первый игрок заполнен, второго вводят сами.
export const compareHref = (a, b, lang) =>
  withLang(`/compare/${encodeURIComponent(a)}-vs-${encodeURIComponent(b)}`, lang)

// Переход внутри сайта без перезагрузки: меняем адрес и сообщаем App (событие locationchange).
// replace — заменить текущую запись истории (кнопка «назад» не вернёт на неё).
export function go(href, { replace = false } = {}) {
  if (replace) window.history.replaceState(null, '', href)
  else window.history.pushState(null, '', href)
  window.dispatchEvent(new Event('locationchange'))
  if (!replace) window.scrollTo(0, 0)
}

// Та же страница на другом языке: /player/x ↔ /en/player/x. Статьи — только на русском,
// поэтому со статьи на английский ведём на главную.
export function switchLangPath(loc, next) {
  const path = loc.pathname === '/en' ? '/' : loc.pathname.replace(/^\/en\//, '/')
  const base = next === 'en' && path.startsWith('/guides') ? '/' : path
  const target = next === 'en' ? (base === '/' ? '/en' : `/en${base}`) : base
  return target + loc.search + loc.hash
}
