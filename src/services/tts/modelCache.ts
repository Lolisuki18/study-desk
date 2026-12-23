/**
 * Stores the model files for the library. Chromium can refuse a single 325 MB cache entry ("Unexpected internal error")
 * however much space is free, so each file is saved in parts. The entry under the file's own URL is written last:
 * if it exists, every part does.
 */
export const MODEL_CACHE = 'kokoro-model'
const PART = 32 * 1024 * 1024

const partUrl = (url: string, i: number) => `${url}?part=${i}`

export const modelCache = {
  async match(url: string): Promise<Response | undefined> {
    // the library also asks for local paths, which are never stored
    if (!url.startsWith('https:')) return undefined
    const cache = await caches.open(MODEL_CACHE)
    const index = await cache.match(url)
    if (!index) return undefined
    const parts = await Promise.all(Array.from({ length: Number(await index.text()) }, (_, i) => cache.match(partUrl(url, i))))
    if (parts.some((p) => !p)) return undefined
    const file = new Blob(await Promise.all(parts.map((p) => p!.blob())))
    return new Response(file, { headers: { 'Content-Length': String(file.size) } })
  },
  async put(url: string, response: Response): Promise<void> {
    const cache = await caches.open(MODEL_CACHE)
    const file = await response.blob()
    const count = Math.ceil(file.size / PART)
    for (let i = 0; i < count; i++) await cache.put(partUrl(url, i), new Response(file.slice(i * PART, (i + 1) * PART)))
    await cache.put(url, new Response(String(count)))
  },
}
