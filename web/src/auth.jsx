import { useCallback, useEffect, useState } from 'react'
import { request } from './api'
import { AuthContext } from './useAuth'

const TOKEN_KEY = 'faceit-stats-token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [me, setMe] = useState(null)

  // useCallback сохраняет одну и ту же функцию между отрисовками,
  // пока не изменились зависимости в [...]. Тогда её можно безопасно указывать в зависимостях useEffect.
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setMe(null)
  }, [])

  useEffect(() => {
    if (!token) return
    // Выходим, только если токен недействителен (401). При 429 или сбое сети токен ещё хороший.
    request('/api/me', { token }).then(setMe).catch(err => { if (err.status === 401) logout() })
  }, [token, logout])

  // Заново загрузить данные о себе (после смены ника в настройках — новый ник и аватарка в шапке).
  const refreshMe = useCallback(() => {
    if (!token) return Promise.resolve()
    return request('/api/me', { token }).then(setMe)
  }, [token])

  // Сохранить токен входа: после /api/login или после подтверждения почты (/api/verify-email).
  const signIn = useCallback(newToken => {
    localStorage.setItem(TOKEN_KEY, newToken)
    setToken(newToken)
  }, [])

  async function login(email, password) {
    const data = await request('/api/login', { method: 'POST', body: { email, password } })
    signIn(data.token)
  }

  // После регистрации сразу не входим: сначала нужно подтвердить почту по ссылке из письма.
  // lang — язык писем ('ru' или 'en'), берём текущий язык сайта.
  async function register(email, password, faceitNickname, lang) {
    await request('/api/register', {
      method: 'POST',
      body: { email, password, faceit_nickname: faceitNickname, lang },
    })
  }

  // запрос от имени вошедшего пользователя
  // новая функция создаётся только при смене токена
  const authed = useCallback(async (url, options = {}) => {
    try {
      return await request(url, { ...options, token })
    } catch (err) {
      if (err.status === 401) logout()
      throw err
    }
  }, [token, logout])

  return (
    <AuthContext.Provider value={{ token, me, login, register, logout, authed, signIn, refreshMe }}>
      {children}
    </AuthContext.Provider>
  )
}
