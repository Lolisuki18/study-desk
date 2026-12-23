import { useSyncExternalStore } from 'react'
import { getAudioContext } from '../../utils/sound'
import { MODEL_CACHE, modelCache } from './modelCache'
import { MODEL_BYTES, MODEL_URL, VOICE, type WorkerReply, type WorkerRequest } from './protocol'

/**
 * Optional English voice: the Kokoro model, downloaded once on the learner's request and then run on this device.
 * `utils/speech.ts` uses it when it is ready and the browser's own voice otherwise.
 */
export interface KokoroState {
  status: 'none' | 'downloading' | 'installed'
  /** download progress, 0-100 */
  pct: number
  error?: string
}

const FLAG = 'psh.kokoro'
/** The model, the voices (stored by kokoro-js), and the worker script + WebAssembly (stored by the service worker). */
const CACHES = [MODEL_CACHE, 'kokoro-voices', 'kokoro-app']

const readFlag = () => {
  try {
    return localStorage.getItem(FLAG) === '1'
  } catch {
    return false
  }
}
const writeFlag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(FLAG, '1')
    else localStorage.removeItem(FLAG)
  } catch {
    /* ignore */
  }
}

let state: KokoroState = { status: readFlag() ? 'installed' : 'none', pct: 0 }
const listeners = new Set<() => void>()
const set = (s: KokoroState) => {
  state = s
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useKokoro = () => useSyncExternalStore(subscribe, () => state)

export async function kokoroSupported(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu
    return typeof Worker !== 'undefined' && 'caches' in window && !!(await gpu?.requestAdapter())
  } catch {
    return false
  }
}

const modelCached = async () => !!(await modelCache.match(MODEL_URL))

// --- worker ---------------------------------------------------------------------------------------

type Clip = { samples: Float32Array; rate: number }
let worker: Worker | undefined
let loading: Promise<void> | undefined
let ready = false
let lastId = 0
const pending = new Map<number, { resolve: (c: Clip) => void; reject: (e: Error) => void }>()

const send = (m: WorkerRequest) => worker?.postMessage(m)

function shutDown() {
  worker?.terminate()
  worker = undefined
  ready = false
  pending.clear()
}

/** Start the model once per page. A failed start is remembered, so the page does not retry on every word. */
function start(): Promise<void> {
  loading ??= new Promise<void>((resolve, reject) => {
    const w = new Worker(new URL('./kokoro.worker.ts', import.meta.url), { type: 'module' })
    worker = w
    const fail = (e: Error) => {
      const waiting = [...pending.values()]
      shutDown()
      waiting.forEach((p) => p.reject(e))
      reject(e)
    }
    w.onerror = (e) => fail(new Error(e.message || 'Không khởi động được giọng đọc.'))
    w.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
      if (data.type === 'progress') {
        const pct = Math.min(100, Math.floor((data.loaded / MODEL_BYTES) * 100))
        if (state.status === 'downloading' && pct !== state.pct) set({ ...state, pct })
      } else if (data.type === 'ready') {
        ready = true
        resolve()
      } else if (data.type === 'audio') {
        pending.get(data.id)?.resolve(data)
        pending.delete(data.id)
      } else fail(new Error(data.message))
    }
    send({ type: 'load' })
  })
  return loading
}

/** Load an already downloaded model into memory. Never downloads: if the browser dropped the file, the voice is off again. */
export async function warmUpKokoro(): Promise<void> {
  if (state.status !== 'installed' || ready) return
  try {
    if (!loading && !(await modelCached())) {
      writeFlag(false)
      set({ status: 'none', pct: 0 })
      return
    }
    await start()
  } catch (e) {
    console.warn('Kokoro voice unavailable, using the browser voice', e)
  }
}

export async function downloadKokoro(): Promise<boolean> {
  if (state.status !== 'none') return false
  set({ status: 'downloading', pct: 0 })
  loading = undefined
  try {
    await start()
    if (!(await modelCached())) throw new Error('Trình duyệt không lưu được model, có thể do thiếu dung lượng.')
    writeFlag(true)
    set({ status: 'installed', pct: 100 })
    return true
  } catch (e) {
    shutDown()
    void caches.delete(MODEL_CACHE).catch(() => {}) // do not leave a half-saved model taking up space
    set({ status: 'none', pct: 0, error: (e as Error).message })
    return false
  }
}

/** Delete the downloaded files; also cancels a download that is still running. */
export async function removeKokoro(): Promise<void> {
  stopKokoro()
  shutDown()
  loading = undefined
  writeFlag(false)
  set({ status: 'none', pct: 0 })
  await Promise.all(CACHES.map((name) => caches.delete(name)))
}

// --- speaking -------------------------------------------------------------------------------------

export const kokoroReady = () => ready

/** One clip per sentence: the first one plays while the next is being generated. */
export function splitSentences(text: string): string[] {
  return [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)].map((s) => s.segment.trim()).filter(Boolean)
}

let turn = 0
let onDone: (() => void) | undefined
let source: AudioBufferSourceNode | undefined

export const kokoroSpeaking = () => !!onDone

export function stopKokoro() {
  turn++
  if (lastId) send({ type: 'cancel', id: lastId })
  pending.clear()
  source?.stop()
  source = undefined
  const done = onDone
  onDone = undefined
  done?.()
}

const synth = (text: string, accent: 'US' | 'UK', speed: number) => {
  const clip = new Promise<Clip>((resolve, reject) => {
    if (!worker) return reject(new Error('Kokoro is not running'))
    pending.set(++lastId, { resolve, reject })
    send({ type: 'speak', id: lastId, text, voice: VOICE[accent], speed })
  })
  clip.catch(() => {}) // a clip prepared ahead may fail before anyone waits for it
  return clip
}

function play({ samples, rate }: Clip): Promise<void> {
  const ctx = getAudioContext()
  if (!ctx) throw new Error('No audio output')
  const buffer = ctx.createBuffer(1, samples.length, rate)
  buffer.getChannelData(0).set(samples)
  const node = ctx.createBufferSource()
  node.buffer = buffer
  node.connect(ctx.destination)
  source = node
  return new Promise((resolve) => {
    node.onended = () => resolve()
    node.start()
  })
}

/** Speak with Kokoro. `fallback` gets whatever text is left if the model fails midway. */
export async function speakKokoro(
  text: string,
  { accent, rate, onEnd }: { accent: 'US' | 'UK'; rate: number; onEnd?: () => void },
  fallback: (rest: string) => void,
): Promise<void> {
  stopKokoro()
  const mine = turn
  onDone = onEnd ?? (() => {})
  const parts = splitSentences(text)
  let i = 0
  try {
    let next = synth(parts[0], accent, rate)
    for (; i < parts.length; i++) {
      const clip = await next
      if (mine !== turn) return
      if (i + 1 < parts.length) next = synth(parts[i + 1], accent, rate)
      await play(clip)
      if (mine !== turn) return
    }
    stopKokoro()
  } catch {
    if (mine !== turn) return
    onDone = undefined
    fallback(parts.slice(i).join(' '))
  }
}
