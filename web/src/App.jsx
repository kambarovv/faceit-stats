import { Suspense, lazy, useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import { LANGS, LANG_NAMES, useLang, useT } from './lang'
import { Avatar } from './components/ui'
import Profile from './pages/Profile'
import { useInstall } from './useInstall'

// Профиль — в основном файле: с него начинается большинство заходов. Остальные страницы
// грузятся отдельными файлами, только когда их открыли (lazy) — так первая загрузка заметно легче.
const Compare = lazy(() => import('./pages/Compare'))
const Friends = lazy(() => import('./pages/Friends'))
const Login = lazy(() => import('./pages/Login'))
const Info = lazy(() => import('./pages/Info'))
const Settings = lazy(() => import('./pages/Settings'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'))
const Guides = lazy(() => import('./pages/Guides').then(m => ({ default: m.Guides })))
const Guide = lazy(() => import('./pages/Guides').then(m => ({ default: m.Guide })))
const Picker = lazy(() => import('./pages/Picker'))
const Top = lazy(() => import('./pages/Top'))
const Pros = lazy(() => import('./pages/Pros'))
const Teams = lazy(() => import('./pages/Teams'))
const Wrapped = lazy(() => import('./pages/Wrapped'))
const Overlay = lazy(() => import('./pages/Overlay'))
const ResetPassword = lazy(() => import('./pages/EmailLink').then(m => ({ default: m.ResetPassword })))
const VerifyEmail = lazy(() => import('./pages/EmailLink').then(m => ({ default: m.VerifyEmail })))
import { TABS, go, pageHref, parseRoute } from './route'

// Год для «Итогов года» во вкладке меню. Берём при загрузке страницы.
const YEAR = new Date().getFullYear()

const T = {
  ru: {
    tabs: { profile: 'Профиль', compare: 'Сравнение', picker: 'Пик карт', top: 'Рейтинги', pros: 'Про', friends: 'Друзья', info: 'Справка', wrapped: `Итоги ${YEAR}` },
    install: "Установить приложение",
    installIos: "На iPhone: «Поделиться» → «На экран „Домой“»",
    menu: 'Главное меню',
    settings: 'Настройки аккаунта',
    settingsShort: 'Настройки',
    logout: 'Выйти',
    login: 'Войти',
    language: 'Язык сайта',
    footer: 'CS2 Form — неофициальный сайт, не связан с FACEIT. Данные — FACEIT Data API.',
    privacy: 'Конфиденциальность',
    guides: 'Статьи',
    titles: { teams: 'Сравнение команд', profile: 'Статистика FACEIT CS2', compare: 'Сравнение игроков', picker: 'Пик карт', top: 'ТОП-100 FACEIT', pros: 'Про-игроки', wrapped: `Итоги ${YEAR} года`, friends: 'Друзья', info: 'Справка',
      settings: 'Настройки', privacy: 'Конфиденциальность', guides: 'Статьи' },
  },
  en: {
    tabs: { profile: 'Profile', compare: 'Compare', picker: 'Map picker', top: 'Rankings', pros: 'Pros', friends: 'Friends', info: 'Guide', wrapped: `${YEAR} Wrapped` },
    install: "Install app",
    installIos: "On iPhone: Share → Add to Home Screen",
    menu: 'Main menu',
    settings: 'Account settings',
    settingsShort: 'Settings',
    logout: 'Sign out',
    login: 'Sign in',
    language: 'Site language',
    footer: 'CS2 Form is an unofficial site, not affiliated with FACEIT. Data: FACEIT Data API.',
    privacy: 'Privacy',
    guides: 'Guides',
    titles: { teams: 'Team comparison', profile: 'FACEIT CS2 stats', compare: 'Compare players', picker: 'Map picker', top: 'FACEIT Top 100', pros: 'Pro players', wrapped: `${YEAR} Wrapped`, friends: 'Friends', info: 'Guide',
      settings: 'Settings', privacy: 'Privacy', guides: 'Guides' },
  },
  uz: {
    tabs: { profile: 'Profil', compare: 'Taqqoslash', picker: 'Karta tanlash', top: 'Reytinglar', pros: 'Pro', friends: "Do'stlar", info: 'Yordam', wrapped: `${YEAR} yakuni` },
    install: "Ilovani o'rnatish",
    installIos: "iPhone'da: «Ulashish» → «Bosh ekranga»",
    menu: 'Asosiy menyu',
    settings: 'Akkaunt sozlamalari',
    settingsShort: 'Sozlamalar',
    logout: 'Chiqish',
    login: 'Kirish',
    language: 'Sayt tili',
    footer: "CS2 Form — norasmiy sayt, FACEIT bilan bog'liq emas. Ma'lumotlar — FACEIT Data API.",
    privacy: 'Maxfiylik',
    guides: 'Maqolalar',
    titles: { teams: 'Jamoalarni taqqoslash', profile: 'FACEIT CS2 statistikasi', compare: "O'yinchilarni taqqoslash", picker: 'Karta tanlash', top: 'FACEIT TOP-100', pros: "Pro o'yinchilar", wrapped: `${YEAR} yil yakuni`, friends: "Do'stlar", info: 'Yordam',
      settings: 'Sozlamalar', privacy: 'Maxfiylik', guides: 'Maqolalar' },
  },
  uk: {
    tabs: { profile: 'Профіль', compare: 'Порівняння', picker: 'Пік карт', top: 'Рейтинги', pros: 'Про', friends: 'Друзі', info: 'Довідка', wrapped: `Підсумки ${YEAR}` },
    install: "Встановити застосунок",
    installIos: "На iPhone: «Поділитися» → «На початковий екран»",
    menu: 'Головне меню',
    settings: 'Налаштування акаунта',
    settingsShort: 'Налаштування',
    logout: 'Вийти',
    login: 'Увійти',
    language: 'Мова сайту',
    footer: 'CS2 Form — неофіційний сайт, не пов’язаний із FACEIT. Дані — FACEIT Data API.',
    privacy: 'Конфіденційність',
    guides: 'Статті',
    titles: { teams: 'Порівняння команд', profile: 'Статистика FACEIT CS2', compare: 'Порівняння гравців', picker: 'Пік карт', top: 'ТОП-100 FACEIT', pros: 'Про-гравці', wrapped: `Підсумки ${YEAR} року`, friends: 'Друзі', info: 'Довідка',
      settings: 'Налаштування', privacy: 'Конфіденційність', guides: 'Статті' },
  },
  pt: {
    tabs: { profile: 'Perfil', compare: 'Comparar', picker: 'Pick de mapas', top: 'Rankings', pros: 'Pros', friends: 'Amigos', info: 'Ajuda', wrapped: `Resumo ${YEAR}` },
    install: "Instalar app",
    installIos: "No iPhone: Compartilhar → Adicionar à Tela de Início",
    menu: 'Menu principal',
    settings: 'Configurações da conta',
    settingsShort: 'Configurações',
    logout: 'Sair',
    login: 'Entrar',
    language: 'Idioma do site',
    footer: 'CS2 Form é um site não oficial, sem vínculo com a FACEIT. Dados: FACEIT Data API.',
    privacy: 'Privacidade',
    guides: 'Guias',
    titles: { teams: 'Comparar times', profile: 'Estatísticas FACEIT CS2', compare: 'Comparar jogadores', picker: 'Pick de mapas', top: 'Top 100 FACEIT', pros: 'Jogadores pro', wrapped: `Resumo de ${YEAR}`, friends: 'Amigos', info: 'Ajuda',
      settings: 'Configurações', privacy: 'Privacidade', guides: 'Guias' },
  },
  es: {
    tabs: { profile: 'Perfil', compare: 'Comparar', picker: 'Pick de mapas', top: 'Rankings', pros: 'Pros', friends: 'Amigos', info: 'Ayuda', wrapped: `Resumen ${YEAR}` },
    install: "Instalar app",
    installIos: "En iPhone: Compartir → Añadir a pantalla de inicio",
    menu: 'Menú principal',
    settings: 'Ajustes de la cuenta',
    settingsShort: 'Ajustes',
    logout: 'Cerrar sesión',
    login: 'Iniciar sesión',
    language: 'Idioma del sitio',
    footer: 'CS2 Form es un sitio no oficial, sin relación con FACEIT. Datos: FACEIT Data API.',
    privacy: 'Privacidad',
    guides: 'Guías',
    titles: { teams: 'Comparar equipos', profile: 'Estadísticas de FACEIT CS2', compare: 'Comparar jugadores', picker: 'Pick de mapas', top: 'Top 100 de FACEIT', pros: 'Jugadores pro', wrapped: `Resumen de ${YEAR}`, friends: 'Amigos', info: 'Ayuda',
      settings: 'Ajustes', privacy: 'Privacidad', guides: 'Guías' },
  },
  de: {
    tabs: { profile: 'Profil', compare: 'Vergleich', picker: 'Map-Pick', top: 'Ranglisten', pros: 'Pros', friends: 'Freunde', info: 'Hilfe', wrapped: `Rückblick ${YEAR}` },
    install: "App installieren",
    installIos: "Auf dem iPhone: Teilen → Zum Home-Bildschirm",
    menu: 'Hauptmenü',
    settings: 'Kontoeinstellungen',
    settingsShort: 'Einstellungen',
    logout: 'Abmelden',
    login: 'Anmelden',
    language: 'Sprache der Seite',
    footer: 'CS2 Form ist eine inoffizielle Seite und steht in keiner Verbindung zu FACEIT. Daten: FACEIT Data API.',
    privacy: 'Datenschutz',
    guides: 'Guides',
    titles: { teams: 'Teamvergleich', profile: 'FACEIT CS2 Stats', compare: 'Spieler vergleichen', picker: 'Map-Pick', top: 'FACEIT Top 100', pros: 'Pro-Spieler', wrapped: `Rückblick ${YEAR}`, friends: 'Freunde', info: 'Hilfe',
      settings: 'Einstellungen', privacy: 'Datenschutz', guides: 'Guides' },
  },
  pl: {
    tabs: { profile: 'Profil', compare: 'Porównanie', picker: 'Pick map', top: 'Rankingi', pros: 'Pro', friends: 'Znajomi', info: 'Pomoc', wrapped: `Wrapped ${YEAR}` },
    install: "Zainstaluj aplikację",
    installIos: "Na iPhonie: Udostępnij → Do ekranu początkowego",
    menu: 'Menu główne',
    settings: 'Ustawienia konta',
    settingsShort: 'Ustawienia',
    logout: 'Wyloguj',
    login: 'Zaloguj',
    language: 'Język strony',
    footer: 'CS2 Form to nieoficjalna strona, niezwiązana z FACEIT. Dane: FACEIT Data API.',
    privacy: 'Prywatność',
    guides: 'Poradniki',
    titles: { teams: 'Porównanie drużyn', profile: 'Statystyki FACEIT CS2', compare: 'Porównanie graczy', picker: 'Pick map', top: 'TOP 100 FACEIT', pros: 'Pro gracze', wrapped: `Podsumowanie ${YEAR} roku`, friends: 'Znajomi', info: 'Pomoc',
      settings: 'Ustawienia', privacy: 'Prywatność', guides: 'Poradniki' },
  },
  tr: {
    tabs: { profile: 'Profil', compare: 'Karşılaştır', picker: 'Harita seçimi', top: 'Sıralamalar', pros: 'Pro', friends: 'Arkadaşlar', info: 'Yardım', wrapped: `${YEAR} Özeti` },
    install: "Uygulamayı yükle",
    installIos: "iPhone'da: Paylaş → Ana Ekrana Ekle",
    menu: 'Ana menü',
    settings: 'Hesap ayarları',
    settingsShort: 'Ayarlar',
    logout: 'Çıkış yap',
    login: 'Giriş yap',
    language: 'Site dili',
    footer: 'CS2 Form resmi olmayan bir sitedir, FACEIT ile bağlantısı yoktur. Veriler: FACEIT Data API.',
    privacy: 'Gizlilik',
    guides: 'Rehberler',
    titles: { teams: 'Takım karşılaştırma', profile: 'FACEIT CS2 istatistikleri', compare: 'Oyuncu karşılaştırma', picker: 'Harita seçimi', top: 'FACEIT Top 100', pros: 'Pro oyuncular', wrapped: `${YEAR} Özeti`, friends: 'Arkadaşlar', info: 'Yardım',
      settings: 'Ayarlar', privacy: 'Gizlilik', guides: 'Rehberler' },
  },
}

// Переключатель языка. Вошёл — сохраняем язык и на сервере: на нём будут приходить письма.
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

  // Обычный <select>: 9 языков кнопками не помещаются, а системный список удобен и на телефоне.
  // Сам <select> прозрачный и лежит поверх короткой подписи (EN, RU…): иначе браузер растягивает его
  // по самому длинному названию языка. В раскрытом списке — полные названия.
  return (
    <label className="relative flex h-11 flex-none items-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-bold uppercase text-soft hover:border-white/25 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
      <span className="sr-only">{t.language}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
      </svg>
      <span aria-hidden="true">{lang}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M6 9l6 6 6-6" />
      </svg>
      <select value={lang} onChange={e => choose(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-xl opacity-0">
        {LANGS.map(l => (
          <option key={l} value={l} className="bg-ink normal-case text-white">{l.toUpperCase()} — {LANG_NAMES[l]}</option>
        ))}
      </select>
    </label>
  )
}

export default function App() {
  const { token, me, logout } = useAuth()
  const { lang } = useLang()
  const t = useT(T)
  const [route, setRoute] = useState(() => parseRoute())
  const tab = route.tab
  const { canInstall, iosHint, install } = useInstall()
  // Какой пункт меню подсвечивать: «Команды» — часть «Сравнения», «Про» — часть «Рейтингов»,
  // справка и отдельная статья — часть «Статей».
  const navTab = { teams: 'compare', pros: 'top', info: 'guides', guide: 'guides' }[tab] ?? tab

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

  // Отправили любую форму (поиск, сравнение...) — убираем фокус с поля: на телефоне закрывается клавиатура.
  useEffect(() => {
    const onSubmit = () => document.activeElement?.blur?.()
    document.addEventListener('submit', onSubmit)
    return () => document.removeEventListener('submit', onSubmit)
  }, [])

  // Заголовок вкладки браузера. Для поисковиков его ставит сервер, а здесь — при переходах внутри сайта.
  useEffect(() => {
    const name = route.nick || (route.tab === 'compare' && route.a && route.b ? `${route.a} vs ${route.b}` : t.titles[route.tab])
    if (name) document.title = `${name} — CS2 Form`
  }, [route, t])

  // Без ника показываем «Настройки», а не email: адрес не должен светиться на скриншотах и стримах.
  const name = me?.faceit_nickname || t.settingsShort
  // Меню на телефоне и планшете: открыто/закрыто. Закрываем при любом переходе.
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuFor, setMenuFor] = useState(route)
  if (menuFor !== route) { setMenuFor(route); setMenuOpen(false) }

  // Виджет для OBS — отдельно от сайта: без шапки, подвала и фона.
  if (route.tab === 'overlay') return <Suspense fallback={null}><Overlay key={route.nick} nick={route.nick} /></Suspense>

  return (
    <div className="min-h-screen">
      {/* От 1024 px (lg) — всё в одну строку. Уже — логотип, язык, вход и кнопка «меню»:
          меню раскрывается списком под шапкой, чтобы не прятать пункты за прокруткой вбок. */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink/90 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-8 lg:gap-8 lg:py-4">
          <a href={pageHref('profile', lang)} className="flex h-11 flex-none items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-accent shadow-[0_0_24px_rgba(61,245,208,0.35)]" />
            <span className="font-display text-[17px] font-extrabold">CS2 Form</span>
          </a>
          <nav aria-label={t.menu} className="hidden min-w-0 gap-1 lg:flex">
            {TABS.map(id => (
              <a key={id} href={pageHref(id, lang)} aria-current={navTab === id ? 'page' : undefined}
                className={`flex h-11 flex-none items-center whitespace-nowrap rounded-xl px-3 text-sm font-medium xl:px-3.5 ${
                  navTab === id ? 'bg-white/5 text-white' : 'text-soft hover:text-white'
                }`}>
                {t.tabs[id] ?? t.guides}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex flex-none items-center gap-2 sm:gap-3">
            <div className="hidden sm:block"><LangSwitch /></div>
            {token ? (
              <>
                <a href={pageHref('settings', lang)} aria-label={t.settings} title={t.settingsShort}
                  className="flex h-11 items-center gap-3 rounded-xl hover:text-accent">
                  <Avatar src={me?.avatar} size={36} />
                  <span className="hidden max-w-32 truncate text-sm font-semibold xl:inline">{name}</span>
                </a>
                {/* До 1280 px — только иконка: с аватаром и длинными пунктами меню (ru, de…) текст не помещается. */}
                <button type="button" onClick={logout} aria-label={t.logout} title={t.logout}
                  className="hidden h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-soft hover:text-white sm:flex xl:px-4">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 xl:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
                  </svg>
                  <span className="hidden xl:inline">{t.logout}</span>
                </button>
              </>
            ) : (
              <a href={pageHref('friends', lang)}
                className="flex h-11 items-center whitespace-nowrap rounded-xl bg-accent px-4 text-sm font-semibold text-[#06110E] sm:px-5">
                {t.login}
              </a>
            )}
            <button type="button" onClick={() => setMenuOpen(o => !o)}
              aria-label={t.menu} aria-expanded={menuOpen} aria-controls="mobile-menu"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-xl border border-white/10 text-soft hover:text-white lg:hidden">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-menu" aria-label={t.menu}
            className="grid grid-cols-2 gap-1 border-t border-white/5 px-4 pb-4 pt-2 sm:grid-cols-3 sm:px-8 lg:hidden">
            {TABS.map(id => (
              <a key={id} href={pageHref(id, lang)} aria-current={navTab === id ? 'page' : undefined}
                className={`flex h-12 items-center rounded-xl px-4 text-[15px] font-medium ${
                  navTab === id ? 'bg-white/5 text-white' : 'text-soft hover:bg-white/[0.03] hover:text-white'
                }`}>
                {t.tabs[id] ?? t.guides}
              </a>
            ))}
            {token && (
              <button type="button" onClick={logout}
                className="flex h-12 items-center rounded-xl px-4 text-left text-[15px] text-soft hover:text-white sm:hidden">
                {t.logout}
              </button>
            )}
            {canInstall && (
              <button type="button" onClick={install}
                className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-xl border border-accent/30 px-4 text-[15px] font-semibold text-accent sm:col-span-3">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" />
                </svg>
                {t.install}
              </button>
            )}
            {!canInstall && iosHint && (
              <p className="col-span-2 px-4 pt-1 text-sm text-muted sm:col-span-3">{t.installIos}</p>
            )}
            <div className="col-span-2 flex items-center pt-2 sm:hidden"><LangSwitch /></div>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-8 sm:pt-12">
        {/* key: другой ник в адресе — страница создаётся заново и сама загружает игрока. */}
        {/* Пока файл страницы грузится (доли секунды), показываем пустое место — без мигания «Загрузка…». */}
        <Suspense fallback={<div className="min-h-[50vh]" />}>
          {tab === 'profile' && <Profile key={route.nick ?? ''} nick={route.nick ?? ''} />}
          {tab === 'compare' && <Compare key={`${route.a}/${route.b}`} initialA={route.a} initialB={route.b} />}
          {tab === 'teams' && <Teams key={`${route.a}/${route.b}`} initialA={route.a} initialB={route.b} />}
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
        </Suspense>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/5 px-4 py-8 text-sm text-muted sm:px-8">
        <span>{t.footer}</span>
        <a href={pageHref('guides', lang)} className="inline-flex h-11 items-center hover:text-white">{t.guides}</a>
        <a href={pageHref('privacy', lang)} className="inline-flex h-11 items-center hover:text-white">{t.privacy}</a>
      </footer>
    </div>
  )
}
