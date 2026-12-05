import { useEffect, useRef, useState } from 'react'
import { request } from '../api'
import { useT } from '../lang'
import { Card } from '../components/ui'
import { pageHref } from '../route'

const T = {
  ru: {
    loading: 'Отписываю…',
    done: 'Готово, ты отписан',
    doneText: 'Еженедельные письма больше не придут. Включить их снова можно в настройках.',
    failed: 'Ссылка не сработала',
    failedText: 'Похоже, ссылка повреждена. Выключить письма можно в настройках аккаунта.',
    settings: 'Открыть настройки',
  },
  en: {
    loading: 'Unsubscribing…',
    done: "Done, you're unsubscribed",
    doneText: "You won't get weekly emails anymore. You can turn them back on in settings.",
    failed: "The link didn't work",
    failedText: 'The link seems to be broken. You can turn emails off in your account settings.',
    settings: 'Open settings',
  },
}

// #unsubscribe/<код> — ссылка «Отписаться» из еженедельного письма. Вход не нужен.
export default function Unsubscribe({ token }) {
  const t = useT(T)
  const [state, setState] = useState('loading') // loading | done | failed
  // В режиме разработки (StrictMode) эффект запускается дважды — второй запрос не нужен.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    // Убираем код из адресной строки, чтобы он не остался в истории браузера.
    window.history.replaceState(null, '', window.location.pathname)
    request('/api/unsubscribe', { method: 'POST', body: { token } })
      .then(() => setState('done'))
      .catch(() => setState('failed'))
  }, [token])

  if (state === 'loading') {
    return <Card className="mx-auto max-w-md px-6 py-10 text-center text-muted">{t.loading}</Card>
  }
  const ok = state === 'done'
  return (
    <Card className="mx-auto flex max-w-md flex-col items-center gap-4 px-8 py-10 text-center">
      <h1 className={`font-display text-2xl font-extrabold ${ok ? '' : 'text-loss'}`}>{ok ? t.done : t.failed}</h1>
      <p className="text-soft">{ok ? t.doneText : t.failedText}</p>
      <a href={pageHref('settings')} className="inline-flex h-11 items-center text-sm font-semibold text-accent hover:underline">
        {t.settings}
      </a>
    </Card>
  )
}
