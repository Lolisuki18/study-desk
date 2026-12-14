import { describe, expect, it } from 'vitest'
import { recordScores, trendSince, type ScorePoint } from './readinessHistory'

const p = (day: string, score10: number): ScorePoint => ({ day, score10 })

describe('readiness history', () => {
  it('records one point per subject per day and replaces the same day', () => {
    let h = recordScores({}, { A: 3 }, '2026-01-10')
    h = recordScores(h, { A: 3.4 }, '2026-01-10')
    expect(h.A).toEqual([p('2026-01-10', 3.4)])
    h = recordScores(h, { A: 3.9 }, '2026-01-11')
    expect(h.A).toHaveLength(2)
  })

  it('returns the same object when nothing changed', () => {
    const h = recordScores({}, { A: 3 }, '2026-01-10')
    expect(recordScores(h, { A: 3 }, '2026-01-10')).toBe(h)
  })

  it('keeps at most 90 points', () => {
    let h = {}
    for (let i = 0; i < 100; i++) h = recordScores(h, { A: i }, new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))
    expect((h as Record<string, ScorePoint[]>).A).toHaveLength(90)
  })

  it('compares with the latest point at least a week old', () => {
    const pts = [p('2026-01-01', 2), p('2026-01-03', 2.5), p('2026-01-08', 3)]
    expect(trendSince(pts, 4, '2026-01-10')).toBe(1.5) // 7+ days back: 01-03 (2.5)
  })

  it('falls back to the oldest point when history is shorter than a week but at least 3 days', () => {
    expect(trendSince([p('2026-01-06', 2), p('2026-01-09', 2.9)], 3.2, '2026-01-10')).toBe(1.2)
  })

  it('shows no trend for a new learner, or when the only points are too recent', () => {
    expect(trendSince(undefined, 3, '2026-01-10')).toBeNull()
    expect(trendSince([], 3, '2026-01-10')).toBeNull()
    expect(trendSince([p('2026-01-09', 2), p('2026-01-10', 3)], 3, '2026-01-10')).toBeNull()
  })

  it('can be negative', () => {
    expect(trendSince([p('2026-01-01', 5)], 4.2, '2026-01-10')).toBe(-0.8)
  })
})
