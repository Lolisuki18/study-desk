import { describe, expect, it } from 'vitest'
import { DESIRED_RETENTION, MAX_INTERVAL_DAYS, firstReview, nextInterval, retrievability, review } from './fsrs'

describe('FSRS memory model', () => {
  it('recall is 90% when the elapsed time equals the stability, and falls with time', () => {
    expect(retrievability(10, 10)).toBeCloseTo(0.9, 5)
    expect(retrievability(0, 10)).toBe(1)
    expect(retrievability(30, 10)).toBeLessThan(retrievability(10, 10))
  })

  it('the interval for 90% retention equals the stability', () => {
    expect(nextInterval(10, DESIRED_RETENTION)).toBe(10)
    expect(nextInterval(3.173)).toBe(3)
  })

  it('wanting to remember more means coming back sooner', () => {
    expect(nextInterval(20, 0.95)).toBeLessThan(nextInterval(20, 0.9))
    expect(nextInterval(20, 0.8)).toBeGreaterThan(nextInterval(20, 0.9))
  })

  it('intervals stay between 1 day and the cap', () => {
    expect(nextInterval(0.1)).toBe(1)
    expect(nextInterval(100_000)).toBe(MAX_INTERVAL_DAYS)
  })

  it('first review: a better grade gives a longer stability and an easier card', () => {
    const [a, h, g, e] = ([1, 2, 3, 4] as const).map(firstReview)
    expect(a.stability).toBeLessThan(h.stability)
    expect(h.stability).toBeLessThan(g.stability)
    expect(g.stability).toBeLessThan(e.stability)
    expect(a.difficulty).toBeGreaterThan(g.difficulty)
    expect(g.difficulty).toBeGreaterThan(e.difficulty)
  })

  it('a successful review on time makes the memory last longer, with easy > good > hard', () => {
    const s = firstReview(3)
    const hard = review(s, s.stability, 2)
    const good = review(s, s.stability, 3)
    const easy = review(s, s.stability, 4)
    expect(good.stability).toBeGreaterThan(s.stability)
    expect(hard.stability).toBeLessThan(good.stability)
    expect(good.stability).toBeLessThan(easy.stability)
  })

  it('reviewing a card late (when it was nearly forgotten) rewards more than reviewing it early', () => {
    const s = { stability: 10, difficulty: 5 }
    expect(review(s, 30, 3).stability).toBeGreaterThan(review(s, 5, 3).stability)
  })

  it('forgetting shrinks stability (never grows it) and makes the card harder', () => {
    const s = { stability: 20, difficulty: 5 }
    const lapsed = review(s, 20, 1)
    expect(lapsed.stability).toBeLessThan(s.stability)
    expect(lapsed.difficulty).toBeGreaterThan(s.difficulty)
  })

  it('a hard card grows slower than an easy one', () => {
    const base = { stability: 10, difficulty: 9 }
    const easyCard = { stability: 10, difficulty: 2 }
    expect(review(base, 10, 3).stability).toBeLessThan(review(easyCard, 10, 3).stability)
  })

  it('difficulty stays within 1..10 however many times a card is passed or failed', () => {
    let s = firstReview(1)
    for (let i = 0; i < 50; i++) s = review(s, 5, 1)
    expect(s.difficulty).toBeLessThanOrEqual(10)
    let t = firstReview(4)
    for (let i = 0; i < 50; i++) t = review(t, 5, 4)
    expect(t.difficulty).toBeGreaterThanOrEqual(1)
  })

  it('a review on the same day changes stability only slightly', () => {
    const s = { stability: 10, difficulty: 5 }
    const same = review(s, 0.2, 3)
    expect(same.stability).toBeGreaterThan(0.1)
    expect(Math.abs(same.stability - s.stability)).toBeLessThan(s.stability)
  })
})
