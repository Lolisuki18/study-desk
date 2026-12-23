// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { reviewLesson, trackListening } from './listeningReview'

const day = (n: number) => new Date(2026, 0, 1 + n, 12)
const q = { form: { label: 'City', spokenText: 'In Leeds.', answer: 'Leeds' } }

beforeEach(() => {
  localStorage.clear()
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
})

it('ignores a question answered right the first time', () => {
  trackListening(q, 'UK', true, day(0))
  expect(reviewLesson(day(400))).toBeUndefined()
})

it('brings a wrong one back at once, then after longer and longer waits, and lets it go at the end', () => {
  trackListening(q, 'US', false, day(0))
  expect(reviewLesson(day(0))).toMatchObject({ accent: 'US', form: [q.form], dictation: [] })

  let at = 0
  for (const wait of [3, 7, 14, 30]) {
    trackListening(q, 'UK', true, day(at))
    expect(reviewLesson(day(at + wait - 1))).toBeUndefined()
    trackListening(q, 'UK', true, day(at + wait - 1)) // practising early does not lengthen the wait
    at += wait
    expect(reviewLesson(day(at))?.form).toHaveLength(1)
  }
  trackListening(q, 'UK', true, day(at))
  expect(reviewLesson(day(at + 400))).toBeUndefined()
})

it('starts over after another mistake, and survives a reload', () => {
  trackListening({ dictation: { text: 'Hello there.' } }, 'UK', false, day(0))
  trackListening({ dictation: { text: 'Hello there.' } }, 'UK', true, day(0))
  trackListening({ dictation: { text: 'Hello there.' } }, 'UK', false, day(1))
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
  expect(reviewLesson(day(1))?.dictation).toEqual([{ text: 'Hello there.' }])
})
