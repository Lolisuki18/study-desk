// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { WorkerRequest } from './protocol'

/** Stands in for the model: answers every sentence, or fails on the one that contains "boom". */
class FakeWorker {
  static spoken: string[] = []
  onmessage: (e: { data: unknown }) => void = () => {}
  onerror = () => {}
  terminate() {}
  postMessage(m: WorkerRequest) {
    queueMicrotask(() => {
      if (m.type === 'load') this.onmessage({ data: { type: 'ready' } })
      if (m.type !== 'speak') return
      FakeWorker.spoken.push(m.text)
      this.onmessage({ data: m.text.includes('boom') ? { type: 'error', id: m.id, message: 'x' } : { type: 'audio', id: m.id, samples: new Float32Array(1), rate: 24000 } })
    })
  }
}

let nodes: { onended?: () => void; start(): void; stop(): void }[]
let cached: boolean

beforeEach(() => {
  vi.resetModules()
  FakeWorker.spoken = []
  nodes = []
  cached = true
  localStorage.setItem('psh.kokoro', '1')
  vi.stubGlobal('Worker', FakeWorker)
  vi.doMock('./modelCache', () => ({ MODEL_CACHE: 'm', modelCache: { match: async () => (cached ? {} : undefined) } }))
  vi.doMock('../../utils/sound', () => ({
    getAudioContext: () => ({
      createBuffer: () => ({ getChannelData: () => new Float32Array(1) }),
      createBufferSource: () => {
        const node: (typeof nodes)[0] & { connect(): void } = { connect() {}, start() {}, stop: () => node.onended?.() }
        nodes.push(node)
        return node
      },
    }),
  }))
})
afterEach(() => vi.unstubAllGlobals())

const ready = async () => {
  const k = await import('./kokoro')
  await k.warmUpKokoro()
  expect(k.kokoroReady()).toBe(true)
  return k
}

it('plays the sentences in order and reports the end once', async () => {
  const k = await ready()
  const onEnd = vi.fn()
  void k.speakKokoro('One here. Two here.', { accent: 'US', rate: 1, onEnd }, vi.fn())
  await vi.waitFor(() => expect(nodes).toHaveLength(1))
  nodes[0].onended!()
  await vi.waitFor(() => expect(nodes).toHaveLength(2))
  expect(onEnd).not.toHaveBeenCalled()
  nodes[1].onended!()
  await vi.waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1))
  expect(FakeWorker.spoken).toEqual(['One here.', 'Two here.'])
  expect(k.kokoroSpeaking()).toBe(false)
})

it('stops at once and plays nothing more', async () => {
  const k = await ready()
  const onEnd = vi.fn()
  void k.speakKokoro('One here. Two here.', { accent: 'UK', rate: 1, onEnd }, vi.fn())
  await vi.waitFor(() => expect(nodes).toHaveLength(1))
  k.stopKokoro()
  await new Promise((r) => setTimeout(r, 20))
  expect(onEnd).toHaveBeenCalledTimes(1)
  expect(nodes).toHaveLength(1)
})

it('hands the unread text to the browser voice when the model fails', async () => {
  const k = await ready()
  const fallback = vi.fn()
  void k.speakKokoro('One here. Then boom. Last one.', { accent: 'US', rate: 1 }, fallback)
  await vi.waitFor(() => expect(nodes).toHaveLength(1))
  nodes[0].onended!()
  await vi.waitFor(() => expect(fallback).toHaveBeenCalledWith('Then boom. Last one.'))
  expect(k.kokoroReady()).toBe(false)
})

it('never downloads again on its own when the browser dropped the model', async () => {
  cached = false
  const k = await import('./kokoro')
  await k.warmUpKokoro()
  expect(k.kokoroReady()).toBe(false)
  expect(localStorage.getItem('psh.kokoro')).toBeNull()
})
