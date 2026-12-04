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
    const m = STATUS_MESSAGES[detectLang()]
    const err = new Error(m[res.status] || data.error || m.other(res.status))
    err.status = res.status
    throw err
  }
  return data
}

export const getJSON = url => request(url)
