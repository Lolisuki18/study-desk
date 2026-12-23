// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as db from '../../services/storage/db'
import { ProgressProvider } from './ProgressContext'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('says that the progress could not be read, and "Thử lại" opens the app once it can', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
    const req = { error: new Error('bị khoá') } as unknown as IDBOpenDBRequest
    setTimeout(() => req.onerror?.(new Event('error')))
    return req
  })
  render(<ProgressProvider>nội dung</ProgressProvider>)
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('bị khoá'))
  expect(screen.queryByText('nội dung')).toBeNull()
  fireEvent.click(screen.getByText('Thử lại'))
  await waitFor(() => expect(screen.getByText('nội dung')).toBeTruthy())
})

it('refuses to write over data it could not read', async () => {
  db.refuseWrites()
  await expect(db.putProgress([{ key: 'c::i' } as never])).rejects.toThrow('không ghi đè')
})
