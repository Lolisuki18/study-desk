// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../ui'
import { ProgressProvider, useProgress } from '../../features/learning/ProgressContext'
import { CambridgeBankViewer } from './CambridgeBankViewer'
import { IeltsMiniTest } from './IeltsMiniTest'
import { ReadingLab } from './ReadingLab'
import { BUNDLED_PASSAGES } from '../../services/english/readingReview'

let exams: ReturnType<typeof useProgress>['exams'] = []
let activity: ReturnType<typeof useProgress>['activity'] = []
let loaded = false
function Spy() {
  ;({ exams, activity, loaded } = useProgress())
  return null
}
/** Until the database is read: a fixed wait is too short on a busy machine. */
const ready = async () => {
  for (let i = 0; i < 200 && !loaded; i++) await act(() => new Promise((r) => setTimeout(r, 20)))
  expect(loaded).toBe(true)
}
const mount = async (ui: React.ReactElement) => {
  loaded = false
  render(<MemoryRouter><ToastProvider><ProgressProvider>{ui}<Spy /></ProgressProvider></ToastProvider></MemoryRouter>)
  await ready()
}
const reviewed = () => Object.keys(JSON.parse(localStorage.getItem('psh.reading_review') ?? '{}'))

beforeEach(() => {
  localStorage.clear()
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
  window.scrollTo = () => {}
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('hides a bilingual answer until the question is tried, and schedules a wrong one', async () => {
  await mount(<CambridgeBankViewer />)
  expect(screen.queryByText(/Đáp án đúng/)).toBeNull()
  fireEvent.click(screen.getAllByRole('button', { name: 'TRUE' })[0]) // the first statement is FALSE
  expect(screen.getAllByText(/Đáp án đúng/)).toHaveLength(1)
  expect(reviewed()).toHaveLength(1)
})

it('keeps reading answers until they are handed in', async () => {
  await mount(<ReadingLab />)
  const first = () => screen.getAllByRole('button', { name: 'FALSE' })[0]
  const plain = first().className
  fireEvent.click(first())
  const chosen = first().className
  expect(chosen).not.toBe(plain)
  cleanup()
  await mount(<ReadingLab />)
  expect(first().className).toBe(chosen)
  fireEvent.click(screen.getByText(/^Nộp bài/))
  cleanup()
  await mount(<ReadingLab />)
  expect(first().className).toBe(plain)
})

it('marks the short test once: empty answers cost points but are not scheduled', async () => {
  await mount(<IeltsMiniTest onExit={() => {}} />)
  const before = activity.length // the database is shared by the tests of this file
  fireEvent.change(screen.getAllByPlaceholderText('Gõ thông tin nghe được')[0], { target: { value: 'chắc chắn sai' } })
  fireEvent.click(screen.getByText('Đọc 1'))
  const p = BUNDLED_PASSAGES.find((x) => screen.queryByText(x.title))!
  fireEvent.click(screen.getAllByRole('button', { name: p.questions[0].correct })[0])
  expect(screen.queryByText(/Đúng tuyệt đối/)).toBeNull()
  fireEvent.click(screen.getByText('Đọc 2'))
  fireEvent.click(screen.getByText('Nộp bài'))
  fireEvent.click(screen.getAllByRole('button', { name: 'Nộp bài' }).at(-1)!)
  await act(() => new Promise((r) => setTimeout(r, 50)))
  expect(exams.at(-1)).toMatchObject({ collectionId: 'english-mini-test', correct: 1 })
  expect(activity.slice(before).map((a) => [a.kind, a.result])).toEqual([['listening', 'incorrect'], ['reading', 'correct']])
  expect(reviewed()).toEqual([])
  expect(Object.keys(JSON.parse(localStorage.getItem('psh.listening_review')!))).toHaveLength(1)
})

it('hands the short test in when the time is up', async () => {
  await mount(<IeltsMiniTest onExit={() => {}} />)
  const before = exams.length
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: Date.now() })
  cleanup()
  loaded = false
  render(<MemoryRouter><ToastProvider><ProgressProvider><IeltsMiniTest onExit={() => {}} /><Spy /></ProgressProvider></ToastProvider></MemoryRouter>)
  await ready()
  act(() => void vi.advanceTimersByTime(60 * 60 * 1000))
  expect(screen.getByText('Kết quả bài ngắn Nghe + Đọc')).toBeTruthy()
  await act(() => new Promise((r) => setTimeout(r, 50)))
  expect(exams).toHaveLength(before + 1)
})
