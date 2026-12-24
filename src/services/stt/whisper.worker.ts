/** Runs the Whisper speech-to-text model off the main thread, so writing down a recording never freezes the page. */
import { env, pipeline, type AutomaticSpeechRecognitionPipeline, type ProgressInfo } from '@huggingface/transformers'
// served by the app itself instead of the library's default CDN, so it also works offline
import mjs from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url'
import wasm from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url'
import { MODEL_CACHE, MODEL_ID, MODEL_REVISION, SAMPLE_RATE, type WorkerReply, type WorkerRequest } from './protocol'

env.useBrowserCache = false
env.useCustomCache = true
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(mjs, self.location.href).href, wasm: new URL(wasm, self.location.href).href }

const reply = (m: WorkerReply) => (self as unknown as Worker).postMessage(m)
// the library's own type of `pipeline` is too large for TypeScript to work out
const create = pipeline as unknown as (task: string, model: string, options: object) => Promise<AutomaticSpeechRecognitionPipeline>
let model: Promise<AutomaticSpeechRecognitionPipeline> | undefined

async function load() {
  env.customCache = await caches.open(MODEL_CACHE)
  const loaded = new Map<string, number>()
  return create('automatic-speech-recognition', MODEL_ID, {
    revision: MODEL_REVISION,
    dtype: 'q8',
    device: 'wasm', // works without WebGPU, so on phones and in Firefox too
    progress_callback: (p: ProgressInfo) => {
      if (p.status !== 'progress') return
      loaded.set(p.file, p.loaded)
      reply({ type: 'progress', loaded: [...loaded.values()].reduce((a, b) => a + b, 0) })
    },
  })
}

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    model ??= load()
    const run = await model
    if (data.type === 'load') return reply({ type: 'ready' })
    // the model hears 30 s at a time: longer recordings are cut into overlapping pieces
    const out = await run(data.samples, data.samples.length > 30 * SAMPLE_RATE ? { chunk_length_s: 30, stride_length_s: 5 } : {})
    reply({ type: 'text', text: (Array.isArray(out) ? out[0] : out).text.trim() })
  } catch (e) {
    reply({ type: 'error', message: (e as Error).message })
  }
}
