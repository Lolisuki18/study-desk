// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { getExtras, mergeExtras, restoreExtras } from './extras'
import { getStarredSet } from './starred'
import { addCustomCollection, getCustomCollections } from './customCollections'

beforeEach(() => localStorage.clear())
const J = JSON.stringify

describe('extras in the backup', () => {
  it('restores what was exported and ignores unknown or damaged entries', () => {
    localStorage.setItem('psh.settings', '{"dailyGoal":30}')
    localStorage.setItem('psh.scratchpad.text', 'ghi chú')
    localStorage.setItem('psh.kokoro.other', 'x')
    const saved = getExtras()
    expect(saved).toEqual({ 'psh.settings': '{"dailyGoal":30}', 'psh.scratchpad.text': 'ghi chú' })
    localStorage.clear()
    restoreExtras({ ...saved, 'psh.starred_items': '{oops', evil: '1' })
    expect(localStorage.getItem('psh.settings')).toBe('{"dailyGoal":30}')
    expect(localStorage.getItem('psh.starred_items')).toBeNull()
    expect(localStorage.getItem('evil')).toBeNull()
  })

  it('merges both devices without dropping either side', () => {
    const m = mergeExtras(
      { 'psh.starred_items': J(['a', 'b']), 'psh.ielts.sprint_high': '5', 'psh.settings': J({ theme: 'dark', examDates: { A: '1' } }), 'psh.essay_drafts': J({ p: { text: 'cũ', at: '2026-01-01' } }) },
      { 'psh.starred_items': J(['b', 'c']), 'psh.ielts.sprint_high': '9', 'psh.settings': J({ theme: 'light', examDates: { B: '2' } }), 'psh.essay_drafts': J({ p: { text: 'mới', at: '2026-02-01' } }) },
    )
    expect(JSON.parse(m['psh.starred_items'])).toEqual(['a', 'b', 'c'])
    expect(m['psh.ielts.sprint_high']).toBe('9')
    expect(JSON.parse(m['psh.settings'])).toEqual({ theme: 'dark', examDates: { A: '1', B: '2' } })
    expect(JSON.parse(m['psh.essay_drafts']).p.text).toBe('mới')
  })
})

describe('another tab', () => {
  const otherTab = (key: string, value: string) => {
    localStorage.setItem(key, value)
    window.dispatchEvent(new StorageEvent('storage', { key }))
  }
  const deck = (id: string) => ({ id, title: id, subject: 'S', description: 'd', contentType: 'theory', items: [{ id: '1', type: 'theory', content: { concept: 'c', definition: 'd' } }] })

  it('its stars and decks are seen, and survive the next save here', () => {
    expect(getStarredSet().size).toBe(0)
    otherTab('psh.starred_items', J(['c::1']))
    expect(getStarredSet().has('c::1')).toBe(true)

    expect(addCustomCollection(deck('mot') as never).ok).toBe(true)
    const key = Object.keys(localStorage).find((k) => localStorage.getItem(k)!.includes('"mot"'))!
    otherTab(key, J([...JSON.parse(localStorage.getItem(key)!), deck('hai')]))
    expect(addCustomCollection(deck('ba') as never).ok).toBe(true)
    expect(getCustomCollections().map((c) => c.id).sort()).toEqual(['ba', 'hai', 'mot'])
  })
})
