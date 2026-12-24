import { describe, it, expect } from 'vitest'
import { lookupWord, searchDictionary, OFFLINE_DICTIONARY } from './dictionary'

describe('Offline IELTS Dictionary', () => {
  it('should find exact word match', () => {
    const entry = lookupWord('substantial')
    expect(entry).not.toBeNull()
    expect(entry?.word).toBe('substantial')
  })

  it('should search dictionary by Vietnamese meaning keyword', () => {
    const results = searchDictionary('đáng kể')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].word).toBe('substantial')
  })

  it('should return null for non-existent word', () => {
    const entry = lookupWord('nonexistentwordxyz')
    expect(entry).toBeNull()
  })

  it('finds a word by one of its forms, and does not mistake another word for one', () => {
    const base = { emissions: 'emission', disparities: 'disparity', implemented: 'implement', perceived: 'perceive', exceeding: 'exceed', eliminating: 'eliminate' }
    for (const [form, word] of Object.entries(base)) {
      expect(lookupWord(form)?.word.toLowerCase(), form).toBe(word)
      expect(searchDictionary(form)[0].word.toLowerCase(), form).toBe(word)
    }
    expect(lookupWord('news')).toBeNull()
  })

  it('finds the words of the decks, the word itself before the others', () => {
    expect(lookupWord('Assess')).toMatchObject({ ipa: '/əˈses/', meaningVi: 'đánh giá, ước định' })
    // "evaluate" has it as a synonym
    expect(searchDictionary('assess')[0].word).toBe('assess')
    expect(searchDictionary('đánh giá').map((e) => e.word)).toContain('evaluate')
    const words = searchDictionary('', 1000).map((e) => e.word.toLowerCase())
    expect(new Set(words).size).toBe(words.length)
  })

  it('should have valid fields in all entries', () => {
    for (const item of OFFLINE_DICTIONARY) {
      expect(item.word.length).toBeGreaterThan(0)
      expect(item.ipa.startsWith('/')).toBe(true)
      expect(item.examples.length).toBeGreaterThan(0)
      expect(item.collocations.length).toBeGreaterThan(0)
    }
  })
})
