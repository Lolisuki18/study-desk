// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { refreshDataCollections } from '../../data'
import { getCustomCollections, saveCustomCollections } from '../../services/storage/customCollections'
import { loadSettings, saveSettings } from '../../services/storage/settings'
import type { Collection } from '../../types'
import { ToastProvider } from './Toast'
import { DeckEditDialog } from './DeckEditDialog'

afterEach(cleanup)

const deck = (id: string): Collection => ({ id, title: 'Tuan 1', subject: 'Bộ tự nhập', description: '-', contentType: 'vocabulary', items: [{ id: 'a', type: 'vocabulary', content: { term: 'tall', meaning: 'cao' } }] })
const rename = (d: Collection, title: string, subject: string) => {
  const onClose = vi.fn()
  render(<ToastProvider><DeckEditDialog deck={d} onClose={onClose} /></ToastProvider>)
  fireEvent.change(screen.getByLabelText('Tên bộ'), { target: { value: title } })
  fireEvent.change(screen.getByLabelText('Môn học'), { target: { value: subject } })
  fireEvent.click(screen.getByText('Lưu thay đổi'))
  return onClose
}

it('renames a deck without touching its ids; the exam date moves only with the last deck of the subject', () => {
  saveCustomCollections([deck('d1'), deck('d2')])
  refreshDataCollections()
  saveSettings({ ...loadSettings(), examDates: { 'Bộ tự nhập': '2027-01-20' } })
  expect(rename(deck('d1'), ' Unit 1 ', 'Sinh học')).toHaveBeenCalled()
  expect(getCustomCollections()[0]).toEqual({ ...deck('d1'), title: 'Unit 1', subject: 'Sinh học' })
  expect(loadSettings().examDates).toEqual({ 'Bộ tự nhập': '2027-01-20' })
  cleanup()
  rename(deck('d2'), 'Unit 2', 'Hóa học')
  expect(loadSettings().examDates).toEqual({ 'Hóa học': '2027-01-20' })
})

it('refuses an empty name', () => {
  saveCustomCollections([deck('d3')])
  expect(rename(deck('d3'), ' ', 'Sinh học')).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(getCustomCollections()[0].title).toBe('Tuan 1')
})
