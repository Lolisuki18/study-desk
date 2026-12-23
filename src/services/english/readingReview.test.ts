// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { parseTask, toPassage, type ReadingTask } from './englishTasks'
import { duePassages, trackReading } from './readingReview'
import { isReadingCorrect } from './readingLab'

const day = (n: number) => new Date(2026, 0, 1 + n, 12)
const parsed = (questions: object[]) => parseTask({ skill: 'reading', title: 'T', passage: 'x', questions })
const p = toPassage(parsed([
  { statement: 'One', correct: 'TRUE' },
  { statement: 'Pick', options: ['a', 'b'], correct: 'b' },
  { statement: 'Fill ___', answers: ['two hours', '2 hours'] },
]).task as ReadingTask)

beforeEach(() => {
  localStorage.clear()
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
})

it('marks the three kinds of question', () => {
  const [tf, choice, gap] = p.questions
  expect([isReadingCorrect(tf, 'TRUE'), isReadingCorrect(tf, 'FALSE'), isReadingCorrect(tf)]).toEqual([true, false, false])
  expect([isReadingCorrect(choice, 'B'), isReadingCorrect(choice, 'A')]).toEqual([true, false])
  expect([isReadingCorrect(gap, ' Two  hours. '), isReadingCorrect(gap, '2 hours'), isReadingCorrect(gap, 'two'), isReadingCorrect(gap, '')]).toEqual([true, true, false, false])
})

it('refuses a question whose answer cannot be read', () => {
  const bad = (q: object) => parsed([q]).errors[0]
  expect(bad({ statement: 'x', options: ['a', 'b'], correct: 'C' })).toContain('A, B')
  expect(bad({ statement: 'x', options: ['a'], correct: 'A' })).toContain('2 đến 8')
  expect(bad({ statement: 'no gap', answers: ['a'] })).toContain('___')
  expect(bad({ statement: 'x ___', answers: [] })).toContain('ít nhất một')
  expect(bad({ statement: 'x ___', answers: ['a'], options: ['a', 'b'] })).toContain('một trong hai')
})

it('brings back only the wrong questions, and forgets those whose passage is gone', () => {
  trackReading(p.id, [{ question: p.questions[0], correct: true }, { question: p.questions[1], correct: false }], day(0))
  expect(duePassages([p], day(0)).map((x) => x.questions.map((q) => q.statement))).toEqual([['Pick']])
  expect(duePassages([], day(0))).toEqual([])
  trackReading(p.id, [{ question: p.questions[1], correct: true }], day(0))
  expect(duePassages([p], day(2))).toEqual([])
  expect(duePassages([p], day(3))).toHaveLength(1)
})
