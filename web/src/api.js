import { detectLang } from './lang'

// Понятные сообщения для ошибок, которые не зависят от страницы.
// 404 и остальные оставляем как есть: страницы сами проверяют текст (например, 'not found').
// detectLang() — текущий язык сайта (переключатель сохраняет его в localStorage).
const STATUS_MESSAGES = {
  ru: {
    429: 'Слишком много запросов. Подожди минуту и попробуй снова.',
    502: 'FACEIT сейчас не отвечает. Попробуй чуть позже.',
    other: status => `Ошибка ${status}`,
  },
  en: {
    429: 'Too many requests. Wait a minute and try again.',
    502: 'FACEIT is not responding right now. Try again a bit later.',
    other: status => `Error ${status}`,
  },
  uz: {
    429: "Juda ko'p so'rov. Bir daqiqa kutib, qaytadan urinib ko'r.",
    502: "FACEIT hozir javob bermayapti. Birozdan keyin urinib ko'r.",
    other: status => `Xato ${status}`,
  },
  uk: {
    429: 'Забагато запитів. Зачекай хвилину й спробуй знову.',
    502: 'FACEIT зараз не відповідає. Спробуй трохи пізніше.',
    other: status => `Помилка ${status}`,
  },
  pt: {
    429: 'Muitas requisições. Espera um minuto e tenta de novo.',
    502: 'O FACEIT não está respondendo agora. Tenta de novo daqui a pouco.',
    other: status => `Erro ${status}`,
  },
  es: {
    429: 'Demasiadas peticiones. Espera un minuto y vuelve a intentarlo.',
    502: 'FACEIT no responde ahora mismo. Inténtalo un poco más tarde.',
    other: status => `Error ${status}`,
  },
  de: {
    429: 'Zu viele Anfragen. Warte eine Minute und versuch es nochmal.',
    502: 'FACEIT antwortet gerade nicht. Versuch es etwas später nochmal.',
    other: status => `Fehler ${status}`,
  },
  pl: {
    429: 'Za dużo zapytań. Poczekaj minutę i spróbuj ponownie.',
    502: 'FACEIT teraz nie odpowiada. Spróbuj trochę później.',
    other: status => `Błąd ${status}`,
  },
  tr: {
    429: 'Çok fazla istek. Bir dakika bekle ve tekrar dene.',
    502: 'FACEIT şu anda yanıt vermiyor. Biraz sonra tekrar dene.',
    other: status => `Hata ${status}`,
  },
}

export async function request(url, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const m = STATUS_MESSAGES[detectLang()] ?? STATUS_MESSAGES.en
    const err = new Error(m[res.status] || data.error || m.other(res.status))
    err.status = res.status
    err.body = data // всё тело ответа: например, /api/teams в 404 говорит, какой ник не найден
    throw err
  }
  return data
}

export const getJSON = url => request(url)
