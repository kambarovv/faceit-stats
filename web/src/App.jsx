import { useState } from 'react'
import Profile from './pages/Profile'
import Compare from './pages/Compare'

const TABS = [
  ['profile', 'Профиль'],
  ['compare', 'Сравнение'],
  ['friends', 'Друзья'],
]

export default function App() {
  const [tab, setTab] = useState('profile')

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
      </header>

      <main className="mx-auto max-w-6xl px-8 pb-20 pt-12">
        {tab === 'profile' && <Profile />}
        {tab === 'compare' && <Compare />}
        {tab === 'friends' && <p className="text-muted">Этот экран сделаем на следующем шаге — с входом в аккаунт.</p>}
      </main>
    </div>
  )
}
