// Service worker CS2 Form — нужен, чтобы сайт можно было установить как приложение
// и чтобы показывать push-уведомления (в конце файла).
// Данные (API) и страницы НЕ кэшируем: статистика всегда свежая.
//  - /assets/* — файлы с хешем в имени, не меняются: берём из кэша (быстрый запуск приложения);
//  - переход на страницу без интернета — показываем offline.html.
const CACHE = 'cs2form-v2'
const OFFLINE = '/offline.html'

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll([OFFLINE, '/icon-192.png'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  // Старые версии кэша удаляем.
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)))
    return
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE).then(async cache => {
        const hit = await cache.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok) cache.put(req, res.clone())
        return res
      }),
    )
  }
  // Всё остальное (API, картинки) — как обычно, без service worker.
})

// Push-уведомление от сервера (internal/push): {title, body, url, tag}.
self.addEventListener('push', event => {
  let data
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data?.text() }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'CS2 Form', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.tag || undefined, // то же tag — заменяет прежнее уведомление
      data: { url: data.url || '/' },
    }),
  )
})

// Нажали на уведомление: открываем нужную страницу (если сайт уже открыт — в той же вкладке).
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin)
  if (target.origin !== self.location.origin) return // только наш сайт
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const tab of tabs) {
      if (new URL(tab.url).origin === self.location.origin && 'navigate' in tab) {
        await tab.focus()
        return tab.navigate(target.href)
      }
    }
    return self.clients.openWindow(target.href)
  })())
})
