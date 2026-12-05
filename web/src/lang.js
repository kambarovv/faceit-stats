import { createContext, useContext } from 'react'
import { langFromPath } from './route'

// Языки сайта. Тексты каждой страницы лежат в её же файле, в объекте T = { ru: {...}, en: {...} }:
//   const t = useT(T)   →   t.title, t.matches(5)
// Значение — строка или функция (когда в тексте есть число или ник).
// Добавляешь текст — добавь его в оба языка, иначе на английском будет undefined.
export const LANGS = ['ru', 'en']

// Язык задаёт адрес: /en/... — английский, остальное — русский (так у каждой версии свой адрес в поиске).
// Выбор в переключателе запоминаем: зашёл потом по русской ссылке — вернём на английскую (и наоборот).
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
