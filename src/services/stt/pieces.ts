import { SAMPLE_RATE } from './protocol'

/** Below this there is no voice; Whisper would make up a sentence for it. */
const SILENCE = 0.01
export const isSilent = (samples: Float32Array) => samples.every((s) => Math.abs(s) < SILENCE)

/** The model hears at most 30 s at a time. */
const LONGEST = 28 * SAMPLE_RATE
/** How far back from there to look for a pause. */
const SEARCH = 12 * SAMPLE_RATE
const PAUSE = 0.3 * SAMPLE_RATE

/**
 * Cut a long recording where the speaker pauses, so no word is split and nothing has to be matched up afterwards.
 * (The library's own way, overlapping pieces, dropped whole sentences at the joins.)
 */
export function splitAtPauses(samples: Float32Array): Float32Array[] {
  const pieces: Float32Array[] = []
  let from = 0
  while (samples.length - from > LONGEST) {
    let cut = from + LONGEST
    let quietest = Infinity
    for (let at = from + LONGEST - SEARCH; at + PAUSE <= from + LONGEST; at += PAUSE / 6) {
      let loudness = 0
      for (let i = at; i < at + PAUSE; i++) loudness += Math.abs(samples[i])
      if (loudness < quietest) {
        quietest = loudness
        cut = at + PAUSE / 2
      }
    }
    pieces.push(samples.slice(from, cut))
    from = cut
  }
  pieces.push(samples.slice(from))
  return pieces.filter((p) => !isSilent(p))
}
