import { useCallback, useEffect, useState } from 'react'
import { LangContext, detectLang } from './lang'

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(detectLang)

  // <html lang="..."> — для экранных дикторов и переводчика браузера.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback(next => {
    try {
      localStorage.setItem('lang', next)
    } catch {
      // не сохранилось — язык всё равно сменится до перезагрузки
    }
    setLangState(next)
  }, [])

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}
