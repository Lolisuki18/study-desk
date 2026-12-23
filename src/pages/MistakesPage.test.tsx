// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import FirstSteps from '../components/dashboard/FirstSteps'
import { ProgressProvider, useProgress } from '../features/learning/ProgressContext'
import { TFNG_DRILLS } from '../services/english/readingLab'
import { trackListening } from '../services/english/listeningReview'
import { trackReading } from '../services/english/readingReview'
import { loadSettings } from '../services/storage/settings'
import MistakesPage from './MistakesPage'

beforeEach(() => {
  localStorage.clear()
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
})
afterEach(cleanup)
const mount = async (ui: React.ReactElement) => {
  render(<MemoryRouter><ToastProvider><ProgressProvider>{ui}</ProgressProvider></ToastProvider></MemoryRouter>)
  await act(() => new Promise((r) => setTimeout(r, 50)))
}

it('shows no filters when nothing was answered wrong', async () => {
  await mount(<MistakesPage />)
  expect(screen.getByText('Chưa có câu sai nào')).toBeTruthy()
  expect(screen.queryByText(/Lọc lý do sai/)).toBeNull()
  expect(screen.queryByText(/Làm lại/)).toBeNull()
})

it('lists wrong listening and reading questions, with the way to review them', async () => {
  trackListening({ form: { label: 'City', spokenText: 'In Leeds.', answer: 'Leeds' } }, 'UK', false)
  const p = TFNG_DRILLS[0]
  trackReading(p.id, [{ question: p.questions[0], correct: false }])
  await mount(<MistakesPage />)
  expect(screen.getByText(/Câu nghe làm sai \(1\)/)).toBeTruthy()
  expect(screen.getByText(p.questions[0].statement)).toBeTruthy()
  expect(screen.getAllByText('Ôn 1 câu đến hạn').map((l) => l.getAttribute('href'))).toEqual(['/english?tab=listening', '/english?tab=reading'])
  expect(screen.queryByText('Chưa có câu sai nào')).toBeNull()
})

it('guides a new learner until the first answer', async () => {
  const Answer = () => {
    const { record } = useProgress()
    return <button onClick={() => record([{ collectionId: 'a', itemId: 'b', correct: true }], 'quiz')}>trả lời</button>
  }
  await mount(<><FirstSteps onGoal={() => {}} /><Answer /></>)
  fireEvent.click(screen.getByText(/60 · /))
  expect(loadSettings().dailyGoal).toBe(60)
  const deck = screen.getByLabelText('Học từ mới của bộ nào trước') as HTMLSelectElement
  fireEvent.change(deck, { target: { value: 'topic-city' } })
  expect([deck.value, loadSettings().newFrom]).toEqual(['topic-city', 'topic-city'])
  fireEvent.click(screen.getByText('trả lời'))
  expect(screen.queryByText('Bắt đầu trong 3 bước')).toBeNull()
})
