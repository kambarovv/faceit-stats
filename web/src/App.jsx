import { useState } from 'react'
import { useAuth } from './useAuth'
import Profile from './pages/Profile'
import Compare from './pages/Compare'
import Friends from './pages/Friends'
import Login from './pages/Login'

const TABS = [
  ['profile', 'Профиль'],
  ['compare', 'Сравнение'],
  ['friends', 'Друзья'],
]

export default function App() {
  const { token, me, logout } = useAuth()
  const [tab, setTab] = useState('profile')

  const name = me?.faceit_nickname || me?.email || ''

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 px-8 py-4">
        <div className="flex flex-wrap items-center gap-8">
          <div className="flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-accent shadow-[0_0_24px_rgba(61,245,208,0.35)]" />
            <span className="font-display text-[17px] font-extrabold">FACEIT Stats</span>
          </div>
          <nav aria-label="Главное меню" className="flex gap-1">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)}
                className={`rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  tab === id ? 'bg-white/5 text-white' : 'text-soft hover:text-white'
                }`}>
                {label}
              </button>
            ))}
          </nav>
        </div>

        {token ? (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-accent font-display text-sm font-extrabold">
              {name[0]?.toUpperCase() ?? '?'}
            </div>
            <span className="text-sm font-semibold">{name}</span>
            <button type="button" onClick={logout}
              className="h-11 rounded-xl border border-white/10 px-4 text-sm text-soft hover:text-white">
              Выйти
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setTab('friends')}
            className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
            Войти
          </button>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-8 pb-20 pt-12">
        {tab === 'profile' && <Profile />}
        {tab === 'compare' && <Compare />}
        {tab === 'friends' && (token ? <Friends /> : <Login />)}
      </main>
    </div>
  )
}
