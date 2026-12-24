import { expect, it } from 'vitest'
import type { ActivityRecord, ProgressRecord } from '../types'
import { weekRecap } from './weekRecap'

const now = new Date(2026, 11, 24, 12)
const act = (daysAgo: number, itemId: string, kind: ActivityRecord['kind'] = 'flashcard'): ActivityRecord => ({ ts: new Date(2026, 11, 24 - daysAgo, 9).toISOString(), collectionId: 'c', itemId, kind, result: 'correct' })
const card = (itemId: string, level: number) => ({ key: `c::${itemId}`, collectionId: 'c', itemId, status: 'known', review: false, correct: 1, incorrect: 0, level }) as ProgressRecord

it('counts days and the cards first met this week', () => {
  const activity = [act(20, 'old'), act(8, 'x'), act(6, 'old'), act(6, 'new1'), act(2, 'new1'), act(0, 'new2')]
  const r = weekRecap(activity, [card('old', 3), card('x', 1), card('new1', 2), card('new2', 1)], 0, now)
  expect(r).toMatchObject({ days: 3, daysBefore: 1, fresh: 2, mastered: 1, weakSkill: undefined, next: 'days' })
})

it('names one next thing', () => {
  const daily = [0, 1, 2, 3, 4].map((d) => act(d, 'a'))
  const next = (a: ActivityRecord[], need = 0) => weekRecap(a, [], need, now).next
  expect(next([act(9, 'a')])).toBe('start')
  expect(next(daily, 31)).toBe('review')
  expect(next(daily)).toBe('keep')
  const skills = [...daily, act(0, 'r', 'reading'), act(1, 'r', 'reading'), act(0, 'l', 'listening'), act(1, 'l', 'listening'), act(0, 's', 'speaking'), act(1, 's', 'speaking')]
  expect(weekRecap(skills, [], 0, now)).toMatchObject({ next: 'skill', weakSkill: 'writing' })
})
