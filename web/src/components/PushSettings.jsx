import { useEffect, useState } from 'react'
import { useAuth } from '../useAuth'
import { useT } from '../lang'
import { getJSON } from '../api'
import { Card } from './ui'

// Push-уведомления на этом устройстве (телефон, компьютер).
// Как это работает: браузер выдаёт «подписку» (адрес своего сервиса уведомлений + ключи),
// мы отправляем её на сервер, а сервер раз в час проверяет события и шлёт уведомления туда.
// Показ уведомления и переход по нажатию — в public/sw.js.

const T = {
  ru: {
    title: 'Уведомления',
    text: 'На этот телефон или компьютер, даже когда сайт закрыт:',
    items: ['друг обогнал тебя по ELO (или ты его)', 'ты достиг цели по ELO', 'итоги недели — по понедельникам'],
    label: 'Включить уведомления на этом устройстве',
    on: 'Готово: уведомления включены',
    off: 'Уведомления выключены',
    test: 'Прислать проверочное',
    testSent: 'Отправили — уведомление появится через пару секунд',
    testNone: 'Не удалось отправить. Выключи и снова включи уведомления',
    denied: 'Уведомления запрещены в настройках браузера для cs2form.com. Разреши их там и обнови страницу.',
    unsupported: 'Этот браузер не умеет получать уведомления.',
    ios: 'На iPhone уведомления работают только в установленном приложении: «Поделиться» → «На экран «Домой»», затем открой CS2 Form с иконки.',
    needNick: 'Сначала укажи свой ник FACEIT выше: без него не с чем сравнивать.',
    friendsHint: 'Друзей добавляй на странице «Друзья».',
  },
  en: {
    title: 'Notifications',
    text: 'On this phone or computer, even when the site is closed:',
    items: ['a friend passes you in ELO (or you pass them)', 'you reach your ELO goal', 'your week in review, on Mondays'],
    label: 'Turn on notifications on this device',
    on: 'Done: notifications are on',
    off: 'Notifications are off',
    test: 'Send a test notification',
    testSent: 'Sent — it will show up in a couple of seconds',
    testNone: 'Could not send. Turn notifications off and on again',
    denied: 'Notifications are blocked for cs2form.com in your browser settings. Allow them there and reload the page.',
    unsupported: 'This browser cannot receive notifications.',
    ios: 'On iPhone, notifications only work in the installed app: Share → Add to Home Screen, then open CS2 Form from the icon.',
    needNick: 'Add your FACEIT nickname above first: there is nothing to compare without it.',
    friendsHint: 'Add friends on the Friends page.',
  },
  uz: {
    title: 'Bildirishnomalar',
    text: "Shu telefon yoki kompyuterga, sayt yopiq bo'lsa ham:",
    items: ["do'stingiz ELO bo'yicha sizdan o'tdi (yoki siz undan)", 'ELO maqsadingizga yetdingiz', 'hafta yakunlari — har dushanba'],
    label: 'Shu qurilmada bildirishnomalarni yoqish',
    on: 'Tayyor: bildirishnomalar yoqildi',
    off: "Bildirishnomalar o'chirilgan",
    test: 'Sinov bildirishnomasini yuborish',
    testSent: 'Yuborildi — bir-ikki soniyada paydo bo‘ladi',
    testNone: "Yuborib bo'lmadi. Bildirishnomalarni o'chirib, qayta yoqing",
    denied: "Brauzer sozlamalarida cs2form.com uchun bildirishnomalar taqiqlangan. U yerda ruxsat bering va sahifani yangilang.",
    unsupported: 'Bu brauzer bildirishnomalarni qabul qila olmaydi.',
    ios: "iPhone'da bildirishnomalar faqat o'rnatilgan ilovada ishlaydi: «Ulashish» → «Uy ekraniga», so'ng CS2 Form'ni belgidan oching.",
    needNick: "Avval yuqorida FACEIT nikingizni kiriting: usiz solishtiradigan narsa yo'q.",
    friendsHint: "Do'stlarni «Do'stlar» sahifasida qo'shing.",
  },
  uk: {
    title: 'Сповіщення',
    text: "На цей телефон чи комп'ютер, навіть коли сайт закрито:",
    items: ['друг обігнав тебе за ELO (або ти його)', 'ти досяг цілі за ELO', 'підсумки тижня — щопонеділка'],
    label: 'Увімкнути сповіщення на цьому пристрої',
    on: 'Готово: сповіщення увімкнено',
    off: 'Сповіщення вимкнено',
    test: 'Надіслати перевірочне',
    testSent: 'Надіслали — сповіщення з’явиться за кілька секунд',
    testNone: 'Не вдалося надіслати. Вимкни й знову увімкни сповіщення',
    denied: 'Сповіщення заборонені в налаштуваннях браузера для cs2form.com. Дозволь їх там і онови сторінку.',
    unsupported: 'Цей браузер не вміє отримувати сповіщення.',
    ios: 'На iPhone сповіщення працюють лише у встановленому застосунку: «Поділитися» → «На початковий екран», потім відкрий CS2 Form з іконки.',
    needNick: 'Спочатку вкажи свій нік FACEIT вище: без нього немає з чим порівнювати.',
    friendsHint: 'Друзів додавай на сторінці «Друзі».',
  },
  pt: {
    title: 'Notificações',
    text: 'Neste celular ou computador, mesmo com o site fechado:',
    items: ['um amigo passou você em ELO (ou você passou ele)', 'você alcançou sua meta de ELO', 'resumo da semana, às segundas'],
    label: 'Ativar notificações neste dispositivo',
    on: 'Pronto: notificações ativadas',
    off: 'Notificações desativadas',
    test: 'Enviar notificação de teste',
    testSent: 'Enviada — aparece em alguns segundos',
    testNone: 'Não deu para enviar. Desative e ative as notificações de novo',
    denied: 'As notificações estão bloqueadas para cs2form.com nas configurações do navegador. Permita lá e recarregue a página.',
    unsupported: 'Este navegador não recebe notificações.',
    ios: 'No iPhone, as notificações só funcionam no app instalado: Compartilhar → Adicionar à Tela de Início, depois abra o CS2 Form pelo ícone.',
    needNick: 'Primeiro informe seu nick da FACEIT acima: sem ele não há com o que comparar.',
    friendsHint: 'Adicione amigos na página Amigos.',
  },
  es: {
    title: 'Notificaciones',
    text: 'En este móvil u ordenador, incluso con la web cerrada:',
    items: ['un amigo te supera en ELO (o tú a él)', 'alcanzas tu meta de ELO', 'resumen de la semana, los lunes'],
    label: 'Activar notificaciones en este dispositivo',
    on: 'Listo: notificaciones activadas',
    off: 'Notificaciones desactivadas',
    test: 'Enviar notificación de prueba',
    testSent: 'Enviada: aparecerá en un par de segundos',
    testNone: 'No se pudo enviar. Desactiva y vuelve a activar las notificaciones',
    denied: 'Las notificaciones de cs2form.com están bloqueadas en los ajustes del navegador. Permítelas ahí y recarga la página.',
    unsupported: 'Este navegador no puede recibir notificaciones.',
    ios: 'En iPhone, las notificaciones solo funcionan en la app instalada: Compartir → Añadir a pantalla de inicio, y abre CS2 Form desde el icono.',
    needNick: 'Primero indica tu nick de FACEIT arriba: sin él no hay con qué comparar.',
    friendsHint: 'Añade amigos en la página Amigos.',
  },
  de: {
    title: 'Benachrichtigungen',
    text: 'Auf dieses Handy oder diesen Computer, auch wenn die Seite geschlossen ist:',
    items: ['ein Freund überholt dich bei der ELO (oder du ihn)', 'du erreichst dein ELO-Ziel', 'dein Wochenrückblick, montags'],
    label: 'Benachrichtigungen auf diesem Gerät einschalten',
    on: 'Fertig: Benachrichtigungen sind an',
    off: 'Benachrichtigungen sind aus',
    test: 'Testbenachrichtigung senden',
    testSent: 'Gesendet – sie erscheint in ein paar Sekunden',
    testNone: 'Senden fehlgeschlagen. Schalte Benachrichtigungen aus und wieder ein',
    denied: 'Benachrichtigungen für cs2form.com sind in den Browsereinstellungen blockiert. Erlaube sie dort und lade die Seite neu.',
    unsupported: 'Dieser Browser kann keine Benachrichtigungen empfangen.',
    ios: 'Auf dem iPhone funktionieren Benachrichtigungen nur in der installierten App: Teilen → Zum Home-Bildschirm, dann CS2 Form über das Symbol öffnen.',
    needNick: 'Trag oben zuerst deinen FACEIT-Nick ein: ohne ihn gibt es nichts zu vergleichen.',
    friendsHint: 'Freunde fügst du auf der Seite „Freunde“ hinzu.',
  },
  pl: {
    title: 'Powiadomienia',
    text: 'Na ten telefon lub komputer, nawet gdy strona jest zamknięta:',
    items: ['znajomy wyprzedził cię w ELO (albo ty jego)', 'osiągnąłeś cel ELO', 'podsumowanie tygodnia, w poniedziałki'],
    label: 'Włącz powiadomienia na tym urządzeniu',
    on: 'Gotowe: powiadomienia włączone',
    off: 'Powiadomienia wyłączone',
    test: 'Wyślij powiadomienie testowe',
    testSent: 'Wysłane — pojawi się za kilka sekund',
    testNone: 'Nie udało się wysłać. Wyłącz i ponownie włącz powiadomienia',
    denied: 'Powiadomienia dla cs2form.com są zablokowane w ustawieniach przeglądarki. Zezwól na nie tam i odśwież stronę.',
    unsupported: 'Ta przeglądarka nie obsługuje powiadomień.',
    ios: 'Na iPhonie powiadomienia działają tylko w zainstalowanej aplikacji: Udostępnij → Do ekranu początkowego, potem otwórz CS2 Form z ikony.',
    needNick: 'Najpierw podaj wyżej swój nick FACEIT: bez niego nie ma z czym porównywać.',
    friendsHint: 'Znajomych dodasz na stronie „Znajomi”.',
  },
  tr: {
    title: 'Bildirimler',
    text: 'Bu telefona veya bilgisayara, site kapalıyken bile:',
    items: ['bir arkadaşın ELO’da seni geçti (ya da sen onu)', 'ELO hedefine ulaştın', 'haftanın özeti, pazartesileri'],
    label: 'Bu cihazda bildirimleri aç',
    on: 'Tamam: bildirimler açık',
    off: 'Bildirimler kapalı',
    test: 'Deneme bildirimi gönder',
    testSent: 'Gönderildi — birkaç saniye içinde görünecek',
    testNone: 'Gönderilemedi. Bildirimleri kapatıp yeniden aç',
    denied: 'Tarayıcı ayarlarında cs2form.com için bildirimler engelli. Oradan izin ver ve sayfayı yenile.',
    unsupported: 'Bu tarayıcı bildirim alamıyor.',
    ios: 'iPhone’da bildirimler yalnızca yüklü uygulamada çalışır: Paylaş → Ana Ekrana Ekle, sonra CS2 Form’u simgeden aç.',
    needNick: 'Önce yukarıya FACEIT nickini yaz: o olmadan karşılaştıracak bir şey yok.',
    friendsHint: 'Arkadaşlarını Arkadaşlar sayfasından ekle.',
  },
}

// Открытый ключ сервера приходит в base64url, а браузеру нужен массив байт.
function keyBytes(base64url) {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

const supported = typeof window !== 'undefined' &&
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

export default function PushSettings() {
  const { me, authed } = useAuth()
  const t = useT(T)
  const [key, setKey] = useState(null) // null — ещё не знаем; '' — на сервере выключено
  const [reg, setReg] = useState(null) // service worker; null — нет (например, режим разработки)
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    let alive = true
    getJSON('/api/push/key')
      .then(d => { if (alive) setKey(d.enabled ? d.key : '') })
      .catch(() => { if (alive) setKey('') })
    if (supported) {
      navigator.serviceWorker.getRegistration().then(async r => {
        if (!alive || !r) return
        setReg(r)
        const sub = await r.pushManager.getSubscription()
        if (alive) setOn(Boolean(sub))
      })
    }
    return () => { alive = false }
  }, [])

  if (!key) return null // ещё грузим или на сервере уведомления выключены — раздел не показываем

  const hasNick = Boolean(me?.faceit_nickname)
  const denied = supported && Notification.permission === 'denied'
  let blocker = null
  if (!supported || !reg) blocker = isIos ? t.ios : t.unsupported
  else if (denied) blocker = t.denied
  else if (!hasNick) blocker = t.needNick

  async function enable() {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') throw new Error(t.denied)
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) })
    try {
      await authed('/api/push/subscribe', { method: 'POST', body: sub.toJSON() })
    } catch (err) {
      await sub.unsubscribe().catch(() => {}) // сервер не сохранил — не оставляем «пустую» подписку
      throw err
    }
  }

  async function disable() {
    const sub = await reg.pushManager.getSubscription()
    if (!sub) return
    await authed('/api/push/subscribe', { method: 'DELETE', body: { endpoint: sub.endpoint } }).catch(() => {})
    await sub.unsubscribe()
  }

  async function toggle(next) {
    setBusy(true)
    setMsg(null)
    try {
      if (next) await enable()
      else await disable()
      setOn(next)
      setMsg({ ok: true, text: next ? t.on : t.off })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  }

  async function sendTest() {
    setBusy(true)
    setMsg(null)
    try {
      const out = await authed('/api/push/test', { method: 'POST' })
      setMsg(out.sent > 0 ? { ok: true, text: t.testSent } : { ok: false, text: t.testNone })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-7">
      <h2 className="font-display text-xl font-bold">{t.title}</h2>
      <div className="text-sm text-muted">
        <p>{t.text}</p>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
          {t.items.map(item => <li key={item}>{item}</li>)}
        </ul>
        <p className="mt-2">{t.friendsHint}</p>
      </div>
      {blocker && !on ? (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-soft">{blocker}</p>
      ) : (
        <>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input type="checkbox" checked={on} disabled={busy}
              onChange={e => toggle(e.target.checked)}
              className="h-5 w-5 flex-none cursor-pointer accent-[#3DF5D0]" />
            {t.label}
          </label>
          {on && (
            <button type="button" onClick={sendTest} disabled={busy}
              className="h-11 self-start rounded-xl border border-white/10 px-5 text-[15px] text-soft hover:text-white disabled:opacity-60">
              {t.test}
            </button>
          )}
        </>
      )}
      {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-accent' : 'text-loss'}`}>{msg.text}</p>}
    </Card>
  )
}
