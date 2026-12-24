import { expect, it } from 'vitest'
import type { Item } from '../../types'
import { mergeDeck } from './mergeDeck'
import { toDeck } from './rawParser'

const word = (id: string, term: string, meaning: string, example?: string): Item => ({ id, type: 'vocabulary', content: { term, meaning, example } })
const mc = (id: string, question: string, a: string, b: string, answer = 'A'): Item => ({ id, type: 'multiple-choice', content: { question, options: [{ key: 'A', text: a }, { key: 'B', text: b }], answer } })
const deck = (items: Item[]) => toDeck(items, { title: 'T', subject: 'S', description: '-', note: '-' })

it('updates known words in place, keeps what the new version leaves out, adds the rest', () => {
  const old = deck([word('a', 'tall', 'cao', 'He is tall.'), word('b', 'short', 'thấp'), word('c', 'gone', 'mất')])
  const r = mergeDeck(old, [word('v-001', ' Tall', 'cao lớn'), word('v-002', 'short', 'thấp'), word('v-003', 'thin', 'gầy')], 'x')
  expect([r.added, r.updated, r.same]).toEqual([1, 1, 1])
  expect(r.deck.items.map((i) => i.id)).toEqual(['a', 'b', 'c', 'them-x-3'])
  expect(r.deck.items[0].content).toMatchObject({ meaning: 'cao lớn', example: 'He is tall.' })
  expect([r.deck.id, r.deck.title]).toEqual([old.id, old.title])
})

it('does not mix up questions that share their wording', () => {
  const old = deck([mc('1', 'Chọn câu đúng', 'x', 'y'), mc('2', 'Chọn câu đúng', 'p', 'q'), mc('3', 'Thủ đô?', 'Huế', 'Hà Nội')])
  const r = mergeDeck(old, [mc('n1', 'Chọn câu đúng', 'p', 'q', 'B'), mc('n2', 'Chọn câu đúng', 'm', 'n'), mc('n3', 'Thủ đô?', 'Huế', 'TP. Hà Nội', 'B')], 'x')
  expect(r.deck.items.map((i) => i.id)).toEqual(['1', '2', '3', 'them-x-2'])
  expect(r.deck.items[0]).toEqual(old.items[0])
  expect(r.deck.items[1].content).toMatchObject({ answer: 'B' })
  expect(r.deck.items[2].content).toMatchObject({ answer: 'B' }) // the only one with this wording: a corrected option
  expect(r.deck.contentType).toBe('multiple-choice')
  expect(mergeDeck(old, [word('w', 'tall', 'cao')]).deck.contentType).toBe('mixed')
})

it('keeps the two meanings of a word apart', () => {
  const old = deck([word('1', 'bank', 'ngân hàng'), word('2', 'bank', 'bờ sông')])
  const r = mergeDeck(old, [word('n', 'bank', 'bờ sông', 'On the bank.'), word('m', 'bank', 'dãy')], 'x')
  expect(r.deck.items.map((i) => [i.id, i.type === 'vocabulary' && i.content.meaning])).toEqual([['1', 'ngân hàng'], ['2', 'bờ sông'], ['them-x-2', 'dãy']])
})
