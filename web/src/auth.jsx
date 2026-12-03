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

  async function login(email, password) {
    const data = await request('/api/login', { method: 'POST', body: { email, password } })
    localStorage.setItem(TOKEN_KEY, data.token)
    setToken(data.token)
  }

  async function register(email, password, faceitNickname) {
    await request('/api/register', {
      method: 'POST',
      body: { email, password, faceit_nickname: faceitNickname },
    })
    await login(email, password)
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
    <AuthContext.Provider value={{ token, me, login, register, logout, authed }}>
      {children}
    </AuthContext.Provider>
  )
}
