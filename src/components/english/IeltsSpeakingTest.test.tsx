// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider, useProgress } from '../../features/learning/ProgressContext'
import { SPEAKING_PART1_TOPICS, SPEAKING_PART2_CUE_CARDS } from '../../services/english/speakingLab'
import { SPEAKING_PART3_TOPICS } from '../../services/english/speakingMore'
import { buildSpeakingTest, part3Of } from '../../services/english/speakingTest'
import { ToastProvider } from '../ui'
import { IeltsSpeakingTest } from './IeltsSpeakingTest'

const { said } = vi.hoisted(() => ({ said: [] as { text: string; end: () => void }[] }))
vi.mock('../../utils/speech', async (original) => ({
  ...(await original<object>()),
  stopSpeaking: () => {},
  speakEnglish: (text: string, o: { onEnd: () => void }) => void said.push({ text, end: o.onEnd }),
}))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('keeps part 3 with its card and picks what was practised longest ago', () => {
  const [first, second] = SPEAKING_PART2_CUE_CARDS
  const activity = SPEAKING_PART2_CUE_CARDS.filter((c) => c !== second).map((c) => ({ ts: '2026-12-01T00:00:00Z', collectionId: 'noi', itemId: c.title, kind: 'speaking' as const, result: 'correct' as const }))
  expect(first).not.toBe(second)
  const test = buildSpeakingTest(SPEAKING_PART1_TOPICS, SPEAKING_PART2_CUE_CARDS, SPEAKING_PART3_TOPICS, activity)
  expect(test.find((q) => q.part === 2)!.log).toBe(second.title)
  expect(test.filter((q) => q.part === 3).map((q) => q.text)).toEqual(part3Of(second, SPEAKING_PART3_TOPICS)!.questions.map((q) => q.question))
})

it('asks, times and records every question in turn, and logs only the ones answered', async () => {
  const stopped = vi.fn()
  vi.stubGlobal('MediaRecorder', class {
    state = 'inactive'
    mimeType = 'audio/webm'
    ondataavailable = (_: { data: Blob }) => {}
    onstop = () => {}
    start() { this.state = 'recording' }
    stop() { this.state = 'inactive'; this.ondataavailable({ data: new Blob(['x']) }); this.onstop() }
  })
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop: stopped }] }) } })
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
  let api!: ReturnType<typeof useProgress>
  const Spy = () => ((api = useProgress()), null)
  render(<MemoryRouter><ToastProvider><ProgressProvider><IeltsSpeakingTest onExit={() => {}} /><Spy /></ProgressProvider></ToastProvider></MemoryRouter>)
  for (let i = 0; i < 200 && !api.loaded; i++) await act(() => new Promise((r) => setTimeout(r, 20)))
  vi.useFakeTimers()
  const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))
  const click = (name: RegExp) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

  await click(/Bắt đầu và ghi âm/)
  const total = Number(screen.getByText(/^Câu 1\//).textContent!.split('/')[1])
  // first question: too short to count, and its voice ending late must not touch the next one
  await act(async () => said[0].end())
  await pass(1000)
  await click(/câu tiếp/)
  await act(async () => said[0].end())
  expect(screen.getByText(/Giám khảo đang hỏi/)).toBeTruthy()

  for (let i = 1; i < total; i++) {
    await act(async () => said[i].end())
    if (screen.queryByText('Chuẩn bị')) await pass(61_000) // part 2: the minute runs out by itself
    expect(screen.getByText(/Đang ghi âm/)).toBeTruthy()
    if (i === 1) await pass(30_000) // the time limit moves on by itself
    else {
      await pass(3000)
      await click(/Xong/)
    }
  }
  await pass(600)
  vi.useRealTimers()
  await act(() => new Promise((r) => setTimeout(r, 100)))
  expect(screen.getByText(new RegExp(`trả lời ${total - 1}/${total} câu`))).toBeTruthy()
  expect(screen.getAllByLabelText(/Câu trả lời \d+ của bạn/)).toHaveLength(total)
  expect(stopped).toHaveBeenCalled()
  expect(api.activity.filter((a) => a.kind === 'speaking')).toHaveLength(total - 1)
})
