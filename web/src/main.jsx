import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth.jsx'
import { LangProvider } from './LangProvider.jsx'
import { savedLang } from './lang'
import { langFromPath, legacyHashPath, switchLangPath, withLang } from './route'

// До первой отрисовки поправляем адрес (replaceState — без перезагрузки и без записи в историю):
// 1) старые ссылки вида /#player/aeng1 → /player/aeng1;
// 2) человек выбирал язык переключателем — открываем его версию. Роботы поисковиков
//    ничего не сохраняли, поэтому видят ровно ту версию, на которую ведёт ссылка.
const legacy = legacyHashPath()
if (legacy) window.history.replaceState(null, '', withLang(legacy))
const saved = savedLang()
// Статьи — только на русском: их открываем как есть.
const isGuide = window.location.pathname.startsWith('/guides')
if (saved && saved !== langFromPath() && !isGuide) window.history.replaceState(null, '', switchLangPath(window.location, saved))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LangProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </LangProvider>
  </StrictMode>,
)
