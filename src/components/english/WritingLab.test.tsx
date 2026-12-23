// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ToastProvider } from '../ui'
import { WritingLab } from './WritingLab'

vi.mock('../../utils/confetti', () => ({ fireConfetti: () => {} }))
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const editor = () => screen.getAllByRole('textbox').find((e) => e.tagName === 'TEXTAREA') as HTMLTextAreaElement

it('keeps an unfinished essay when the tab is closed and opened again', () => {
  const ui = <ToastProvider><WritingLab /></ToastProvider>
  render(ui)
  fireEvent.change(editor(), { target: { value: 'My essay' } })
  cleanup()
  render(ui)
  expect(editor().value).toBe('My essay')
})
