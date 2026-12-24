import type { Grade, ProgressRecord, Scheduler } from '../../types'
import { firstReview, nextInterval, review as fsrsReview, type MemoryState, type Rating } from './fsrs'

/** Leitner boxes. Index = box level, value = days until next review after reaching that box. */
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30]
export const MAX_LEVEL = INTERVAL_DAYS.length - 1
/** Mastered = marked known / answered correctly in 2 separate rounds in a row (box 2+). */
export const MASTERED_LEVEL = 2

const DAY = 86_400_000

export function emptyProgress(collectionId: string, itemId: string): ProgressRecord {
  return {
    key: `${collectionId}::${itemId}`,
    collectionId,
    itemId,
    status: 'new',
    review: false,
    correct: 0,
    incorrect: 0,
    level: 0,
  }
}

const RATING: Record<Grade, Rating> = { again: 1, hard: 2, good: 3, easy: 4 }

/**
 * FSRS state after this review. A card with no FSRS state yet (never studied, or studied under Leitner before the
 * switch) starts from its first review; a Leitner card is bootstrapped from its box interval so it is not reset.
 */
function fsrsNext(p: ProgressRecord, rating: Rating, now: Date): MemoryState {
  if (p.stability && p.difficulty) {
    const elapsed = p.lastStudied ? (now.getTime() - new Date(p.lastStudied).getTime()) / DAY : 0
    return fsrsReview({ stability: p.stability, difficulty: p.difficulty }, elapsed, rating)
  }
  if (p.level > 0 && p.lastStudied) {
    const elapsed = (now.getTime() - new Date(p.lastStudied).getTime()) / DAY
    return fsrsReview({ stability: Math.max(1, INTERVAL_DAYS[p.level]), difficulty: 5 }, elapsed, rating)
  }
  return firstReview(rating)
}

/**
 * Apply a right / wrong outcome using Leitner rules. Pure function.
 * An optional self-rated `grade` refines a remembered card: `hard` stays in its box and comes back after
 * half the box interval, `good` moves up one box, `easy` moves up two. `again` is the same as a wrong answer.
 * When `grade` is given it decides the outcome; otherwise `correct` does (good / again).
 */
export function applyResult(
  p: ProgressRecord,
  correct: boolean,
  opts: { now?: Date; clearReview?: boolean; grade?: Grade; scheduler?: Scheduler } = {},
): ProgressRecord {
  const now = opts.now ?? new Date()
  const grade: Grade = opts.grade ?? (correct ? 'good' : 'again')
  if (grade !== 'again') {
    const step = grade === 'easy' ? 2 : grade === 'hard' ? 0 : 1
    const level = Math.min(MAX_LEVEL, Math.max(1, p.level + step))
    let days = grade === 'hard' ? Math.max(1, Math.floor(INTERVAL_DAYS[level] / 2)) : INTERVAL_DAYS[level]
    let memory: Partial<MemoryState> = {}
    if (opts.scheduler === 'fsrs') {
      // the box (level) still moves as before, so "mastered" means the same under both schedulers; only the date changes
      const next = fsrsNext(p, RATING[grade], now)
      days = nextInterval(next.stability)
      memory = next
    }
    return {
      ...p,
      ...memory,
      status: 'known',
      level,
      correct: p.correct + 1,
      lastResult: 'correct',
      lastStudied: now.toISOString(),
      nextReview: new Date(now.getTime() + days * DAY).toISOString(),
      review: opts.clearReview ? false : p.review,
    }
  }
  return {
    ...p,
    status: 'unknown',
    level: 1,
    incorrect: p.incorrect + 1,
    lastResult: 'incorrect',
    lastStudied: now.toISOString(),
    nextReview: now.toISOString(), // due right away
    ...(opts.scheduler === 'fsrs' ? fsrsNext(p, 1, now) : {}),
  }
}

export const isMastered = (p?: ProgressRecord) => !!p && p.status === 'known' && p.level >= MASTERED_LEVEL
/** By calendar day, like the forecast: a card studied at 21:00 is due the whole of its review day, not only from 21:00. */
export const isDue = (p?: ProgressRecord, now = new Date()) =>
  !!p && p.level > 0 && !!p.nextReview && new Date(p.nextReview).setHours(0, 0, 0, 0) <= now.getTime()
/** A card answered wrong this many times is a "leech": more repetition of the same kind is not working for it. */
export const LEECH_THRESHOLD = 4
/** Wrong at least LEECH_THRESHOLD times and wrong at least as often as right (a card you now mostly get right is not a leech). */
export const isLeech = (p?: ProgressRecord) => !!p && p.incorrect >= LEECH_THRESHOLD && p.incorrect >= p.correct
export const isStudied = (p?: ProgressRecord) => !!p && !!p.lastStudied

export type ReviewReason = 'unknown' | 'incorrect' | 'marked' | 'due'

export function reviewReasons(p?: ProgressRecord, now = new Date()): ReviewReason[] {
  if (!p) return []
  const r: ReviewReason[] = []
  if (p.status === 'unknown') r.push('unknown')
  if (p.lastResult === 'incorrect') r.push('incorrect')
  if (p.review) r.push('marked')
  // Mastered cards come back too once their box interval has passed; otherwise boxes 3–5 would never be reviewed.
  // A card answered wrong is technically due at once, but 'due' means "its scheduled day has come"; it already has its own reason.
  if (isDue(p, now) && p.status !== 'unknown' && p.lastResult !== 'incorrect') r.push('due')
  return r
}

/** Higher = more urgent. Difficult, overdue items first. */
export function priority(p: ProgressRecord, now = new Date()): number {
  let s = p.incorrect * 2 - p.correct + (MAX_LEVEL - p.level)
  if (p.status === 'unknown') s += 3
  if (p.review) s += 2
  if (p.lastResult === 'incorrect') s += 2
  if (p.nextReview) s += Math.max(0, Math.min(10, (now.getTime() - new Date(p.nextReview).getTime()) / DAY))
  return s
}
