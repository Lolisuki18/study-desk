import { expect, it } from 'vitest'
import type { ActivityRecord } from '../types'
import { skillStats } from './skillStats'

const now = new Date(2026, 0, 20, 12)
const a = (daysAgo: number, kind: ActivityRecord['kind'], ok = true): ActivityRecord => ({ ts: new Date(2026, 0, 20 - daysAgo, 23).toISOString(), collectionId: 'c', itemId: 'i', kind, result: ok ? 'correct' : 'incorrect' })

it('compares the last 7 days with the 7 before, by local day', () => {
  const [listening, reading, speaking] = skillStats([a(0, 'listening'), a(6, 'listening', false), a(7, 'listening'), a(13, 'listening'), a(14, 'listening'), a(1, 'speaking'), a(1, 'speaking'), a(2, 'quiz')], now)
  expect(listening).toEqual({ kind: 'listening', week: { answers: 2, correct: 1, days: 2 }, before: { answers: 2, correct: 2, days: 2 } })
  expect(reading.week.answers).toBe(0)
  expect(speaking.week).toEqual({ answers: 2, correct: 2, days: 1 })
})
it('has nothing to say before the English rooms were used', () => {
  expect(skillStats([a(0, 'quiz')], now)).toEqual([])
})
