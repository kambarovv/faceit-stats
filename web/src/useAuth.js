import { createContext, useContext } from 'react'

// Контекст и хук лежат отдельно от AuthProvider (auth.jsx),
// чтобы auth.jsx экспортировал только компонент — так работает Fast Refresh.
export const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}
