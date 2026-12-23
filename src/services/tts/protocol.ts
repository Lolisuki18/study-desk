/** Shared by the page and the Kokoro worker. */
export const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX'
// The full-precision file, on WebGPU: the 92 MB q8 file took 3 s for a single word (WebAssembly and WebGPU alike), this one under 1 s.
export const MODEL_FILE = 'onnx/model.onnx'
export const MODEL_URL = `https://huggingface.co/${MODEL_ID}/resolve/main/${MODEL_FILE}`
export const MODEL_BYTES = 325_532_232
export const VOICE = { US: 'af_heart', UK: 'bf_emma' } as const

export type WorkerRequest =
  | { type: 'load' }
  | { type: 'speak'; id: number; text: string; voice: (typeof VOICE)[keyof typeof VOICE]; speed: number }
  /** drop queued sentences up to this id */
  | { type: 'cancel'; id: number }

export type WorkerReply =
  | { type: 'progress'; loaded: number }
  | { type: 'ready' }
  | { type: 'audio'; id: number; samples: Float32Array; rate: number }
  | { type: 'error'; id?: number; message: string }
