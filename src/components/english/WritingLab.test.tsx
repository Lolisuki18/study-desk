// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ToastProvider } from '../ui'
import { ProgressProvider } from '../../features/learning/ProgressContext'
import { WritingLab } from './WritingLab'

vi.mock('../../utils/confetti', () => ({ fireConfetti: () => {} }))
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const editor = () => screen.getAllByRole('textbox').find((e) => e.tagName === 'TEXTAREA') as HTMLTextAreaElement

it('copies the task and the essay for an outside AI, and says the app does not mark it', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText } }))
  render(<ToastProvider><ProgressProvider><WritingLab /></ProgressProvider></ToastProvider>)
  const open = screen.getByRole('button', { name: /Sao chép bài để hỏi AI/ }) as HTMLButtonElement
  expect(open.disabled).toBe(true)
  fireEvent.change(editor(), { target: { value: 'My essay' } })
  fireEvent.click(open)
  expect(screen.getByText(/không chấm bài và không gửi bài/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }))
  expect(await screen.findByText(/Đã sao chép/)).toBeTruthy()
  const sent = writeText.mock.calls[0][0]
  expect(sent).toContain('technological advancements')
  expect(sent).toContain('My essay')
  expect(sent).toContain('Task Response')
  vi.unstubAllGlobals()
})

it('shows the chart and the figures of a Task 1, and none for a Task 2', () => {
  render(<ToastProvider><ProgressProvider><WritingLab /></ProgressProvider></ToastProvider>)
  expect(screen.queryByRole('figure')).toBeNull()
  fireEvent.change(screen.getByLabelText('Chọn đề viết'), { target: { value: 'wp-task1-waste' } })
  expect(screen.getByRole('img', { name: /household waste/ }).querySelectorAll('path')).toHaveLength(12)
  expect(screen.getByRole('row', { name: 'Landfill 80 65 40 25' })).toBeTruthy()
})

it('keeps an unfinished essay when the tab is closed and opened again', () => {
  const ui = <ToastProvider><ProgressProvider><WritingLab /></ProgressProvider></ToastProvider>
  render(ui)
  fireEvent.change(editor(), { target: { value: 'My essay' } })
  cleanup()
  render(ui)
  expect(editor().value).toBe('My essay')
})
