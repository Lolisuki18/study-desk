// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { defaultSettings, loadSettings } from './settings'

beforeEach(() => localStorage.clear())

describe('loadSettings', () => {
  it('returns the defaults when nothing is saved', () => {
    expect(loadSettings()).toEqual(defaultSettings)
  })

  it('drops saved values of the wrong type and unknown keys, keeps the good ones', () => {
    localStorage.setItem('psh.theme.force_light_default_v3', 'true')
    localStorage.setItem('psh.settings', JSON.stringify({ dailyGoal: 'many', quizCount: 10, examDates: [], bogus: 1, theme: 'dark' }))
    const s = loadSettings() as unknown as Record<string, unknown>
    expect(s.dailyGoal).toBe(defaultSettings.dailyGoal)
    expect(s.quizCount).toBe(10)
    expect(s.examDates).toEqual({})
    expect(s.theme).toBe('dark')
    expect('bogus' in s).toBe(false)
  })

  it('keeps the optional accent, which has no default to compare with', () => {
    localStorage.setItem('psh.theme.force_light_default_v3', 'true')
    localStorage.setItem('psh.settings', JSON.stringify({ accent: 'teal' }))
    expect(loadSettings().accent).toBe('teal')
  })

  it('forces light theme once, then respects a later choice', () => {
    localStorage.setItem('psh.settings', JSON.stringify({ theme: 'dark' }))
    expect(loadSettings().theme).toBe('light')
    localStorage.setItem('psh.settings', JSON.stringify({ theme: 'dark' }))
    expect(loadSettings().theme).toBe('dark')
  })

  it('survives a damaged entry', () => {
    localStorage.setItem('psh.settings', '{not json')
    expect(loadSettings()).toEqual(defaultSettings)
  })
})
