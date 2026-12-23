// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { ToastProvider } from '../ui'
import { saveTasks } from '../../services/english/englishTasks'
import { SAMPLES } from '../../services/english/englishFiles'
import { ReadingLab } from './ReadingLab'
import { SpeakingLab } from './SpeakingLab'
import { WritingLab } from './WritingLab'

vi.mock('../../utils/confetti', () => ({ fireConfetti: () => {} }))
beforeEach(() => {
  localStorage.clear()
  saveTasks([])
})
afterEach(cleanup)

const mount = (ui: ReactElement) => render(<ToastProvider>{ui}</ToastProvider>)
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
  expect(screen.getAllByText(/Trích dẫn văn bản/)).toHaveLength(2) // the NOT GIVEN one has no quote
  remove()
  expect(screen.getByRole('heading', { name: /Neurological Foundations/ })).toBeTruthy()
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

it('shadowing: goes through the learner\'s own sentences and remembers them', () => {
  mount(<SpeakingLab />)
  fireEvent.click(screen.getByText(/Shadowing & Mic/))
  fireEvent.change(screen.getByLabelText('Câu của bạn'), { target: { value: 'I met Mr. Lee. He was kind.\nGoodbye' } })
  expect(screen.getByText('"I met Mr. Lee."')).toBeTruthy()
  fireEvent.click(screen.getByText('Câu sau'))
  fireEvent.click(screen.getByText('Câu sau'))
  expect(screen.getByText('"Goodbye"')).toBeTruthy()
  cleanup()
  mount(<SpeakingLab />)
  fireEvent.click(screen.getByText(/Shadowing & Mic/))
  expect(screen.getByText('"I met Mr. Lee."')).toBeTruthy()
})
