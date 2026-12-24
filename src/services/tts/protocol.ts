/** Shared by the page and the Kokoro worker. */
export const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX'
const REPO_URL = `https://huggingface.co/${MODEL_ID}/resolve/main`
// The full-precision file, on WebGPU: the 92 MB q8 file took 3 s for a single word (WebAssembly and WebGPU alike), this one under 1 s.
export const MODEL_URL = `${REPO_URL}/onnx/model.onnx`
/** Shown when every byte is here (status 'none' at 100%) but the model did not start: usually too little free memory. */
export const NOT_OPENED = 'Giọng đã tải đủ nhưng máy chưa mở được. Hãy đóng bớt tab hoặc ứng dụng khác, kiểm tra mạng rồi bấm "Mở lại".'
export const MODEL_BYTES = 325_532_232

export type Accent = 'US' | 'UK'
/** The better rated voices of the model (its authors grade them A to F); the first of each accent is the default. */
export const VOICES = [
  { id: 'af_heart', name: 'Heart', accent: 'US', gender: 'nữ' },
  { id: 'af_bella', name: 'Bella', accent: 'US', gender: 'nữ' },
  { id: 'af_sarah', name: 'Sarah', accent: 'US', gender: 'nữ' },
  { id: 'am_michael', name: 'Michael', accent: 'US', gender: 'nam' },
  { id: 'am_fenrir', name: 'Fenrir', accent: 'US', gender: 'nam' },
  { id: 'am_puck', name: 'Puck', accent: 'US', gender: 'nam' },
  { id: 'bf_emma', name: 'Emma', accent: 'UK', gender: 'nữ' },
  { id: 'bf_isabella', name: 'Isabella', accent: 'UK', gender: 'nữ' },
  { id: 'bm_george', name: 'George', accent: 'UK', gender: 'nam' },
  { id: 'bm_fable', name: 'Fable', accent: 'UK', gender: 'nam' },
] as const
export type VoiceId = (typeof VOICES)[number]['id']
export const voiceUrl = (id: VoiceId) => `${REPO_URL}/voices/${id}.bin`

export type WorkerRequest =
  | { type: 'load' }
  | { type: 'speak'; id: number; text: string; voice: VoiceId; speed: number }
  | { type: 'cancel'; id: number }

export type WorkerReply =
  | { type: 'progress'; loaded: number }
  | { type: 'ready' }
  | { type: 'audio'; id: number; samples: Float32Array; rate: number }
  | { type: 'error'; id?: number; message: string }
