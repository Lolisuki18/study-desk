import { useSyncExternalStore } from 'react'
import { getAudioContext } from '../../utils/sound'
import { whisperInstalled } from '../stt/whisper'
import { MODEL_CACHE, modelCache, savedBytes } from './modelCache'
import { MODEL_BYTES, MODEL_URL, VOICES, type Accent, type VoiceId, type WorkerReply, type WorkerRequest } from './protocol'

/**
 * Optional English voice: the Kokoro model, downloaded once on the learner's request and then run on this device.
 * `utils/speech.ts` uses it when it is ready and the browser's own voice otherwise.
 */
export interface KokoroState {
  status: 'none' | 'downloading' | 'installed'
  /** download progress, 0-100; above 0 with status 'none': an unfinished download that can continue; 100: all there, but not started */
  pct: number
  error?: string
}

const FLAG = 'psh.kokoro'
/** The model, the voices (stored by kokoro-js), and the worker script + WebAssembly (stored by the service worker). */
const CACHES = [MODEL_CACHE, 'kokoro-voices']
const ENGINE_CACHE = 'kokoro-app'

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
export const kokoroStatus = () => state.status

export async function kokoroSupported(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu
    return typeof Worker !== 'undefined' && 'caches' in window && !!(await gpu?.requestAdapter())
  } catch {
    return false
  }
}

/** The learner said no to the download: do not ask again. Settings keeps offering it. */
const DECLINED = 'psh.kokoro.dismissed'
export const kokoroDeclined = () => {
  try {
    return localStorage.getItem(DECLINED) === '1'
  } catch {
    return false
  }
}
export const declineKokoro = () => {
  try {
    localStorage.setItem(DECLINED, '1')
  } catch {
    /* asked again next time */
  }
}

const modelCached = async () => !!(await modelCache.match(MODEL_URL))

// --- chosen voices --------------------------------------------------------------------------------

const VOICE_KEY = 'psh.kokoro.voices'

export function chosenVoice(accent: Accent): VoiceId {
  const options = VOICES.filter((v) => v.accent === accent)
  try {
    const saved = (JSON.parse(localStorage.getItem(VOICE_KEY) ?? '{}') as Partial<Record<Accent, string>>)[accent]
    return (options.find((v) => v.id === saved) ?? options[0]).id
  } catch {
    return options[0].id
  }
}

export function chooseVoice(accent: Accent, id: VoiceId) {
  try {
    localStorage.setItem(VOICE_KEY, JSON.stringify({ US: chosenVoice('US'), UK: chosenVoice('UK'), [accent]: id }))
  } catch {
    /* ignore */
  }
}

/** The other person in a dialogue: same accent, other gender, so the two are easy to tell apart. */
export function secondVoice(accent: Accent): VoiceId {
  const main = VOICES.find((v) => v.id === chosenVoice(accent))!
  return VOICES.find((v) => v.accent === accent && v.gender !== main.gender)!.id
}

// --- worker ---------------------------------------------------------------------------------------

type Clip = { samples: Float32Array; rate: number }
let worker: Worker | undefined
let loading: Promise<void> | undefined
let ready = false
let lastId = 0
/** 'speak': being waited for now; 'prefetch': prepared ahead */
type Owner = 'speak' | 'prefetch'
const pending = new Map<number, { key: string; owner: Owner; resolve: (c: Clip) => void; reject: (e: Error) => void }>()
/** Recent clips, oldest first, so hearing a word again is instant. */
const clips = new Map<string, Promise<Clip>>()
const MAX_CLIPS = 40
const MAX_PREFETCH = 3

const send = (m: WorkerRequest) => worker?.postMessage(m)

function shutDown() {
  worker?.terminate()
  worker = undefined
  ready = false
  pending.clear()
  clips.clear()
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
      } else if (data.id !== undefined) {
        // one sentence failed: the model itself may be fine
        pending.get(data.id)?.reject(new Error(data.message))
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
  set({ status: 'downloading', pct: state.pct })
  loading = undefined
  try {
    await start()
    if (!(await modelCached())) throw new Error('Trình duyệt không lưu được model, có thể do thiếu dung lượng.')
    writeFlag(true)
    set({ status: 'installed', pct: 100 })
    return true
  } catch (e) {
    console.warn('Kokoro voice did not start', e)
    shutDown()
    set({ status: 'none', pct: 0, error: (e as Error).message })
    await checkPartial()
    return false
  }
}

/** Find what an interrupted download (lost connection, closed page) left behind, so it can be continued. */
export async function checkPartial(): Promise<void> {
  if (state.status !== 'none') return
  try {
    const pct = Math.floor(((await savedBytes(MODEL_URL, MODEL_BYTES)) / MODEL_BYTES) * 100)
    if (state.status === 'none' && pct !== state.pct) set({ ...state, pct })
  } catch {
    /* no cache storage: nothing to continue */
  }
}

/** Stop a running download but keep the parts already saved. */
export async function pauseKokoro(): Promise<void> {
  if (state.status !== 'downloading') return
  shutDown()
  loading = undefined
  set({ status: 'none', pct: 0 })
  await checkPartial()
}

/** Delete the downloaded files, finished or not. */
export async function removeKokoro(): Promise<void> {
  stopKokoro()
  shutDown()
  loading = undefined
  writeFlag(false)
  set({ status: 'none', pct: 0 })
  // the speech-to-text model runs on the same engine and needs it offline
  await Promise.all((whisperInstalled() ? CACHES : [...CACHES, ENGINE_CACHE]).map((name) => caches.delete(name)))
}

// --- speaking -------------------------------------------------------------------------------------

export const kokoroReady = () => ready

export interface VoicePart {
  text: string
  voice: VoiceId
}

let turn = 0
let onDone: (() => void) | undefined
let source: AudioBufferSourceNode | undefined

export const kokoroSpeaking = () => !!onDone

function cancel(id: number) {
  clips.delete(pending.get(id)!.key)
  pending.delete(id)
  send({ type: 'cancel', id })
}
const waiting = (owner: Owner) => [...pending].filter(([, p]) => p.owner === owner).map(([id]) => id)

export function stopKokoro() {
  turn++
  waiting('speak').forEach(cancel)
  source?.stop()
  source = undefined
  const done = onDone
  onDone = undefined
  done?.()
}

function synth({ text, voice }: VoicePart, speed: number, owner: Owner): Promise<Clip> {
  const key = `${voice}|${speed}|${text}`
  let clip = clips.get(key)
  if (clip) {
    clips.delete(key) // put back below as the most recent
    if (owner === 'speak') for (const p of pending.values()) if (p.key === key) p.owner = owner
  } else {
    clip = new Promise<Clip>((resolve, reject) => {
      if (!worker) return reject(new Error('Kokoro is not running'))
      pending.set(++lastId, { key, owner, resolve, reject })
      send({ type: 'speak', id: lastId, text, voice, speed })
    })
    clip.catch(() => clips.delete(key)) // also covers a clip that fails before anyone waits for it
  }
  clips.set(key, clip)
  if (clips.size > MAX_CLIPS) clips.delete(clips.keys().next().value!)
  return clip
}

/** Prepare a clip that will probably be asked for soon. Old requests are dropped, so skipping quickly through cards does not pile up work. */
export function prefetchKokoro(part: VoicePart, speed: number) {
  if (!ready) return void warmUpKokoro()
  void synth(part, speed, 'prefetch')
  waiting('prefetch').slice(0, -MAX_PREFETCH).forEach(cancel)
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

/**
 * Speak the parts in order; each one plays while the next is being generated.
 * `fallback` gets the index of the first unread part if the model fails midway.
 */
export async function speakKokoro(
  parts: VoicePart[],
  { rate, onPart, onEnd }: { rate: number; onPart?: (i: number) => void; onEnd?: () => void },
  fallback: (from: number) => void,
): Promise<void> {
  stopKokoro()
  const mine = turn
  onDone = onEnd ?? (() => {})
  let i = 0
  try {
    let next = synth(parts[0], rate, 'speak')
    for (; i < parts.length; i++) {
      const clip = await next
      if (mine !== turn) return
      if (i + 1 < parts.length) next = synth(parts[i + 1], rate, 'speak')
      onPart?.(i)
      await play(clip)
      if (mine !== turn) return
    }
    stopKokoro()
  } catch {
    if (mine !== turn) return
    onDone = undefined
    fallback(i)
  }
}
