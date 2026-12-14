import { describe, expect, it } from 'vitest'
import type { Collection, Entry, Item } from '../types'
import { findConfusablePairs, interleavePairs } from './confusables'

const opts = (...t: string[]) => t.map((text, i) => ({ key: 'ABCD'[i], text }))
const mc = (id: string, question: string, answers: string[], right = 0): Item => ({
  id,
  type: 'multiple-choice',
  content: { question, options: opts(...answers), answer: 'ABCD'[right] },
})
const tf = (id: string, statement: string, answer: boolean): Item => ({ id, type: 'true-false', content: { statement, answer } })
const col = (id: string, items: Item[]): Collection => ({ id, title: id, subject: 'S', contentType: 'mixed', description: '', items })
const entries = (...cs: Collection[]): Entry[] => cs.flatMap((c) => c.items.map((item) => ({ collection: c, item })))

const Q1 = 'Cuộc cách mạng tháng Mười Nga năm 1917 do chính đảng nào lãnh đạo giành chính quyền'
const Q2 = 'Cuộc cách mạng tháng Hai Nga năm 1917 do chính đảng nào lãnh đạo giành chính quyền'

describe('confusable pairs', () => {
  it('pairs two questions worded alike with different answers', () => {
    const c = col('c', [mc('a', Q1, ['Bônsêvích', 'Menxêvích', 'Dân chủ', 'Xã hội']), mc('b', Q2, ['Menxêvích', 'Bônsêvích', 'Dân chủ', 'Xã hội'])])
    const pairs = findConfusablePairs(entries(c))
    expect(pairs).toHaveLength(1)
    expect(pairs[0].similarity).toBeGreaterThan(0.6)
  })

  it('does not pair an exact copy or two questions with the same answer', () => {
    const copy = col('c', [mc('a', Q1, ['Bônsêvích', 'Menxêvích', 'Dân chủ', 'Xã hội']), mc('b', Q1, ['Bônsêvích', 'Menxêvích', 'Dân chủ', 'Xã hội'])])
    expect(findConfusablePairs(entries(copy))).toEqual([])
    const same = col('d', [mc('a', Q1, ['Bônsêvích', 'Menxêvích', 'Dân chủ', 'Xã hội']), mc('b', Q2, ['Bônsêvích', 'Khác', 'Dân chủ', 'Xã hội'])])
    expect(findConfusablePairs(entries(same))).toEqual([])
  })

  it('works across decks and for true/false statements with opposite answers', () => {
    const a = col('a', [tf('1', 'Đảng Cộng sản Việt Nam ra đời vào mùa xuân năm 1930 tại Hương Cảng Trung Quốc', true)])
    const b = col('b', [tf('1', 'Đảng Cộng sản Việt Nam ra đời vào mùa thu năm 1930 tại Hương Cảng Trung Quốc', false)])
    expect(findConfusablePairs(entries(a, b))).toHaveLength(1)
  })

  it('ignores unrelated and very short questions', () => {
    const c = col('c', [mc('a', Q1, ['A', 'B']), mc('b', 'Thủ đô của nước Pháp nằm ở thành phố nào hiện nay', ['Paris', 'Lyon']), mc('s1', 'Ai là ai', ['x', 'y']), mc('s2', 'Ai là ai nhỉ', ['y', 'x'])])
    expect(findConfusablePairs(entries(c))).toEqual([])
  })

  it('interleaves the pairs side by side without repeating a card', () => {
    const c = col('c', [mc('a', Q1, ['Bônsêvích', 'Menxêvích', 'Dân chủ', 'Xã hội']), mc('b', Q2, ['Menxêvích', 'Bônsêvích', 'Dân chủ', 'Xã hội'])])
    const list = interleavePairs(findConfusablePairs(entries(c)))
    expect(list.map((e) => e.item.id)).toEqual(['a', 'b'])
  })
})
