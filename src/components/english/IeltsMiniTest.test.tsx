// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../ui'
import { ProgressProvider, useProgress } from '../../features/learning/ProgressContext'
import { CambridgeBankViewer } from './CambridgeBankViewer'
import { IeltsMiniTest } from './IeltsMiniTest'
import { ReadingLab } from './ReadingLab'
import { BUNDLED_PASSAGES } from '../../services/english/readingReview'
import { buildMiniTest, loadMiniDraft } from '../../services/english/miniTest'
import * as speech from '../../utils/speech'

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
  // the passages are drawn at random and differ in length
  const [n1, n2] = loadMiniDraft()!.test.reading.map((r) => r.questions.map((_, i) => i + 1))
  expect(screen.getByRole('dialog').textContent).toContain(`Nghe: câu 2, 3, 4, 5\nĐọc 1: câu ${n1.slice(1).join(', ')}\nĐọc 2: câu ${n2.join(', ')}`)
  fireEvent.click(screen.getAllByRole('button', { name: 'Nộp bài' }).at(-1)!)
  expect(screen.getByText('Mục tiêu hôm nay')).toBeTruthy()
  expect(screen.queryByText(/Hết giờ/)).toBeNull()
  // the log is written to the database first: wait for it, however busy the machine is
  await waitFor(() => expect(activity.slice(before).map((a) => [a.kind, a.result])).toEqual([['listening', 'incorrect'], ['reading', 'correct']]), { timeout: 5000 })
  await waitFor(() => expect(exams.at(-1)).toMatchObject({ collectionId: 'english-mini-test', correct: 1 }), { timeout: 5000 })
  expect(reviewed()).toEqual([])
  expect(Object.keys(JSON.parse(localStorage.getItem('psh.listening_review')!))).toHaveLength(1)
})

it('a question being read out cannot be cut off by starting another one', async () => {
  const speak = vi.spyOn(speech, 'speakEnglishParts').mockImplementation(() => {})
  await mount(<IeltsMiniTest onExit={() => {}} />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Nghe' })[1]) // [0] is the part switcher
  const others = () => screen.getAllByRole<HTMLButtonElement>('button', { name: 'Nghe' }).slice(1)
  expect(screen.getByText('Đang đọc…')).toBeTruthy()
  expect(others().map((b) => b.disabled)).toEqual([true, true, true, true])
  // refused by the browser before a sound came out: the go is given back
  act(() => speak.mock.calls[0][1]!.onEnd!())
  expect(others().map((b) => b.disabled)).toEqual([false, false, false, false, false])
  fireEvent.click(others()[0])
  act(() => {
    speak.mock.calls[1][1]!.onPart!(0)
    speak.mock.calls[1][1]!.onEnd!()
  })
  expect(screen.getByText('Đã nghe')).toBeTruthy()
  expect(others().map((b) => b.disabled)).toEqual([false, false, false, false])
  speak.mockRestore()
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
  expect(screen.getByText(/Hết giờ/)).toBeTruthy()
  vi.useRealTimers()
  await waitFor(() => expect(exams).toHaveLength(before + 1), { timeout: 5000 })
})

it('continues an unfinished short test, and forgets it once handed in', async () => {
  const boxes = () => screen.getAllByPlaceholderText<HTMLInputElement>('Gõ thông tin nghe được')
  await mount(<IeltsMiniTest onExit={() => {}} />)
  fireEvent.change(boxes()[1], { target: { value: 'abc' } })
  const before = loadMiniDraft()!
  cleanup()
  await mount(<IeltsMiniTest onExit={() => {}} />)
  expect(boxes()[1].value).toBe('abc')
  expect(loadMiniDraft()!.test).toEqual(before.test)
  fireEvent.click(screen.getByText('Đọc 2'))
  fireEvent.click(screen.getByText('Nộp bài'))
  fireEvent.click(screen.getAllByRole('button', { name: 'Nộp bài' }).at(-1)!)
  await act(() => new Promise((r) => setTimeout(r, 50)))
  expect(loadMiniDraft()).toBeNull()
})

it('picks what was never done first, then what was done longest ago', () => {
  const log = (collectionId: string, itemId: string, kind: 'reading' | 'listening', ts: string) => ({ collectionId, itemId, kind, ts, result: 'correct' as const })
  const [a, b, ...rest] = BUNDLED_PASSAGES
  const done = [log(`doc:${a.title}`, 'x', 'reading', '2026-02-01'), ...rest.map((p) => log(`doc:${p.title}`, 'x', 'reading', '2026-03-01'))]
  for (let i = 0; i < 20; i++) expect(buildMiniTest([], BUNDLED_PASSAGES, done).reading.map((p) => p.id)).toEqual([b.id, a.id])
  const heard = buildMiniTest([], [], []).listening.map((q) => log('nghe:Bài có sẵn', `Bài nghe: ${q.item.label} (câu 3)`, 'listening', '2026-03-01'))
  const next = buildMiniTest([], [], heard).listening.map((q) => `Bài nghe: ${q.item.label} (câu 3)`)
  expect(next.filter((x) => heard.some((h) => h.itemId === x))).toEqual([])
})
