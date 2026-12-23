import { afterEach, expect, it, vi } from 'vitest'
import { modelCache } from './modelCache'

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
  expect(store.size).toBe(3) // two parts and the index
  const back = Buffer.from(await (await modelCache.match(URL_))!.arrayBuffer())
  expect(back.equals(bytes)).toBe(true)
})

it('treats a file with a missing part as not stored', async () => {
  const store = fakeCaches()
  await modelCache.put(URL_, new Response(new Uint8Array(10)))
  store.delete(`${URL_}?part=0`)
  expect(await modelCache.match(URL_)).toBeUndefined()
})
