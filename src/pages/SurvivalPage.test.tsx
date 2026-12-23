// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { ProgressProvider } from '../features/learning/ProgressContext'
import type { Collection, Entry } from '../types'
import SurvivalPage from './SurvivalPage'

vi.mock('../utils/confetti', () => ({ fireConfetti: () => {} }))
vi.mock('../data', async (original) => {
  const items = [1, 2, 3, 4].map((n) => ({
    id: `q${n}`,
    type: 'multiple-choice',
    content: { question: `Question number ${n}?`, options: ['A', 'B', 'C', 'D'].map((key) => ({ key, text: `${n}${key}` })), answer: 'A' },
  })) as unknown as Entry['item'][]
  const collection = { id: 'survival-clock', title: 'Test', subject: 'Test', contentType: 'multiple-choice', items } as unknown as Collection
  return { ...(await original<object>()), collections: [collection], allEntries: (): Entry[] => items.map((item) => ({ collection, item })) }
})
afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

it('the clock follows real time, costs one life when it runs out, and starts again with the next question', () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] })
  render(<MemoryRouter><ToastProvider><ProgressProvider><SurvivalPage /></ProgressProvider></ToastProvider></MemoryRouter>)
  fireEvent.click(screen.getByText('Bắt đầu thử thách'))
  const left = () => screen.getByRole('timer').getAttribute('aria-label')
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
  expect(left()).toBe('Còn 15 giây')
  vi.setSystemTime(Date.now() + 9_500) // the page slept, then one tick
  wait(500)
  expect(left()).toBe('Còn 5 giây')
  vi.setSystemTime(Date.now() + 60_000)
  wait(500)
  expect(left()).toBe('Còn 0 giây')
  wait(1000)
  expect(left()).toBe('Còn 0 giây') // stands still while the answer is shown
  wait(300)
  expect(left()).toBe('Còn 15 giây')
  // one question missed: two lives left, so two more misses end the game
  for (let i = 0; i < 2; i++) {
    expect(screen.queryByRole('timer')).toBeTruthy()
    wait(15_500)
    wait(1300)
  }
  expect(screen.queryByRole('timer')).toBeNull()
})
