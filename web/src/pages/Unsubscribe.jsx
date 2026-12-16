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
  uz: {
    loading: 'Obunadan chiqarilmoqda…',
    done: 'Tayyor, obunadan chiqding',
    doneText: "Haftalik xatlar endi kelmaydi. Ularni sozlamalarda qayta yoqishing mumkin.",
    failed: 'Havola ishlamadi',
    failedText: "Havola buzilganga o'xshaydi. Xatlarni akkaunt sozlamalarida o'chirishing mumkin.",
    settings: 'Sozlamalarni ochish',
  },
  uk: {
    loading: 'Відписую…',
    done: 'Готово, ти відписаний',
    doneText: 'Щотижневі листи більше не приходитимуть. Увімкнути їх знову можна в налаштуваннях.',
    failed: 'Посилання не спрацювало',
    failedText: 'Схоже, посилання пошкоджене. Вимкнути листи можна в налаштуваннях акаунта.',
    settings: 'Відкрити налаштування',
  },
  pt: {
    loading: 'Cancelando inscrição…',
    done: 'Pronto, inscrição cancelada',
    doneText: 'Você não vai mais receber os e-mails semanais. Dá pra ativar de novo nas configurações.',
    failed: 'O link não funcionou',
    failedText: 'Parece que o link está quebrado. Você pode desativar os e-mails nas configurações da conta.',
    settings: 'Abrir configurações',
  },
  es: {
    loading: 'Cancelando suscripción…',
    done: 'Listo, te has dado de baja',
    doneText: 'Ya no recibirás los correos semanales. Puedes volver a activarlos en los ajustes.',
    failed: 'El enlace no funcionó',
    failedText: 'Parece que el enlace está roto. Puedes desactivar los correos en los ajustes de tu cuenta.',
    settings: 'Abrir ajustes',
  },
  de: {
    loading: 'Wird abgemeldet…',
    done: 'Fertig, du bist abgemeldet',
    doneText: 'Du bekommst keine wöchentlichen E-Mails mehr. In den Einstellungen kannst du sie wieder einschalten.',
    failed: 'Der Link hat nicht funktioniert',
    failedText: 'Der Link scheint kaputt zu sein. Du kannst E-Mails in deinen Kontoeinstellungen ausschalten.',
    settings: 'Einstellungen öffnen',
  },
  pl: {
    loading: 'Wypisuję…',
    done: 'Gotowe, wypisano cię',
    doneText: 'Cotygodniowe maile nie będą już przychodzić. Możesz je z powrotem włączyć w ustawieniach.',
    failed: 'Link nie zadziałał',
    failedText: 'Wygląda na to, że link jest uszkodzony. Maile możesz wyłączyć w ustawieniach konta.',
    settings: 'Otwórz ustawienia',
  },
  tr: {
    loading: 'Abonelikten çıkarılıyor…',
    done: 'Tamam, abonelikten çıktın',
    doneText: 'Artık haftalık e-postalar gelmeyecek. Ayarlardan tekrar açabilirsin.',
    failed: 'Bağlantı çalışmadı',
    failedText: 'Bağlantı bozuk görünüyor. E-postaları hesap ayarlarından kapatabilirsin.',
    settings: 'Ayarları aç',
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
    <Card className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 sm:px-8 py-10 text-center">
      <h1 className={`font-display text-2xl font-extrabold ${ok ? '' : 'text-loss'}`}>{ok ? t.done : t.failed}</h1>
      <p className="text-soft">{ok ? t.doneText : t.failedText}</p>
      <a href={pageHref('settings')} className="inline-flex h-11 items-center text-sm font-semibold text-accent hover:underline">
        {t.settings}
      </a>
    </Card>
  )
}
