// Адреса страниц — настоящие пути, чтобы у каждого профиля была своя страница в поиске.
// Английский — основной, без приставки. Остальные языки — те же пути с приставкой: /ru/player/x, /de/compare/...
//   /                        — профиль, поиск пустой
//   /player/<ник>            — профиль игрока
//   /compare                 — сравнение, поля пустые
//   /compare/<a>-vs-<b>      — сравнение двух игроков, запускается сразу
//   /friends, /info, /settings, /privacy
//   /picker?match=<ссылка>   — пик карт по комнате матча
//   /top/<регион>?country=uz — ТОП-100 региона (eu, na, sa, sea, oce), можно по стране
//   /pros                    — про-команды и аккаунты игроков
//   /teams?a=n1,n2&b=n3,n4   — сравнение двух команд (до 5 игроков), в меню — внутри «Сравнения»
//   /wrapped/<ник>           — итоги года игрока (как Spotify Wrapped)
//   /overlay/<ник>           — виджет для стримеров (OBS), без шапки и подвала
//   /guides, /guides/<slug>  — статьи на русском и английском. Canonical — адрес на языке самой статьи,
//                              у пары ru ↔ en — hreflang друг на друга
// Ссылки из писем остаются на главной после #: /#verify/<код>, /#reset/<код>, /#unsubscribe/<код>.
// Сервер (internal/web) отдаёт на эти адреса index.html с заголовками для поисковиков.

// Вкладки меню. Подписи на двух языках — в App.jsx.
// 'picker' (пик карт) пока спрятан: страница работает по прямой ссылке /picker, но в меню её нет.
// Вернуть — добавить 'picker' сюда, в sitemap и убрать NoIndex в internal/web/texts.go.
// «Рейтинги» (top) открывают ТОП-100, «Про» — вкладка внутри них; «Справка» (info) — ссылкой со страницы статей;
// «Итоги года» (wrapped) — кнопкой в профиле и на главной.
export const TABS = ['profile', 'compare', 'top', 'friends', 'guides']
const PAGES = ['compare', 'teams', 'picker', 'wrapped', 'top', 'pros', 'friends', 'info', 'settings', 'privacy', 'guides']
export const REGIONS = ['eu', 'na', 'sa', 'sea', 'oce']
const EMAIL_LINKS = ['verify', 'reset', 'unsubscribe']

function decode(part) {
  try {
    return decodeURIComponent(part)
  } catch {
    return '' // испорченная ссылка — ведём себя как будто ника нет
  }
}

// Языки сайта. Английский — основной, без приставки; у остальных — /ru/..., /uz/... (lang.js их перевыставляет).
export const DEFAULT_LANG = 'en'
export const LANGS = ['en', 'ru', 'uz', 'uk', 'pt', 'es', 'de', 'pl', 'tr']

// Приставка языка в адресе: '/ru/player/x' → 'ru'; '/player/x' → null.
// Старые адреса /en/... тоже понимаем (сервер перенаправляет их на адрес без приставки).
function prefixOf(path) {
  const first = path.split('/')[1] ?? ''
  return LANGS.includes(first) ? first : null
}

// Язык — по адресу: /ru/... — русский, /de/... — немецкий, без приставки — английский.
export function langFromPath(path = window.location.pathname) {
  return prefixOf(path) ?? DEFAULT_LANG
}

// Адрес без приставки языка: '/ru/player/x' → '/player/x', '/ru' → '/'.
function stripLang(path) {
  const prefix = prefixOf(path)
  if (!prefix) return path
  return path.slice(prefix.length + 1) || '/'
}

export function parseRoute(loc = window.location) {
  const lang = langFromPath(loc.pathname)

  // Ссылки из писем: код — после #, на главной.
  const [hashTab, ...hashRest] = loc.hash.replace(/^#/, '').split('/')
  if (EMAIL_LINKS.includes(hashTab)) return { lang, tab: hashTab, code: hashRest.join('/') }

  const path = stripLang(loc.pathname)
  const [tab, ...rest] = path.replace(/^\//, '').replace(/\/$/, '').split('/')
  if (tab === 'player' && rest[0]) return { lang, tab: 'profile', nick: decode(rest[0]) }
  if (tab === 'wrapped') return { lang, tab, nick: decode(rest[0] ?? '') }
  if (tab === 'overlay' && rest[0]) return { lang, tab, nick: decode(rest[0]) }
  if (tab === 'compare' && rest[0]) {
    // a-vs-b. Ник на FACEIT может содержать «-», поэтому делим по первому «-vs-».
    const pair = decode(rest[0])
    const i = pair.indexOf('-vs-')
    return i < 0 ? { lang, tab, a: pair, b: '' } : { lang, tab, a: pair.slice(0, i), b: pair.slice(i + 4) }
  }
  if (tab === 'guides' && rest[0]) return { lang, tab: 'guide', slug: rest[0] }
  const query = new URLSearchParams(loc.search)
  if (tab === 'picker') return { lang, tab, match: query.get('match') ?? '' }
  if (tab === 'teams') return { lang, tab, a: query.get('a') ?? '', b: query.get('b') ?? '' }
  if (tab === 'top') {
    const region = REGIONS.includes(rest[0]) ? rest[0] : 'eu'
    const country = /^[a-z]{2}$/.test(query.get('country') ?? '') ? query.get('country') : ''
    return { lang, tab, region, country }
  }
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

// withLang('/player/x') → '/ru/player/x', если сейчас открыта русская версия; на английской — как есть.
export function withLang(path, lang = langFromPath()) {
  if (lang === DEFAULT_LANG) return path
  return path === '/' ? `/${lang}` : `/${lang}${path}`
}

export const pageHref = (tab, lang) => withLang(tab === 'profile' ? '/' : `/${tab}`, lang)
export const playerHref = (nick, lang) => withLang(`/player/${encodeURIComponent(nick)}`, lang)
// Итоги года игрока: /wrapped/<ник>
export const overlayHref = (nick, lang) => withLang(`/overlay/${encodeURIComponent(nick)}`, lang)
export const wrappedHref = (nick, lang) => withLang(`/wrapped/${encodeURIComponent(nick)}`, lang)
// b может быть пустым: /compare/aeng1-vs- — первый игрок заполнен, второго вводят сами.
// Команды: списки ников через запятую.
export const teamsHref = (a, b, lang) =>
  withLang(`/teams?a=${a.map(encodeURIComponent).join(',')}&b=${b.map(encodeURIComponent).join(',')}`, lang)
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

// Та же страница на другом языке: /player/x ↔ /ru/player/x ↔ /de/player/x.
export function switchLangPath(loc, next) {
  return withLang(stripLang(loc.pathname), next) + loc.search + loc.hash
}
