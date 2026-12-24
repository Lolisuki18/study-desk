// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { Item } from '../../types'
import { validateCollection } from '../../utils/validate'
import { readXlsx, writeXlsx } from '../../utils/xlsx'
import { parseRawText, toDeck } from './rawParser'
import { SHEET_SAMPLES, itemsToRows, parseCsv, readSheetFile, rowsToItems, toCsv } from './sheet'

const deck = (items: Item[]) => toDeck(items, { title: 'Thử', subject: 'Thử', description: '-', note: '-' })
const contents = (items: Item[]) => items.map((i) => JSON.parse(JSON.stringify(i.content)))

it('reads a file saved by Excel itself: packed, shared strings, a formula, line breaks, dates', async () => {
  const res = await readSheetFile('de.XLSX', new Uint8Array(readFileSync('src/test/from-excel.xlsx')))
  expect(res.skipped).toBe(0)
  expect(res.warnings.join()).toMatch(/ô D5 thành ngày tháng/)
  expect(res.items).toHaveLength(5)
  expect(res.items[0].content).toMatchObject({ question: 'Thủ đô của Việt Nam là thành phố nào?', answer: 'B' })
  expect(res.items[2]).toMatchObject({ type: 'true-false', content: { answer: true } })
  expect(res.items[3].content).toMatchObject({ options: [{ key: 'A', text: '3/2' }, { key: 'B', text: '1930' }, { key: 'C', text: '11/2/1930' }], answer: 'A' })
  expect(res.items[4].content).toMatchObject({ question: 'Dong 1\nDong 2', options: [{ key: 'A', text: '0.5' }, { key: 'B', text: 'x & y' }] })
})

it('gives samples that can be uploaded as they are', async () => {
  for (const s of SHEET_SAMPLES) {
    const fromExcel = await readSheetFile('a.xlsx', writeXlsx(s.rows))
    const fromCsv = await readSheetFile('a.csv', new TextEncoder().encode(toCsv(s.rows)))
    expect([fromExcel.warnings, fromExcel.items.length]).toEqual([[], s.rows.length - 1])
    expect(fromCsv.items).toEqual(fromExcel.items)
    expect(validateCollection(deck(fromExcel.items)).ok).toBe(true)
  }
})

it('writes every type of item and reads the same thing back', async () => {
  const items: Item[] = [
    { id: '1', type: 'vocabulary', content: { term: 'tall', meaning: 'cao; "lớn", <to>', example: 'A & B', synonyms: ['high, up', 'big'] } },
    { id: '2', type: 'multiple-choice', content: { question: '=1+1?', options: [{ key: 'A', text: '2' }, { key: 'B', text: '3/2' }], answer: 'A' } },
    { id: '3', type: 'true-false', content: { statement: 'Sai?', answer: false, explanation: 'x' } },
    { id: '4', type: 'theory', content: { concept: 'K', definition: 'Đ', points: ['một', 'hai'] } },
    { id: '5', type: 'programming', content: { concept: 'for', definition: 'lặp', code: 'for (;;) {\n  a;\n}', language: 'c' } },
  ]
  const rows = itemsToRows(items)
  expect(contents(rowsToItems((await readXlsx(writeXlsx(rows))).rows).items)).toEqual(contents(items))
  expect(contents(rowsToItems(parseCsv(toCsv(rows))).items)).toEqual(contents(items))
})

it('leaves out what it cannot read for certain, and says which row', () => {
  const head = ['Câu hỏi', 'A', 'B', 'Đáp án']
  const res = rowsToItems([head, ['Hỏi 1', 'x', 'y', ''], ['Hỏi 2', 'x', 'y', 'C'], [], ['Hỏi 3', '', '', 'có lẽ'], ['Hỏi 4', 'x', 'y', 'b']])
  expect(res.items.map((i) => i.source?.ref)).toEqual(['Dòng 6'])
  expect(res.skipped).toBe(3)
  expect(res.warnings.map((w) => w.split(':')[0])).toEqual(['Dòng 2', 'Dòng 3', 'Dòng 5'])
  expect(rowsToItems([['Thủ đô là gì?', 'Huế', 'Hà Nội', 'B']]).items).toEqual([]) // no column names: not a word list
})

it('says what to do with a file it cannot open', async () => {
  await expect(readSheetFile('a.xls', new Uint8Array())).rejects.toThrow(/\.xlsx/)
  await expect(readSheetFile('a.xlsx', new Uint8Array(50))).rejects.toThrow(/Không mở được/)
  await expect(readSheetFile('a.csv', new Uint8Array([0x54, 0xf4, 0x69, 0x2c]))).rejects.toThrow(/UTF-8/)
})

it('reads the semicolons of a Vietnamese Excel', () => {
  expect(contents(rowsToItems(parseCsv('\uFEFFTừ;Nghĩa\r\ntall;"cao, lớn"\r\n')).items)).toEqual([{ term: 'tall', meaning: 'cao, lớn' }])
})

it('reads pasted word lists: from Excel or Quizlet, and typed with dashes', () => {
  const words = (t: string) => contents(parseRawText(t).collection.items)
  expect(words('tall\tcao\tHe is tall.\ngive up\ttừ bỏ')).toEqual([{ term: 'tall', meaning: 'cao', example: 'He is tall.' }, { term: 'give up', meaning: 'từ bỏ' }])
  expect(words('Từ\tPhiên âm\tNghĩa\ntall\t/tɔːl/\tcao')).toEqual([{ term: 'tall', meaning: 'cao', pronunciation: '/tɔːl/' }])
  expect(words('tall - cao - He is tall.\nshort – /ʃɔːt/ – thấp\nbank - ngân hàng - bờ sông')).toEqual([
    { term: 'tall', meaning: 'cao', example: 'He is tall.' },
    { term: 'short', meaning: 'thấp', pronunciation: '/ʃɔːt/' },
    { term: 'bank', meaning: 'ngân hàng - bờ sông' }, // no word in it: not an example
  ])
  // tabs inside ordinary questions change nothing
  expect(parseRawText('Câu 1:\tHỏi?\nA.\tx\nB.\ty\nĐáp án:\tA').collection.items[0].content).toMatchObject({ question: 'Hỏi?', answer: 'A' })
})
