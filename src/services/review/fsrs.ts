/**
 * FSRS (Free Spaced Repetition Scheduler), version 5, with its published default weights.
 * Each card keeps two numbers: stability S (days until recall drops to the target retention) and difficulty D (1..10).
 * Pure functions only; `srs.ts` decides when to use them (Settings -> scheduler = 'fsrs').
 * The default weights come from the open FSRS project and were fitted on other people's reviews, not on this
 * learner's: treat the intervals as a sensible starting point.
 */
export const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621]

export const DECAY = -0.5
export const FACTOR = 19 / 81
/** Recall probability the schedule aims for when a card comes back. */
export const DESIRED_RETENTION = 0.9
export const MAX_INTERVAL_DAYS = 365

/** 1 = again, 2 = hard, 3 = good, 4 = easy */
export type Rating = 1 | 2 | 3 | 4

export interface MemoryState {
  stability: number
  difficulty: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const clampD = (d: number) => clamp(d, 1, 10)

/** Chance of recalling the card `elapsedDays` after its last review. */
export function retrievability(elapsedDays: number, stability: number): number {
  return Math.pow(1 + (FACTOR * Math.max(0, elapsedDays)) / stability, DECAY)
}

/** Days until recall falls to `retention`. At 0.9 this equals the stability. */
export function nextInterval(stability: number, retention = DESIRED_RETENTION): number {
  const days = (stability / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1)
  return clamp(Math.round(days), 1, MAX_INTERVAL_DAYS)
}

const initialStability = (g: Rating) => Math.max(0.1, W[g - 1])
const initialDifficulty = (g: Rating) => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1)

/** The state after a card's first ever review. */
export function firstReview(g: Rating): MemoryState {
  return { stability: initialStability(g), difficulty: initialDifficulty(g) }
}

function nextDifficulty(d: number, g: Rating): number {
  const stepped = d - W[6] * (g - 3)
  // pull a little towards the difficulty of an "easy" first review so it cannot drift to the ends for good
  return clampD(W[7] * initialDifficulty(4) + (1 - W[7]) * stepped)
}

function successStability(s: number, d: number, r: number, g: Rating): number {
  const hardPenalty = g === 2 ? W[15] : 1
  const easyBonus = g === 4 ? W[16] : 1
  return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hardPenalty * easyBonus)
}

function failStability(s: number, d: number, r: number): number {
  const next = W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r))
  return Math.min(s, next)
}

/** Same-day review (under one day apart): stability moves by a small factor instead. */
function sameDayStability(s: number, g: Rating): number {
  return s * Math.exp(W[17] * (g - 3 + W[18]))
}

/** The state after reviewing a card `elapsedDays` after its previous review. */
export function review(state: MemoryState, elapsedDays: number, g: Rating): MemoryState {
  const difficulty = nextDifficulty(state.difficulty, g)
  if (elapsedDays < 1) return { difficulty, stability: Math.max(0.1, sameDayStability(state.stability, g)) }
  const r = retrievability(elapsedDays, state.stability)
  const stability = g === 1 ? failStability(state.stability, state.difficulty, r) : successStability(state.stability, state.difficulty, r, g)
  return { difficulty, stability: Math.max(0.1, stability) }
}
