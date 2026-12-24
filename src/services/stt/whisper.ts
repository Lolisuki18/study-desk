import { useSyncExternalStore } from 'react'
import { MODEL_BYTES, MODEL_CACHE, MODEL_FILES, SAMPLE_RATE, type WorkerReply, type WorkerRequest } from './protocol'

/**
 * Optional speech-to-text (Whisper, English): writes down what the learner said in a recording, on this device.
 * It is downloaded only after the learner agreed (`english/Transcript.tsx` asks); nothing here starts a download by itself.
 */
export interface WhisperState {
  status: 'none' | 'downloading' | 'installed'
  /** download progress, 0-100 */
  pct: number
}

const WHISPER_FLAG = 'psh.whisper'

const readFlag = () => {
  try {
    return localStorage.getItem(WHISPER_FLAG) === '1'
  } catch {
    return false
  }
}
const writeFlag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(WHISPER_FLAG, '1')
    else localStorage.removeItem(WHISPER_FLAG)
  } catch {
    /* only a hint: the files themselves are checked before use */
  }
}

let state: WhisperState = { status: readFlag() ? 'installed' : 'none', pct: 0 }
const listeners = new Set<() => void>()
const set = (s: WhisperState) => {
  state = s
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const whisperInstalled = () => state.status === 'installed'
export const useWhisper = () => useSyncExternalStore(subscribe, () => state)

export const whisperSupported = () => typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof OfflineAudioContext !== 'undefined' && 'caches' in window

/** Whether every file is on this device. If the browser dropped some, the learner is asked again instead of downloading silently. */
export async function whisperHere(): Promise<boolean> {
  let here = false
  try {
    const cache = await caches.open(MODEL_CACHE)
    here = (await Promise.all(MODEL_FILES.map((f) => cache.match(f)))).every(Boolean)
  } catch {
    /* no cache storage */
  }
  if (!here && state.status === 'installed') {
    writeFlag(false)
    set({ status: 'none', pct: 0 })
  }
  return here
}

let worker: Worker | undefined
let current: { resolve: (text: string) => void; reject: (e: Error) => void } | undefined

function shutDown(e: Error) {
  worker?.terminate()
  worker = undefined
  const waiting = current
  current = undefined
  waiting?.reject(e)
}

/** One request at a time: the buttons are off while one is running. */
function ask(m: WorkerRequest, transfer: Transferable[] = []): Promise<string> {
  if (current) return Promise.reject(new Error('AI đang bận với bản ghi trước.'))
  return new Promise((resolve, reject) => {
    current = { resolve, reject }
    if (!worker) {
      worker = new Worker(new URL('./whisper.worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = (e) => shutDown(new Error(e.message || 'Không khởi động được AI chép lời.'))
      worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
        if (data.type === 'progress') {
          const pct = Math.min(100, Math.floor((data.loaded / MODEL_BYTES) * 100))
          if (state.status === 'downloading' && pct > state.pct) set({ ...state, pct })
        } else if (data.type === 'error') {
          shutDown(new Error(data.message)) // a failed start stays failed inside the worker: begin with a new one
        } else {
          const done = current
          current = undefined
          done?.resolve(data.type === 'text' ? data.text : '')
        }
      }
    }
    worker.postMessage(m, transfer)
  })
}

/** Call only after the learner agreed. Files that arrived in an earlier, interrupted attempt are not fetched again. */
export async function downloadWhisper(): Promise<void> {
  if (state.status === 'downloading') return
  set({ status: 'downloading', pct: 0 })
  try {
    await ask({ type: 'load' })
    writeFlag(true)
    set({ status: 'installed', pct: 100 })
    if (!(await whisperHere())) throw new Error('Trình duyệt không lưu được AI, có thể do thiếu dung lượng.')
  } catch (e) {
    set({ status: 'none', pct: 0 })
    throw e
  }
}

export const CANCELLED = 'cancelled'
/** Stop a download or a transcription. */
export const cancelWhisper = () => shutDown(new Error(CANCELLED))

export async function removeWhisper(): Promise<void> {
  cancelWhisper()
  writeFlag(false)
  set({ status: 'none', pct: 0 })
  await caches.delete(MODEL_CACHE)
}

/** Below this the recording holds no voice; Whisper would make up a sentence for it. */
const SILENCE = 0.01
export const isSilent = (samples: Float32Array) => samples.every((s) => Math.abs(s) < SILENCE)

/** What was said in the recording; empty when nobody spoke. */
export async function transcribe(recording: Blob): Promise<string> {
  // an offline context decodes straight to its own rate
  const audio = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await recording.arrayBuffer())
  const samples = audio.getChannelData(0).slice()
  if (isSilent(samples)) return ''
  return ask({ type: 'transcribe', samples }, [samples.buffer])
}
