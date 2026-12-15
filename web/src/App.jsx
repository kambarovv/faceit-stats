import { useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import { LANGS, useLang, useT } from './lang'
import { Avatar } from './components/ui'
import Profile from './pages/Profile'
import Compare from './pages/Compare'
import Friends from './pages/Friends'
import Login from './pages/Login'
import Info from './pages/Info'
import Settings from './pages/Settings'
import Privacy from './pages/Privacy'
import Unsubscribe from './pages/Unsubscribe'
import { Guide, Guides } from './pages/Guides'
import Picker from './pages/Picker'
import Top from './pages/Top'
import Pros from './pages/Pros'
import Wrapped from './pages/Wrapped'
import { ResetPassword, VerifyEmail } from './pages/EmailLink'
import { TABS, go, pageHref, parseRoute } from './route'

// Год для «Итогов года» во вкладке меню. Берём при загрузке страницы.
const YEAR = new Date().getFullYear()

const T = {
  ru: {
    tabs: { profile: 'Профиль', compare: 'Сравнение', picker: 'Пик карт', top: 'ТОП-100', pros: 'Про', friends: 'Друзья', info: 'Справка', wrapped: `Итоги ${YEAR}` },
    menu: 'Главное меню',
    settings: 'Настройки аккаунта',
    settingsShort: 'Настройки',
    logout: 'Выйти',
    login: 'Войти',
    language: 'Язык сайта',
    footer: 'CS2 Form — неофициальный сайт, не связан с FACEIT. Данные — FACEIT Data API.',
    privacy: 'Конфиденциальность',
    guides: 'Статьи',
    titles: { profile: 'Статистика FACEIT CS2', compare: 'Сравнение игроков', picker: 'Пик карт', top: 'ТОП-100 FACEIT', pros: 'Про-игроки', wrapped: `Итоги ${YEAR} года`, friends: 'Друзья', info: 'Справка',
      settings: 'Настройки', privacy: 'Конфиденциальность', guides: 'Статьи' },
  },
  en: {
    tabs: { profile: 'Profile', compare: 'Compare', picker: 'Map picker', top: 'Top 100', pros: 'Pros', friends: 'Friends', info: 'Guide', wrapped: `${YEAR} Wrapped` },
    menu: 'Main menu',
    settings: 'Account settings',
    settingsShort: 'Settings',
    logout: 'Sign out',
    login: 'Sign in',
    language: 'Site language',
    footer: 'CS2 Form is an unofficial site, not affiliated with FACEIT. Data: FACEIT Data API.',
    privacy: 'Privacy',
    guides: 'Guides (RU)',
    titles: { profile: 'FACEIT CS2 stats', compare: 'Compare players', picker: 'Map picker', top: 'FACEIT Top 100', pros: 'Pro players', wrapped: `${YEAR} Wrapped`, friends: 'Friends', info: 'Guide',
      settings: 'Settings', privacy: 'Privacy', guides: 'Guides' },
  },
}

// Переключатель RU / EN. Вошёл — сохраняем язык и на сервере: на нём будут приходить письма.
function LangSwitch() {
  const { lang, setLang } = useLang()
  const { token, authed } = useAuth()
  const t = useT(T)

  function choose(next) {
    if (next === lang) return
    setLang(next)
    if (token) {
      authed('/api/me/lang', { method: 'PUT', body: { lang: next } }).catch(() => {
        // не сохранилось на сервере — сайт всё равно переключён, письма придут на прежнем языке
      })
    }
  }

  return (
    <div role="group" aria-label={t.language} className="flex rounded-xl border border-white/10 p-0.5">
      {LANGS.map(l => (
        <button key={l} type="button" onClick={() => choose(l)} aria-pressed={lang === l}
          className={`h-10 min-w-10 rounded-[10px] px-2 text-xs font-bold uppercase ${
            lang === l ? 'bg-white/10 text-white' : 'text-muted hover:text-white'
          }`}>
          {l}
        </button>
      ))}
    </div>
  )
}

export default function App() {
  const { token, me, logout } = useAuth()
  const { lang } = useLang()
  const t = useT(T)
  const [route, setRoute] = useState(() => parseRoute())
  const tab = route.tab

  // Следим за адресом: переход внутри сайта (go → locationchange) и кнопки «назад/вперёд» (popstate).
  useEffect(() => {
    const sync = () => setRoute(parseRoute())
    window.addEventListener('locationchange', sync)
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('locationchange', sync)
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  // Все ссылки на сайте — обычные <a href="/player/...">: их видят поисковики, их можно открыть
  // в новой вкладке. Обычный клик перехватываем и переходим без перезагрузки страницы.
  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest('a[href]')
      if (!a || a.target || a.hasAttribute('download') || a.origin !== window.location.origin) return
      if (a.pathname.startsWith('/api/') || /\.\w+$/.test(a.pathname)) return // файлы (sitemap.xml...) — как есть
      e.preventDefault()
      go(a.pathname + a.search + a.hash)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  // Заголовок вкладки браузера. Для поисковиков его ставит сервер, а здесь — при переходах внутри сайта.
  useEffect(() => {
    const name = route.nick || (route.a && route.b ? `${route.a} vs ${route.b}` : t.titles[route.tab])
    if (name) document.title = `${name} — CS2 Form`
  }, [route, t])

  const name = me?.faceit_nickname || me?.email || ''

  return (
    <div className="min-h-screen">
      {/* На телефоне: логотип и вход в первой строке, меню — второй строкой (order-*). */}
      <header className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-white/5 px-4 py-3 sm:px-8 sm:py-4">
        <div className="order-1 flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-lg bg-accent shadow-[0_0_24px_rgba(61,245,208,0.35)]" />
          <span className="font-display text-[17px] font-extrabold">CS2 Form</span>
        </div>
        <nav aria-label={t.menu}
          className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto md:order-2 md:mx-0 md:w-auto">
          {TABS.map(id => (
            <a key={id} href={pageHref(id, lang)} aria-current={tab === id ? 'page' : undefined}
              className={`flex h-11 flex-none items-center whitespace-nowrap rounded-xl px-3.5 text-sm font-medium ${
                tab === id ? 'bg-white/5 text-white' : 'text-soft hover:text-white'
              }`}>
              {t.tabs[id]}
            </a>
          ))}
        </nav>

        <div className="order-2 ml-auto flex items-center gap-3 md:order-3">
          <LangSwitch />
          {token ? (
            <>
              <a href={pageHref('settings', lang)} aria-label={t.settings} title={t.settingsShort}
                className="flex h-11 items-center gap-3 rounded-xl pr-1 hover:text-accent">
                <Avatar src={me?.avatar} size={36} />
                <span className="hidden max-w-40 truncate text-sm font-semibold sm:inline">{name}</span>
              </a>
              <button type="button" onClick={logout}
                className="h-11 rounded-xl border border-white/10 px-4 text-sm text-soft hover:text-white">
                {t.logout}
              </button>
            </>
          ) : (
            <a href={pageHref('friends', lang)}
              className="flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
              {t.login}
            </a>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-8 sm:pt-12">
        {/* key: другой ник в адресе — страница создаётся заново и сама загружает игрока. */}
        {tab === 'profile' && <Profile key={route.nick ?? ''} nick={route.nick ?? ''} />}
        {tab === 'compare' && <Compare key={`${route.a}/${route.b}`} initialA={route.a} initialB={route.b} />}
        {tab === 'picker' && <Picker key={route.match} initialMatch={route.match} />}
        {tab === 'top' && <Top key={`${route.region}/${route.country}`} region={route.region} country={route.country} />}
        {tab === 'pros' && <Pros />}
        {tab === 'wrapped' && <Wrapped key={route.nick ?? ''} nick={route.nick ?? ''} />}
        {tab === 'friends' && (token ? <Friends /> : <Login />)}
        {tab === 'info' && <Info />}
        {/* key: пока /api/me не ответил, me = null; когда ответит — форма создастся заново с ником. */}
        {tab === 'settings' && (token ? <Settings key={me ? 'ready' : 'loading'} /> : <Login />)}
        {tab === 'privacy' && <Privacy />}
        {tab === 'guides' && <Guides />}
        {tab === 'guide' && <Guide key={route.slug} slug={route.slug} />}
        {tab === 'verify' && <VerifyEmail token={route.code} />}
        {tab === 'reset' && <ResetPassword token={route.code} />}
        {tab === 'unsubscribe' && <Unsubscribe token={route.code} />}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/5 px-4 py-8 text-sm text-muted sm:px-8">
        <span>{t.footer}</span>
        <a href="/guides" className="inline-flex h-11 items-center hover:text-white">{t.guides}</a>
        <a href={pageHref('privacy', lang)} className="inline-flex h-11 items-center hover:text-white">{t.privacy}</a>
      </footer>
    </div>
  )
}
