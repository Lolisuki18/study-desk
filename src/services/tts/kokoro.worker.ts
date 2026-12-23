/** Runs the Kokoro voice model off the main thread, so generating speech never freezes the page. */
import { env } from '@huggingface/transformers'
import { KokoroTTS } from 'kokoro-js'
// served by the app itself instead of the library's default CDN, so the voice also works offline
import mjs from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url'
import wasm from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url'
import { modelCache } from './modelCache'
import { MODEL_FILE, MODEL_ID, VOICE, type WorkerReply, type WorkerRequest } from './protocol'

env.useCustomCache = true
env.customCache = modelCache
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(mjs, self.location.href).href, wasm: new URL(wasm, self.location.href).href }

const reply = (m: WorkerReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer)
let tts: KokoroTTS | undefined
let cancelled = 0
let queue = Promise.resolve()

// one at a time: the model cannot run two sentences at once
self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === 'cancel') cancelled = data.id
  else queue = queue.then(() => handle(data))
}

async function handle(data: Exclude<WorkerRequest, { type: 'cancel' }>) {
  try {
    if (data.type === 'load') {
      tts = await KokoroTTS.from_pretrained(MODEL_ID, {
        dtype: 'fp32',
        device: 'webgpu',
        progress_callback: (p) => {
          if (p.status === 'progress' && p.file === MODEL_FILE) reply({ type: 'progress', loaded: p.loaded })
        },
      })
      // compiles the GPU programs (slow the first time) and caches both voice files for offline use
      for (const voice of Object.values(VOICE)) await tts.generate('Hello there.', { voice })
      reply({ type: 'ready' })
    } else if (data.id > cancelled) {
      const { audio, sampling_rate } = await tts!.generate(data.text, { voice: data.voice, speed: data.speed })
      reply({ type: 'audio', id: data.id, samples: audio, rate: sampling_rate }, [audio.buffer])
    }
  } catch (e) {
    reply({ type: 'error', id: data.type === 'speak' ? data.id : undefined, message: (e as Error).message })
  }
}
