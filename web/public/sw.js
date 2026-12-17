// Service worker CS2 Form — нужен, чтобы сайт можно было установить как приложение.
// Данные (API) и страницы НЕ кэшируем: статистика всегда свежая.
//  - /assets/* — файлы с хешем в имени, не меняются: берём из кэша (быстрый запуск приложения);
//  - переход на страницу без интернета — показываем offline.html.
const CACHE = 'cs2form-v1'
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
