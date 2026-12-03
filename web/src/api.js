// Понятные сообщения для ошибок, которые не зависят от страницы.
// 404 и остальные оставляем как есть: страницы сами проверяют текст (например, 'not found').
const STATUS_MESSAGES = {
  429: 'Слишком много запросов. Подожди минуту и попробуй снова.',
  502: 'FACEIT сейчас не отвечает. Попробуй чуть позже.',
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
    const err = new Error(STATUS_MESSAGES[res.status] || data.error || `Ошибка ${res.status}`)
    err.status = res.status
    throw err
  }
  return data
}

export const getJSON = url => request(url)
