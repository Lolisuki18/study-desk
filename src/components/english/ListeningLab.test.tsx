// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToastProvider } from '../ui'
import { ProgressProvider, useProgress } from '../../features/learning/ProgressContext'
import { saveLessons } from '../../services/english/listeningLessons'
import type { SpeechPart } from '../../utils/speech'

const spoken = vi.hoisted(() => [] as { parts: SpeechPart[]; accent?: string }[])
vi.mock('../../utils/speech', async (original) => ({
  ...(await original<typeof import('../../utils/speech')>()),
  speakEnglishParts: (parts: SpeechPart[], o: { accent?: string }) => void spoken.push({ parts, accent: o.accent }),
  prefetchEnglish: () => {},
  stopSpeaking: () => {},
}))
const { ListeningLab } = await import('./ListeningLab')

beforeEach(() => {
  saveLessons([])
  localStorage.clear()
  window.dispatchEvent(new StorageEvent('storage', { key: null })) // also drops the lists kept in memory
  spoken.length = 0
})
afterEach(cleanup)

const upload = (content: string) => fireEvent.change(screen.getByLabelText('File bài nghe'), { target: { files: [{ text: async () => content }] } })
let api: ReturnType<typeof useProgress>
const Probe = () => {
  api = useProgress()
  return null
}
const mount = () =>
  render(
    <ToastProvider>
      <ProgressProvider>
        <Probe />
        <ListeningLab />
      </ProgressProvider>
    </ToastProvider>,
  )

it('plays an uploaded lesson, then goes back to the built-in one when it is deleted', async () => {
  mount()
  upload(JSON.stringify({ title: 'Của tôi', accent: 'US', form: [{ label: 'City', question: 'Where?', spokenText: 'In Leeds. I like it.', answer: 'Leeds' }] }))
  await waitFor(() => expect(screen.getByText('City:')).toBeTruthy())
  expect(screen.getByText(/Câu 1 \/ 1/)).toBeTruthy()
  await waitFor(() => expect(spoken.at(-1)).toEqual({ accent: 'US', parts: [{ text: 'Where?', second: true }, { text: 'In Leeds.' }, { text: 'I like it.' }] }), { timeout: 2000 })

  expect(screen.getByText('Đang phát hội thoại (Giọng US)…')).toBeTruthy()

  fireEvent.click(screen.getByText('Xoá bài'))
  fireEvent.click(screen.getByText('Xoá'))
  await waitFor(() => expect(screen.queryByText('City:')).toBeNull())
  expect(screen.getByText('Applicant Surname:')).toBeTruthy()
})

it('opens a lesson that only has dictation', async () => {
  mount()
  upload('{"title":"Chép","dictation":[{"text":"Hello there."}]}')
  await waitFor(() => expect(screen.getByPlaceholderText(/Gõ lại toàn bộ câu/)).toBeTruthy())
})

it('explains a bad file and keeps the current lesson', async () => {
  mount()
  upload('{oops')
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('không phải JSON hợp lệ'))
  expect(screen.getByText('Applicant Surname:')).toBeTruthy()
})

it('hides the context until the answer is checked, and counts the first try as activity only', async () => {
  mount()
  await waitFor(() => expect(api.loaded).toBe(true))
  upload(JSON.stringify({ title: 'Đếm', form: [{ label: 'City', context: 'He lives in Leeds.', spokenText: 'In Leeds.', answer: 'Leeds' }] }))
  await waitFor(() => expect(screen.getByText('City:')).toBeTruthy())
  expect(screen.queryByText(/He lives in Leeds/)).toBeNull()

  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: 'London' } })
  fireEvent.click(screen.getByText(/Kiểm tra/))
  expect(screen.getByText(/He lives in Leeds/)).toBeTruthy()
  await waitFor(() => expect(api.activity.filter((a) => a.kind === 'listening')).toHaveLength(1))
  expect(api.activity.at(-1)?.result).toBe('incorrect')
  expect(api.progress.size ?? Object.keys(api.progress).length).toBe(0)
})

it('collects a wrong answer, and the review round ends once it is right', async () => {
  mount()
  await waitFor(() => expect(api.loaded).toBe(true))
  upload(JSON.stringify({ title: 'Sai', form: [{ label: 'Town', spokenText: 'In York.', answer: 'York' }] }))
  await waitFor(() => expect(screen.getByText('Town:')).toBeTruthy())
  const answer = (v: string) => {
    fireEvent.change(screen.getByPlaceholderText(/Gõ đáp án/), { target: { value: v } })
    fireEvent.click(screen.getByText('Kiểm tra đáp án'))
  }
  answer('Leeds')
  fireEvent.change(screen.getByLabelText('Bài nghe'), { target: { value: '__on-cau-nghe-sai' } })
  expect(screen.getByText(/Đang ôn 1 câu từng nghe sai/)).toBeTruthy()
  answer('London')
  fireEvent.click(screen.getByText(/Câu tiếp theo/)) // still wrong: it comes again
  expect(screen.getByText(/Đang ôn 1 câu/)).toBeTruthy()
  answer('York')
  fireEvent.click(screen.getByText(/Câu tiếp theo/))
  expect(screen.queryByText(/Đang ôn/)).toBeNull()
  expect(screen.queryByText(/câu đến hạn\)/)).toBeNull()
})
