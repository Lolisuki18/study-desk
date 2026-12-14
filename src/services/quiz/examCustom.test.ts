// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CUSTOM, loadCustom, sanitizeCustom, saveCustom } from './examCustom'

beforeEach(() => localStorage.clear())

describe('custom exam settings', () => {
  it('gives the defaults for a subject never saved', () => {
    expect(loadCustom('Triết')).toEqual(DEFAULT_CUSTOM)
  })

  it('remembers each subject separately', () => {
    saveCustom('A', { chapters: ['Chương 1'], pool: 'weak', count: 10, minutes: 15 })
    saveCustom('B', { chapters: [], pool: 'unseen', count: 40, minutes: 0 })
    expect(loadCustom('A')).toEqual({ chapters: ['Chương 1'], pool: 'weak', count: 10, minutes: 15 })
    expect(loadCustom('B').pool).toBe('unseen')
  })

  it('repairs bad stored values instead of breaking the page', () => {
    expect(sanitizeCustom({ chapters: [1, 'Chương 2', null], pool: 'nope', count: -5, minutes: 'x' })).toEqual({ chapters: ['Chương 2'], pool: 'all', count: 1, minutes: 30 })
    expect(sanitizeCustom(null)).toEqual(DEFAULT_CUSTOM)
    expect(sanitizeCustom({ count: 9999 }).count).toBe(200)
  })

  it('survives corrupt JSON', () => {
    localStorage.setItem('psh.exam.custom', '{broken')
    expect(loadCustom('A')).toEqual(DEFAULT_CUSTOM)
  })
})
