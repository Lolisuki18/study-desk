// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { getCollection } from '../../data'
import { mergeBackups } from '../storage/backupMerge'
import { MY_WORDS_ID, getCustomCollections, saveCustomCollections } from '../storage/customCollections'
import type { BackupFile, Collection } from '../../types'
import { deleteWord, getMyWords, saveWord, selectedWord } from './myWords'

beforeEach(() => void saveCustomCollections([]))

it('makes a deck the whole app can study, updates a word in place and removes an empty deck', () => {
  saveWord({ term: 'Reef', meaning: 'rạn san hô' })
  saveWord({ term: 'look after', meaning: 'chăm sóc' })
  expect(saveWord({ term: ' reef ', meaning: 'đá ngầm' }).replaced).toBe(true)
  expect(getMyWords().map((w) => [w.id, w.content.meaning])).toEqual([['look after', 'chăm sóc'], ['reef', 'đá ngầm']])
  expect(getCollection(MY_WORDS_ID)?.items).toHaveLength(2)
  deleteWord('reef')
  deleteWord('look after')
  expect(getCustomCollections()).toEqual([])
  expect(getCollection(MY_WORDS_ID)).toBeUndefined()
})

it('keeps the words saved on both devices when merging', () => {
  const file = (...terms: string[]): BackupFile => {
    saveCustomCollections([])
    terms.forEach((term) => saveWord({ term, meaning: 'x' }))
    return { app: 'personal-study-hub', version: 1, exportedAt: '', progress: [], activity: [], exams: [], notes: [], customCollections: getCustomCollections() as Collection[] }
  }
  const merged = mergeBackups(file('one', 'two'), file('two', 'three')).customCollections!
  expect(merged).toHaveLength(1)
  expect(merged[0].items.map((i) => i.id).sort()).toEqual(['one', 'three', 'two'])
})

it('offers English words and short phrases only', () => {
  expect(selectedWord(' "volunteers," ')).toBe('volunteers')
  expect(selectedWord('look\n after')).toBe('look after')
  expect(selectedWord("neighbour's well-being")).toBe("neighbour's well-being")
  for (const no of ['', 'a', '42', 'tình nguyện viên', 'one two three four five six seven', 'end. Next']) expect(selectedWord(no), no).toBeUndefined()
})
