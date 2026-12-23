/** Runs the Kokoro voice model off the main thread, so generating speech never freezes the page. */
import { env } from '@huggingface/transformers'
import { KokoroTTS } from 'kokoro-js'
// served by the app itself instead of the library's default CDN, so the voice also works offline
import mjs from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url'
import wasm from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url'
import { downloadInParts, modelCache } from './modelCache'
import { MODEL_BYTES, MODEL_ID, MODEL_URL, VOICES, voiceUrl, type VoiceId, type WorkerReply, type WorkerRequest } from './protocol'

env.useCustomCache = true
env.customCache = modelCache
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(mjs, self.location.href).href, wasm: new URL(wasm, self.location.href).href }

const reply = (m: WorkerReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer)
let tts: KokoroTTS | undefined
const cancelled = new Set<number>()
let queue = Promise.resolve()

// one at a time: the model cannot run two sentences at once
self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === 'cancel') cancelled.add(data.id)
  else queue = queue.then(() => handle(data))
}

/** kokoro-js reads voices from this cache, but would also store an error page as a voice, so they are fetched here. */
async function ensureVoice(id: VoiceId) {
  const cache = await caches.open('kokoro-voices')
  const url = voiceUrl(id)
  if (await cache.match(url)) return
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Không tải được giọng đọc (HTTP ${res.status}).`)
  await cache.put(url, res)
}

async function handle(data: Exclude<WorkerRequest, { type: 'cancel' }>) {
  try {
    if (data.type === 'load') {
      await downloadInParts(MODEL_URL, MODEL_BYTES, (loaded) => reply({ type: 'progress', loaded }))
      tts = await KokoroTTS.from_pretrained(MODEL_ID, { dtype: 'fp32', device: 'webgpu' })
      // all voices (0.5 MB each) now, so choosing another one works offline; a missing one is tried again when used
      await Promise.allSettled(VOICES.map((v) => ensureVoice(v.id)))
      // compiles the GPU programs, which is slow the first time
      await generate('Hello there.', VOICES[0].id, 1)
      reply({ type: 'ready' })
    } else if (!cancelled.delete(data.id)) {
      const { audio, sampling_rate } = await generate(data.text, data.voice, data.speed)
      reply({ type: 'audio', id: data.id, samples: audio, rate: sampling_rate }, [audio.buffer])
    }
  } catch (e) {
    reply({ type: 'error', id: data.type === 'speak' ? data.id : undefined, message: (e as Error).message })
  }
}

async function generate(text: string, voice: VoiceId, speed: number) {
  await ensureVoice(voice)
  return tts!.generate(text, { voice, speed })
}
