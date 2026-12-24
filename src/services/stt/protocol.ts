/** Shared by the page and the Whisper worker. */
export const MODEL_ID = 'onnx-community/whisper-base.en'
/** Pinned: the sizes below and the texts on screen belong to these files. */
export const MODEL_REVISION = '51eefc0af78b103839eda9e7e4f4186acc6517fe'
export const MODEL_CACHE = 'whisper-model'
/** Every file the library asks for, so "is it all here?" can be answered without starting a download. */
export const MODEL_FILES = [
  'config.json',
  'generation_config.json',
  'preprocessor_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'onnx/encoder_model_quantized.onnx',
  'onnx/decoder_model_merged_quantized.onnx',
].map((f) => `https://huggingface.co/${MODEL_ID}/resolve/${MODEL_REVISION}/${f}`)
export const MODEL_BYTES = 79_586_556
/** What the learner is told: the model and the engine that runs it (about 21 MB, shared with the Kokoro voice). */
export const DOWNLOAD_TEXT = 'khoảng 100 MB'
/** The model only takes sound at this rate, one channel. */
export const SAMPLE_RATE = 16_000

export type WorkerRequest = { type: 'load' } | { type: 'transcribe'; samples: Float32Array }
export type WorkerReply = { type: 'progress'; loaded: number } | { type: 'ready' } | { type: 'text'; text: string } | { type: 'error'; message: string }
