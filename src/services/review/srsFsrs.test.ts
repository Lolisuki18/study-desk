import { describe, expect, it } from 'vitest'
import { applyResult, emptyProgress, INTERVAL_DAYS, isMastered } from './srs'

const now = new Date(2026, 0, 10, 12)
const DAY = 86_400_000
const daysUntil = (iso?: string) => Math.round((new Date(iso ?? 0).getTime() - now.getTime()) / DAY)

describe('scheduler choice', () => {
  it('Leitner stays the default: first good answer comes back after one day', () => {
    const p = applyResult(emptyProgress('c', 'a'), true, { now })
    expect(daysUntil(p.nextReview)).toBe(INTERVAL_DAYS[1])
    expect(p.stability).toBeUndefined()
  })

  it('FSRS: a new card rated good gets a memory state and a date from it', () => {
    const p = applyResult(emptyProgress('c', 'a'), true, { now, scheduler: 'fsrs' })
    expect(p.stability).toBeGreaterThan(0)
    expect(p.difficulty).toBeGreaterThanOrEqual(1)
    expect(daysUntil(p.nextReview)).toBe(3) // first "good" stability is 3.17 days
  })

  it('FSRS: the Leitner box and "mastered" move exactly as before', () => {
    let l = emptyProgress('c', 'a')
    let f = emptyProgress('c', 'a')
    for (let i = 0; i < 3; i++) {
      const at = new Date(now.getTime() + i * 10 * DAY)
      l = applyResult(l, true, { now: at })
      f = applyResult(f, true, { now: at, scheduler: 'fsrs' })
    }
    expect(f.level).toBe(l.level)
    expect(f.status).toBe(l.status)
    expect(isMastered(f)).toBe(isMastered(l))
  })

  it('FSRS: a wrong answer is still due right away and lowers stability', () => {
    const learned = applyResult(applyResult(emptyProgress('c', 'a'), true, { now, scheduler: 'fsrs' }), true, { now: new Date(now.getTime() + 3 * DAY), scheduler: 'fsrs' })
    const lapsed = applyResult(learned, false, { now: new Date(now.getTime() + 8 * DAY), scheduler: 'fsrs' })
    expect(lapsed.status).toBe('unknown')
    expect(lapsed.nextReview).toBe(new Date(now.getTime() + 8 * DAY).toISOString())
    expect(lapsed.stability!).toBeLessThan(learned.stability!)
  })

  it('FSRS: a card learned under Leitner is not reset when the scheduler is switched', () => {
    const old = applyResult(applyResult(emptyProgress('c', 'a'), true, { now }), true, { now: new Date(now.getTime() + DAY) }) // box 2, no FSRS state
    expect(old.stability).toBeUndefined()
    const after = applyResult(old, true, { now: new Date(now.getTime() + 4 * DAY), scheduler: 'fsrs' })
    expect(after.stability!).toBeGreaterThan(INTERVAL_DAYS[old.level]) // grew from the 3-day box, not from scratch
  })

  it('FSRS: easy is scheduled later than hard', () => {
    const base = applyResult(emptyProgress('c', 'a'), true, { now, scheduler: 'fsrs' })
    const at = new Date(now.getTime() + 3 * DAY)
    const hard = applyResult(base, true, { now: at, scheduler: 'fsrs', grade: 'hard' })
    const easy = applyResult(base, true, { now: at, scheduler: 'fsrs', grade: 'easy' })
    expect(new Date(easy.nextReview!).getTime()).toBeGreaterThan(new Date(hard.nextReview!).getTime())
  })
})
