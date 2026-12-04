import { createContext, useContext } from 'react'

// Языки сайта. Тексты каждой страницы лежат в её же файле, в объекте T = { ru: {...}, en: {...} }:
//   const t = useT(T)   →   t.title, t.matches(5)
// Значение — строка или функция (когда в тексте есть число или ник).
// Добавляешь текст — добавь его в оба языка, иначе на английском будет undefined.
export const LANGS = ['ru', 'en']

// Языки, для которых по умолчанию показываем русский: в СНГ русский чаще понятнее английского.
const RU_FIRST = ['ru', 'uk', 'be', 'kk', 'uz', 'ky', 'tg', 'az', 'hy', 'ka']

export function detectLang() {
  try {
    const saved = localStorage.getItem('lang')
    if (LANGS.includes(saved)) return saved
  } catch {
    // localStorage может быть недоступен (приватный режим) — просто берём язык браузера
  }
  const browser = (navigator.language || '').slice(0, 2).toLowerCase()
  return RU_FIRST.includes(browser) ? 'ru' : 'en'
}

export const LangContext = createContext({ lang: 'ru', setLang: () => {} })

export function useLang() {
  return useContext(LangContext)
}

// useT(T) → тексты на текущем языке. Нет перевода — русский (лучше, чем пустое место).
export function useT(T) {
  const { lang } = useLang()
  return T[lang] ?? T.ru
}

// Для дат и чисел: toLocaleDateString(locale(lang), ...)
export const locale = lang => (lang === 'en' ? 'en-GB' : 'ru-RU')

// Английское множественное число: 1 match, 2 matches.
export const enPlural = (n, one, many) => (n === 1 ? one : many)
