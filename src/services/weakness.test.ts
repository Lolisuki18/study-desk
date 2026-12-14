import { describe, expect, it } from 'vitest'
import type { ActivityRecord, Collection, Item } from '../types'
import { accuracyByDayPart, accuracyByItemType } from './weakness'

const mc = (id: string): Item => ({ id, type: 'multiple-choice', content: { question: id, options: [{ key: 'A', text: 'a' }], answer: 'A' } })
const tf = (id: string): Item => ({ id, type: 'true-false', content: { statement: id, answer: true } })
const col: Collection = { id: 'c', title: 'c', subject: 's', contentType: 'mixed', description: '', items: [mc('m1'), tf('t1')] }

const act = (itemId: string, ok: boolean, hour = 10): ActivityRecord => ({
  ts: new Date(2026, 0, 5, hour, 30).toISOString(),
  collectionId: 'c',
  itemId,
  kind: 'quiz',
  result: ok ? 'correct' : 'incorrect',
})
const many = (itemId: string, right: number, wrong: number, hour = 10) => [
  ...Array.from({ length: right }, () => act(itemId, true, hour)),
  ...Array.from({ length: wrong }, () => act(itemId, false, hour)),
]

describe('weakness by item type', () => {
  it('ranks the weakest kind first and gives the rate', () => {
    const r = accuracyByItemType([...many('m1', 9, 1), ...many('t1', 5, 5)], [col])
    expect(r.map((b) => b.label)).toEqual(['Đúng / Sai', 'Trắc nghiệm'])
    expect(r[0]).toMatchObject({ total: 10, correct: 5, rate: 0.5 })
  })

  it('leaves out kinds with too few answers and answers of unknown items', () => {
    const r = accuracyByItemType([...many('m1', 3, 2), ...many('ghost', 20, 0)], [col])
    expect(r).toEqual([])
  })
})

describe('weakness by time of day', () => {
  it('groups answers into parts of the day', () => {
    const r = accuracyByDayPart([...many('m1', 8, 2, 9), ...many('m1', 2, 8, 20)])
    expect(r.map((b) => [b.label, b.rate])).toEqual([
      ['Buổi sáng (9–11h)', 0.8],
      ['Buổi tối (18–21h)', 0.2],
    ])
  })

  it('counts late night across midnight in one part', () => {
    const r = accuracyByDayPart([...many('m1', 5, 0, 23), ...many('m1', 0, 5, 2)])
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ label: 'Khuya (22–4h)', total: 10, correct: 5 })
  })

  it('skips parts with too few answers', () => {
    expect(accuracyByDayPart(many('m1', 4, 3, 9))).toEqual([])
  })
})
