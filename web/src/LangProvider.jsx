import { useCallback, useEffect, useState } from 'react'
import { LangContext, detectLang } from './lang'
import { go, switchLangPath } from './route'

// Язык берём из адреса и обновляем при каждом переходе (событие locationchange из route.go и «назад»).
export function LangProvider({ children }) {
  const [lang, setLangState] = useState(detectLang)

  useEffect(() => {
    const sync = () => setLangState(detectLang())
    window.addEventListener('locationchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('locationchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  // <html lang="..."> — для экранных дикторов и переводчика браузера.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  // Сменить язык = перейти на ту же страницу другой версии: /player/x ↔ /en/player/x.
  const setLang = useCallback(next => {
    try {
      localStorage.setItem('lang', next)
    } catch {
      // не сохранилось — язык всё равно сменится
    }
    go(switchLangPath(window.location, next), { replace: true })
  }, [])

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}
