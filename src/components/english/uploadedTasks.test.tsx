// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { ToastProvider } from '../ui'
import { ProgressProvider } from '../../features/learning/ProgressContext'
import { saveTasks } from '../../services/english/englishTasks'
import { SAMPLES } from '../../services/english/englishFiles'
import { ReadingLab } from './ReadingLab'
import { SpeakingLab } from './SpeakingLab'
import { WritingLab } from './WritingLab'
import { ListeningLab } from './ListeningLab'

vi.mock('../../utils/confetti', () => ({ fireConfetti: () => {} }))
beforeEach(() => {
  localStorage.clear()
  saveTasks([])
})
afterEach(cleanup)

const mount = (ui: ReactElement) => render(<ToastProvider><ProgressProvider>{ui}</ProgressProvider></ToastProvider>)
const upload = (label: string, data: object) => fireEvent.change(screen.getByLabelText(label), { target: { files: [{ text: async () => JSON.stringify(data) }] } })
const remove = () => {
  fireEvent.click(screen.getByText('Xoá bài'))
  fireEvent.click(screen.getByText('Xoá'))
}

it('reading: opens an uploaded passage, marks it, and goes back when it is deleted', async () => {
  mount(<ReadingLab />)
  upload('File bài đọc', SAMPLES.reading)
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Bài đọc mẫu: Community Gardens' })).toBeTruthy())
  fireEvent.click(screen.getAllByRole('button', { name: 'TRUE' })[0])
  fireEvent.click(screen.getByText(/Nộp bài/))
  expect(screen.getByText('Đúng tuyệt đối')).toBeTruthy()
  expect(screen.getAllByText(/Trích dẫn văn bản/)).toHaveLength(4) // the NOT GIVEN one has no quote
  remove()
  expect(screen.getByRole('heading', { name: /Neurological Foundations/ })).toBeTruthy()
})

it('reading: a wrong answer comes back as a review round until it is right', async () => {
  mount(<ReadingLab />)
  upload('File bài đọc', { skill: 'reading', title: 'Hai câu', passage: 'x', questions: [{ statement: 'Pick', options: ['cat', 'dog'], correct: 'B' }, { statement: 'Say ___', answers: ['hello'] }] })
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Hai câu' })).toBeTruthy())
  fireEvent.click(screen.getByText('A. cat'))
  fireEvent.change(screen.getByLabelText('Từ cần điền, câu 2'), { target: { value: 'Hello' } })
  fireEvent.click(screen.getByText(/Nộp bài/))
  expect(screen.getByText('Đáp án đúng: B. dog')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Hai câu · 1\/2/ })).toBeTruthy()
  fireEvent.click(screen.getByText(/Ôn 1 câu đọc sai/))
  expect(screen.queryByLabelText(/Từ cần điền/)).toBeNull() // only the wrong one
  fireEvent.click(screen.getByText('B. dog'))
  fireEvent.click(screen.getByText(/Nộp bài/))
  fireEvent.click(screen.getByText('Bài tiếp'))
  expect(screen.queryByText(/Đang ôn/)).toBeNull()
  expect(screen.queryByText(/câu đọc sai đến hạn/)).toBeNull()
})

it('refuses a file made for another room', async () => {
  mount(<ReadingLab />)
  upload('File bài đọc', SAMPLES.writing)
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('đề viết'))
})

it('writing: takes an AI answer pasted in the dialog', async () => {
  mount(<WritingLab />)
  fireEvent.click(screen.getByText('Tạo bằng AI'))
  const box = screen.getByLabelText(/dán câu trả lời/)
  fireEvent.change(box, { target: { value: 'không phải json' } })
  fireEvent.click(screen.getByText('Thêm đề viết'))
  expect(screen.getByRole('status').textContent).toContain('không phải JSON')
  fireEvent.change(box, { target: { value: '```json\n' + JSON.stringify(SAMPLES.writing) + '\n```' } })
  fireEvent.click(screen.getByText('Thêm đề viết'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Đề viết mẫu: Homework' })).toBeTruthy()
  remove()
  expect(screen.queryByRole('heading', { name: /Homework/ })).toBeNull()
})

it('speaking: a file with only Part 1 opens Part 1', async () => {
  mount(<SpeakingLab />)
  upload('File đề nói', { skill: 'speaking', title: 'Weather', part1: [{ question: 'Do you like rain?' }] })
  await waitFor(() => expect(screen.getByText('"Do you like rain?"')).toBeTruthy())
  remove()
  expect(screen.queryByText('"Do you like rain?"')).toBeNull()
})

it('speaking: Part 3 of a file follows its cue card, and goes away with it', async () => {
  mount(<SpeakingLab />)
  upload('File đề nói', { skill: 'speaking', title: 'Trains', part3: [{ question: 'Why do people like trains?' }] })
  await waitFor(() => expect(screen.getByText('"Why do people like trains?"')).toBeTruthy())
  remove()
  expect(screen.queryByText('"Why do people like trains?"')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Trains' })).toBeNull()
})

it('listening: opens a file with only a long recording, marks it, and brings a wrong gap back', async () => {
  mount(<ListeningLab />)
  upload('File bài nghe', { title: 'My talk', long: [{ title: 'A short talk', lines: [{ text: 'We met in May. It rained.' }], questions: [{ statement: 'We met in ___.', answers: ['May'], quote: 'We met in May.' }] }] })
  await waitFor(() => expect(screen.getByRole('heading', { name: 'A short talk' })).toBeTruthy())
  expect(screen.queryByRole('button', { name: 'Điền từ' })).toBeNull()
  fireEvent.change(screen.getByLabelText('Từ cần điền, câu 1'), { target: { value: 'June' } })
  fireEvent.click(screen.getByText('Nộp bài'))
  expect(screen.getByText('0/1')).toBeTruthy()
  expect(screen.getByText(/Ôn câu nghe sai \(1 câu/)).toBeTruthy()
})

it('shadowing: goes through the learner\'s own sentences and remembers them', () => {
  mount(<SpeakingLab />)
  fireEvent.click(screen.getByRole('button', { name: 'Shadowing' }))
  fireEvent.change(screen.getByLabelText('Câu của bạn'), { target: { value: 'I met Mr. Lee. He was kind.\nGoodbye' } })
  expect(screen.getByText('"I met Mr. Lee."')).toBeTruthy()
  fireEvent.click(screen.getByText('Câu sau'))
  fireEvent.click(screen.getByText('Câu sau'))
  expect(screen.getByText('"Goodbye"')).toBeTruthy()
  cleanup()
  mount(<SpeakingLab />)
  fireEvent.click(screen.getByRole('button', { name: 'Shadowing' }))
  expect(screen.getByText('"I met Mr. Lee."')).toBeTruthy()
})
