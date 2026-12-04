import { useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import { Avatar } from './components/ui'
import Profile from './pages/Profile'
import Compare from './pages/Compare'
import Friends from './pages/Friends'
import Login from './pages/Login'
import Info from './pages/Info'
import Settings from './pages/Settings'
import Privacy from './pages/Privacy'
import { ResetPassword, VerifyEmail } from './pages/EmailLink'
import { TABS, parseRoute } from './route'

export default function App() {
  const { token, me, logout } = useAuth()
  const [route, setRoute] = useState(() => parseRoute())
  const tab = route.tab

  // Вкладки — обычные ссылки: клик меняет адрес, как и кнопки «назад/вперёд».
  // Следим за адресом и переключаем вкладку.
  useEffect(() => {
    const onHash = () => setRoute(parseRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const name = me?.faceit_nickname || me?.email || ''

  return (
    <div className="min-h-screen">
      {/* На телефоне: логотип и вход в первой строке, меню — второй строкой (order-*). */}
      <header className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-white/5 px-4 py-3 sm:px-8 sm:py-4">
        <div className="order-1 flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-lg bg-accent shadow-[0_0_24px_rgba(61,245,208,0.35)]" />
          <span className="font-display text-[17px] font-extrabold">CS2 Form</span>
        </div>
        <nav aria-label="Главное меню"
          className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto md:order-2 md:mx-0 md:w-auto">
          {TABS.map(([id, label]) => (
            <a key={id} href={`#${id === 'profile' ? '' : id}`} aria-current={tab === id ? 'page' : undefined}
              className={`flex h-11 flex-none items-center whitespace-nowrap rounded-xl px-3.5 text-sm font-medium ${
                tab === id ? 'bg-white/5 text-white' : 'text-soft hover:text-white'
              }`}>
              {label}
            </a>
          ))}
        </nav>

        <div className="order-2 ml-auto md:order-3">
          {token ? (
            <div className="flex items-center gap-3">
              <a href="#settings" aria-label="Настройки аккаунта" title="Настройки"
                className="flex h-11 items-center gap-3 rounded-xl pr-1 hover:text-accent">
                <Avatar src={me?.avatar} size={36} />
                <span className="hidden max-w-40 truncate text-sm font-semibold sm:inline">{name}</span>
              </a>
              <button type="button" onClick={logout}
                className="h-11 rounded-xl border border-white/10 px-4 text-sm text-soft hover:text-white">
                Выйти
              </button>
            </div>
          ) : (
            <a href="#friends"
              className="flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
              Войти
            </a>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-8 sm:pt-12">
        {/* key: другой ник в адресе — страница создаётся заново и сама загружает игрока. */}
        {tab === 'profile' && <Profile key={route.nick ?? ''} nick={route.nick ?? ''} />}
        {tab === 'compare' && <Compare key={`${route.a}/${route.b}`} initialA={route.a} initialB={route.b} />}
        {tab === 'friends' && (token ? <Friends /> : <Login />)}
        {tab === 'info' && <Info />}
        {/* key: пока /api/me не ответил, me = null; когда ответит — форма создастся заново с ником. */}
        {tab === 'settings' && (token ? <Settings key={me ? 'ready' : 'loading'} /> : <Login />)}
        {tab === 'privacy' && <Privacy />}
        {tab === 'verify' && <VerifyEmail token={route.code} />}
        {tab === 'reset' && <ResetPassword token={route.code} />}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/5 px-4 py-8 text-sm text-muted sm:px-8">
        <span>CS2 Form — неофициальный сайт, не связан с FACEIT. Данные — FACEIT Data API.</span>
        <a href="#privacy" className="inline-flex h-11 items-center hover:text-white">Конфиденциальность</a>
      </footer>
    </div>
  )
}
