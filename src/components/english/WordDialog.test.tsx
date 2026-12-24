// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ToastProvider } from '../ui'
import { getMyWords, saveWord } from '../../services/english/myWords'
import { saveCustomCollections } from '../../services/storage/customCollections'
import { WordDialog, type WordDraft } from './WordDialog'

beforeEach(() => void saveCustomCollections([]))
afterEach(cleanup)
const open = (draft: WordDraft) => render(<ToastProvider><WordDialog draft={draft} onClose={() => {}} /></ToastProvider>)
const value = (label: RegExp) => (screen.getByLabelText(label) as HTMLInputElement).value

it('offers the base word for an inflected one, and keeps what was already written for it', () => {
  open({ term: 'emissions', example: 'Emissions fell.' })
  expect(value(/^Từ hoặc cụm từ/).toLowerCase()).toBe('emission')
  expect(value(/^Nghĩa/)).not.toBe('')
  expect(screen.getByText(/từ gốc của "emissions"/)).toBeTruthy()
  cleanup()

  saveWord({ term: 'emission', meaning: 'nghĩa của tôi', example: 'My sentence.' })
  open({ term: 'emissions', example: 'Emissions fell.' })
  expect(value(/^Nghĩa/)).toBe('nghĩa của tôi')
  expect(value(/^Câu ví dụ/)).toBe('My sentence.')
  fireEvent.click(screen.getByRole('button', { name: 'Lưu từ' }))
  expect(getMyWords().map((w) => w.content.meaning)).toEqual(['nghĩa của tôi'])
})

it('leaves an unknown word as it was selected', () => {
  open({ term: 'zorbings' })
  expect(value(/^Từ hoặc cụm từ/)).toBe('zorbings')
  expect(screen.queryByText(/từ gốc/)).toBeNull()
})
