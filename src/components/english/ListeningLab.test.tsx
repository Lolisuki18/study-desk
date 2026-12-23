// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToastProvider } from '../ui'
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
  spoken.length = 0
})
afterEach(cleanup)

const upload = (content: string) => fireEvent.change(screen.getByLabelText('File bài nghe'), { target: { files: [{ text: async () => content }] } })
const mount = () =>
  render(
    <ToastProvider>
      <ListeningLab />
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
