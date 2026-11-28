import { createContext, useContext, useEffect, useState } from 'react'
import { request } from './api'

const AuthContext = createContext(null)
const TOKEN_KEY = 'faceit-stats-token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [me, setMe] = useState(null)

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setMe(null)
  }

  useEffect(() => {
    if (!token) return
    request('/api/me', { token }).then(setMe).catch(logout)
  }, [token])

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
  async function authed(url, options = {}) {
    try {
      return await request(url, { ...options, token })
    } catch (err) {
      if (err.status === 401) logout()
      throw err
    }
  }

  return (
    <AuthContext.Provider value={{ token, me, login, register, logout, authed }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
