import { afterEach, expect, it, vi } from 'vitest'
import { PART, downloadInParts, modelCache, savedBytes } from './modelCache'

const URL_ = 'https://example.com/model.onnx'
afterEach(() => vi.unstubAllGlobals())

const fakeCaches = () => {
  const store = new Map<string, Response>()
  vi.stubGlobal('caches', { open: async () => ({ match: async (u: string) => store.get(u)?.clone(), put: async (u: string, r: Response) => void store.set(u, r) }) })
  return store
}

it('gives back a file larger than one part unchanged', async () => {
  const store = fakeCaches()
  const bytes = new Uint8Array(33 * 1024 * 1024)
  bytes[0] = 1
  bytes[bytes.length - 1] = 2
  await modelCache.put(URL_, new Response(bytes))
  expect(store.size).toBe(4) // three parts and the index
  const back = Buffer.from(await (await modelCache.match(URL_))!.arrayBuffer())
  expect(back.equals(bytes)).toBe(true)
})

it('treats a file with a missing part as not stored', async () => {
  const store = fakeCaches()
  await modelCache.put(URL_, new Response(new Uint8Array(10)))
  store.delete(`${URL_}?part=0`)
  expect(await modelCache.match(URL_)).toBeUndefined()
})

it('continues an interrupted download from the parts already saved', async () => {
  fakeCaches()
  const bytes = new Uint8Array(2 * PART + 5).fill(7)
  let online = 1 // how many requests succeed before the connection drops
  const ranges: string[] = []
  vi.stubGlobal('fetch', async (_: string, init: { headers: { Range: string } }) => {
    if (online-- <= 0) throw new TypeError('Failed to fetch')
    ranges.push(init.headers.Range)
    const [from, to] = init.headers.Range.match(/\d+/g)!.map(Number)
    return new Response(bytes.slice(from, to + 1), { status: 206 })
  })
  await expect(downloadInParts(URL_, bytes.length, () => {})).rejects.toThrow()
  expect(await savedBytes(URL_, bytes.length)).toBe(PART)
  expect(await modelCache.match(URL_)).toBeUndefined()

  online = 9
  const progress: number[] = []
  await downloadInParts(URL_, bytes.length, (n) => progress.push(n))
  expect(ranges).toHaveLength(3) // the first part was not fetched again
  expect(progress[0]).toBe(PART)
  expect(progress.at(-1)).toBe(bytes.length)
  expect((await (await modelCache.match(URL_))!.arrayBuffer()).byteLength).toBe(bytes.length)
})

it('does not save an answer that is not the requested part', async () => {
  const store = fakeCaches()
  vi.stubGlobal('fetch', async () => new Response('error page', { status: 200 }))
  await expect(downloadInParts(URL_, 10, () => {})).rejects.toThrow('HTTP 200')
  expect(store.size).toBe(0)
})
