import { createContext, useContext } from 'react'
import { DEFAULT_LANG, LANGS, langFromPath } from './route'

export { DEFAULT_LANG, LANGS }

// Языки сайта. Тексты каждой страницы лежат в её же файле, в объекте T = { en: {...}, ru: {...}, ... }:
//   const t = useT(T)   →   t.title, t.matches(5)
// Значение — строка или функция (когда в тексте есть число или ник).
// Добавляешь текст — добавь его во все языки с теми же ключами. Нет перевода — покажем английский.
//
// Английский — основной: его адреса без приставки (/player/x), у остальных — /ru/player/x, /uz/player/x…
// Список языков — в route.js (там он нужен для адресов), здесь — перевыставлен.

// Название языка в переключателе — на самом этом языке.
export const LANG_NAMES = {
  en: 'English',
  ru: 'Русский',
  uz: "O'zbekcha",
  uk: 'Українська',
  pt: 'Português (BR)',
  es: 'Español',
  de: 'Deutsch',
  pl: 'Polski',
  tr: 'Türkçe',
}

// Для дат, чисел и правил множественного числа.
const LOCALES = {
  en: 'en-GB',
  ru: 'ru-RU',
  uz: 'uz-Latn-UZ',
  uk: 'uk-UA',
  pt: 'pt-BR',
  es: 'es-ES',
  de: 'de-DE',
  pl: 'pl-PL',
  tr: 'tr-TR',
}

// Язык задаёт адрес (так у каждой версии свой адрес в поиске).
// Выбор в переключателе запоминаем: зашёл потом по английской ссылке — вернём на свою версию.
export function detectLang() {
  return langFromPath()
}

export function savedLang() {
  try {
    const saved = localStorage.getItem('lang')
    return LANGS.includes(saved) ? saved : null
  } catch {
    return null // localStorage может быть недоступен (приватный режим)
  }
}

// Язык браузера, если мы его поддерживаем: 'pt-BR' → 'pt', 'uk-UA' → 'uk'. Иначе null.
export function browserLang() {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = (tag || '').toLowerCase().split('-')[0]
    if (LANGS.includes(code)) return code
  }
  return null
}

export const LangContext = createContext({ lang: DEFAULT_LANG, setLang: () => {} })

export function useLang() {
  return useContext(LangContext)
}

// useT(T) → тексты на текущем языке. Нет перевода — английский (лучше, чем пустое место).
export function useT(T) {
  const { lang } = useLang()
  return pick(T, lang)
}

// pick(T, lang) — то же без хука (для canvas-картинок и функций вне компонентов).
// Английский подкладываем снизу: пропущенный в переводе ключ покажется по-английски, а не undefined.
// Склеенный объект запоминаем (WeakMap — запись исчезнет вместе с T), чтобы не собирать его на каждый рендер.
const merged = new WeakMap()
export function pick(T, lang) {
  const base = T[DEFAULT_LANG]
  const own = T[lang]
  if (!own || own === base || typeof own !== 'object') return own ?? base
  let byLang = merged.get(T)
  if (!byLang) merged.set(T, (byLang = {}))
  return (byLang[lang] ??= { ...base, ...own })
}

// Для дат и чисел: toLocaleDateString(locale(lang), ...)
export const locale = lang => LOCALES[lang] ?? LOCALES[DEFAULT_LANG]

// Английское множественное число: 1 match, 2 matches.
export const enPlural = (n, one, many) => (n === 1 ? one : many)

// Множественное число для любого языка по правилам Intl.PluralRules:
//   pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })
//   pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })
//   pl('de', n, { one: 'Spiel', other: 'Spiele' })
// Нет нужной формы — берём other.
const rules = {}
export function pl(lang, n, forms) {
  rules[lang] ??= new Intl.PluralRules(locale(lang))
  return forms[rules[lang].select(n)] ?? forms.other
}
