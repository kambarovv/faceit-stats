import { useEffect, useState } from 'react'
import { getJSON } from './api'

const MIN_CHARS = 3
const DELAY = 350 // мс тишины после последней буквы, прежде чем спросить сервер

// Подсказки ников для строки query. enabled = false — не искать (поле закрыто или ник уже выбран).
// Debounce: каждый новый символ отменяет прошлый таймер, запрос уходит, только когда человек замер.
export function useSuggestions(query, enabled) {
  const [result, setResult] = useState({ q: '', players: [] })
  const q = query.trim()

  useEffect(() => {
    if (!enabled || q.length < MIN_CHARS) return
    let ignore = false
    const timer = setTimeout(() => {
      getJSON(`/api/search?q=${encodeURIComponent(q)}`)
        .then(d => { if (!ignore) setResult({ q, players: d.players }) })
        .catch(() => { if (!ignore) setResult({ q, players: [] }) }) // подсказки не важны — молча
    }, DELAY)
    return () => { ignore = true; clearTimeout(timer) }
  }, [q, enabled])

  // Показываем только подсказки для текущего текста, а не для того, что было раньше.
  return enabled && result.q === q ? result.players : []
}
