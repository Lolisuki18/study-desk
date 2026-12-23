/**
 * Stores the model files for the library. Chromium can refuse a single 325 MB cache entry ("Unexpected internal error")
 * however much space is free, so each file is saved in parts. The entry under the file's own URL is written last:
 * if it exists, every part does.
 */
export const MODEL_CACHE = 'kokoro-model'
export const PART = 16 * 1024 * 1024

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

const partSize = (total: number, i: number) => Math.min(PART, total - i * PART)

/** Bytes of an unfinished download that are already saved. */
export async function savedBytes(url: string, total: number): Promise<number> {
  const cache = await caches.open(MODEL_CACHE)
  let saved = 0
  for (let i = 0; i * PART < total; i++) {
    const size = (await (await cache.match(partUrl(url, i)))?.blob())?.size
    if (size === partSize(total, i)) saved += size
  }
  return saved
}

/** Download a file part by part. Parts saved by an earlier, interrupted attempt are kept, so it continues where it stopped. */
export async function downloadInParts(url: string, total: number, onProgress: (loaded: number) => void): Promise<void> {
  if (await modelCache.match(url)) return
  const cache = await caches.open(MODEL_CACHE)
  const count = Math.ceil(total / PART)
  let loaded = await savedBytes(url, total)
  onProgress(loaded)
  for (let i = 0; i < count; i++) {
    const size = partSize(total, i)
    if ((await (await cache.match(partUrl(url, i)))?.blob())?.size === size) continue
    const start = i * PART
    const res = await fetch(url, { headers: { Range: `bytes=${start}-${start + size - 1}` } })
    // anything but the exact range (an error page, the whole file) must not be saved as a part
    if (res.status !== 206 || !res.body) throw new Error(`Máy chủ không trả về phần cần tải (HTTP ${res.status}).`)
    const chunks: Uint8Array[] = []
    let got = 0
    const reader = res.body.getReader()
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      chunks.push(r.value)
      got += r.value.length
      onProgress(loaded + got)
    }
    if (got !== size) throw new Error('Phần tải về bị thiếu dữ liệu.')
    await cache.put(partUrl(url, i), new Response(new Blob(chunks)))
    loaded += size
  }
  await cache.put(url, new Response(String(count)))
}
