import { expect, it } from 'vitest'
import type { ActivityRecord, ProgressRecord } from '../../types'
import { findDoubles, planDoubleRepair } from './doubles'
import { applyResult, emptyProgress } from './srs'

const T = new Date('2026-12-01T08:00:00.000Z').getTime()
const DAY = 86_400_000
let id = 0
const act = (itemId: string, ms: number, correct = true, kind: ActivityRecord['kind'] = 'quiz'): ActivityRecord => ({
  id: ++id, ts: new Date(T + ms).toISOString(), collectionId: 'c', itemId, kind, result: correct ? 'correct' : 'incorrect',
})
/** the record the app itself arrives at after these answers */
const study = (itemId: string, answers: [ms: number, correct: boolean][], scheduler: 'leitner' | 'fsrs' = 'leitner') =>
  answers.reduce<ProgressRecord>((p, [ms, ok]) => applyResult(p, ok, { now: new Date(T + ms), scheduler }), emptyProgress('c', itemId))
const mapOf = (...ps: ProgressRecord[]) => new Map(ps.map((p) => [p.key, p]))

it('finds only the second record of one answer', () => {
  const twice = act('a', 4)
  expect(findDoubles([act('a', 0), act('b', 2), twice])).toEqual([twice])
  // answered again in a later quiz, two results, and cards rated by hand are all real answers
  expect(findDoubles([act('a', 0), act('a', 5000), act('b', 0), act('b', 3, false), act('d', 0, true, 'flashcard'), act('d', 3, true, 'flashcard')])).toEqual([])
})

it('gives the record the single answer would have given', () => {
  const doubles = findDoubles([act('a', 0), act('a', 4), act('b', 0, false), act('b', 4, false)])
  const fixed = planDoubleRepair(mapOf(study('a', [[0, true], [4, true]]), study('b', [[0, false], [4, false]])), doubles)
  expect(fixed.map(({ correct, incorrect, level }) => ({ correct, incorrect, level }))).toEqual([
    { correct: 1, incorrect: 0, level: 1 },
    { correct: 0, incorrect: 1, level: 1 },
  ])
  expect(new Date(fixed[0].nextReview!).getTime()).toBe(T + 4 + DAY)
})

it('keeps the box and the date where they cannot be worked out', () => {
  const doubles = findDoubles([act('a', 0), act('a', 4)])
  const later = study('a', [[0, true], [4, true], [3 * DAY, true]])
  expect(planDoubleRepair(mapOf(later), doubles)).toEqual([{ ...later, correct: 2 }])
  const top = { ...study('a', [[0, true], [4, true]]), level: 5, correct: 6 }
  expect(planDoubleRepair(mapOf(top), doubles)).toEqual([{ ...top, correct: 5 }])
  const fsrs = study('a', [[0, true], [4, true]], 'fsrs')
  expect(planDoubleRepair(mapOf(fsrs), doubles)).toEqual([{ ...fsrs, correct: 1, level: 1 }])
  expect(planDoubleRepair(new Map(), doubles)).toEqual([])
})

it('repairs a twin only when the doubled answer is its latest', () => {
  const doubles = findDoubles([act('a', 0), act('a', 4)])
  const twins = () => ['c::t', 'c::u']
  const own = study('a', [[0, true], [4, true]])
  const fixed = planDoubleRepair(mapOf(own, study('t', [[0, true], [4, true]]), study('u', [[DAY, true], [2 * DAY, true]])), doubles, twins)
  expect(fixed.map((p) => [p.itemId, p.correct, p.level])).toEqual([['a', 1, 1], ['t', 1, 1]])
})
