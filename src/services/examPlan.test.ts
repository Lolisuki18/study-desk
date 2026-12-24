import { describe, expect, it } from 'vitest'
import type { Collection, Item, ProgressRecord } from '../types'
import { applyResult, emptyProgress } from './review/srs'
import { buildExamPlan, suggestDailyGoal, type ExamPlanRow } from './examPlan'

const now = new Date(2026, 0, 10, 12)
const day = (n: number) => `2026-01-${String(10 + n).padStart(2, '0')}`
const mc = (id: string): Item => ({
  id,
  type: 'multiple-choice',
  content: { question: id, options: ['A', 'B'].map((key) => ({ key, text: key })), answer: 'A' },
})
const col = (id: string, subject: string, n: number): Collection => ({
  id,
  title: id,
  subject,
  contentType: 'multiple-choice',
  description: '',
  items: Array.from({ length: n }, (_, i) => mc(`${id}-${i + 1}`)),
})
const store = (records: ProgressRecord[]) => {
  const m = new Map(records.map((r) => [r.key, r]))
  return (c: string, i: string) => m.get(`${c}::${i}`)
}
const none = () => undefined

describe('exam plan', () => {
  const history = col('h', 'History', 10)
  const politics = col('p', 'Politics', 4)

  it('spreads the items that are not mastered over the days left', () => {
    const [row] = buildExamPlan({ collections: [history, politics], examDates: { History: day(5) }, progress: none, doneToday: new Set(), now })
    expect(row).toMatchObject({ subject: 'History', total: 10, notMastered: 10, daysLeft: 5, perDay: 2, doneToday: 0, left: 2 })
  })

  it('rounds the daily quota up', () => {
    const [row] = buildExamPlan({ collections: [history], examDates: { History: day(3) }, progress: none, doneToday: new Set(), now })
    expect(row.perDay).toBe(4)
  })

  it('does not count mastered items and subtracts what was done today', () => {
    // two correct answers in a row = mastered
    const m1 = applyResult(applyResult(emptyProgress('h', 'h-1'), true, { now }), true, { now })
    const done = new Set(['h::h-1', 'h::h-2'])
    const [row] = buildExamPlan({ collections: [history], examDates: { History: day(3) }, progress: store([m1]), doneToday: done, now })
    expect(row.notMastered).toBe(9)
    expect(row.perDay).toBe(3)
    expect(row.doneToday).toBe(2)
    expect(row.left).toBe(1)
  })

  it('on the exam day or after it, the whole backlog is today and the quota is never negative', () => {
    const rows = buildExamPlan({
      collections: [history, politics],
      examDates: { History: day(0), Politics: day(-2) },
      progress: none,
      doneToday: new Set(['p::p-1', 'p::p-2', 'p::p-3', 'p::p-4', 'p::p-5']),
      now,
    })
    const p = rows.find((r) => r.subject === 'Politics')!
    expect(p.daysLeft).toBe(-2)
    expect(p.left).toBe(0)
    expect(rows.find((r) => r.subject === 'History')).toMatchObject({ daysLeft: 0, perDay: 10 })
  })

  it('skips subjects without a date and lists the nearest exam first', () => {
    const rows = buildExamPlan({ collections: [history, politics], examDates: { History: day(9), Politics: day(2) }, progress: none, doneToday: new Set(), now })
    expect(rows.map((r) => r.subject)).toEqual(['Politics', 'History'])
    expect(buildExamPlan({ collections: [history], examDates: {}, progress: none, doneToday: new Set(), now })).toEqual([])
  })

  it('counts due items', () => {
    const due = applyResult(emptyProgress('h', 'h-1'), true, { now: new Date(2026, 0, 1) })
    const [row] = buildExamPlan({ collections: [history], examDates: { History: day(5) }, progress: store([due]), doneToday: new Set(), now })
    expect(row.needReview).toBe(1)
  })
})

describe('suggested daily goal', () => {
  const row = (perDay: number, daysLeft = 5, notMastered = 10): ExamPlanRow => ({ subject: 's', total: 10, notMastered, needReview: 0, daysLeft, perDay, doneToday: 0, left: perDay })
  it('adds up the quotas of upcoming exams and rounds up to 5', () => {
    expect(suggestDailyGoal([row(12), row(7)])).toBe(20)
  })
  it('ignores exams that are today, past, or already fully mastered', () => {
    expect(suggestDailyGoal([row(30, 0), row(30, -1), row(30, 5, 0)])).toBeNull()
    expect(suggestDailyGoal([row(1)])).toBe(5)
  })
  it('is null with no dates at all', () => {
    expect(suggestDailyGoal([])).toBeNull()
  })
})
