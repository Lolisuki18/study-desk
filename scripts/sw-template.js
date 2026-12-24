// Service worker template. `vite build` fills in the cache version and the list of built files
// (see the `serviceWorker` plugin in vite.config.ts) and writes the result to dist/sw.js.
const CACHE = 'psh-__VERSION__'
const ASSETS = '__ASSETS__'
// Files of the optional Kokoro voice and Whisper speech to text: kept on first use, in a cache that survives app updates.
const VOICE_CACHE = 'kokoro-app'
const VOICE_FILES = '__VOICE_FILES__'.map((f) => new URL(f, self.location.href).href)
// Match by URL only. <script crossorigin> / <link crossorigin> requests carry different headers than the
// precache requests, and a server "Vary" header would otherwise make them miss the cache when offline.
const MATCH = { ignoreVary: true }

// Precache the whole app so it opens with no network at all.
// Files under assets/ carry a content hash in their name and never change, so an older version's copy is reused
// instead of being downloaded again: an update then only fetches what really changed (the question banks, the
// biggest file, stay put unless the questions change).
const HASHED = /\/assets\/.+-[\w-]{8}\.\w+$/
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const older = (await caches.keys()).filter((k) => k.startsWith('psh-') && k !== CACHE)
      await Promise.all(
        ASSETS.map(async (url) => {
          if (HASHED.test(url)) {
            for (const name of older) {
              const hit = await (await caches.open(name)).match(url, MATCH)
              if (hit) return cache.put(url, hit)
            }
          }
          return cache.add(url)
        }),
      )
      await self.skipWaiting()
    })(),
  )
})

// Drop caches of older builds.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('psh-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => caches.open(VOICE_CACHE))
      .then(async (cache) => {
        for (const req of await cache.keys()) if (!VOICE_FILES.includes(req.url)) await cache.delete(req)
      })
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // The page itself: network first, so a new build is picked up as soon as you are online.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./index.html', MATCH).then((hit) => hit ?? Response.error())))
    return
  }
  // Built files have content hashes in their names: cache first is safe.
  event.respondWith(caches.match(req.url, MATCH).then((hit) => hit ?? (VOICE_FILES.includes(req.url) ? fetchVoiceFile(req) : fetch(req))))
})

async function fetchVoiceFile(req) {
  const res = await fetch(req)
  // a full disk must not stop the voice from working while online
  if (res.ok) await caches.open(VOICE_CACHE).then((c) => c.put(req.url, res.clone())).catch(() => {})
  return res
}
