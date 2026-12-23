// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as db from '../../services/storage/db'
import { ProgressProvider, useProgress } from './ProgressContext'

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

it('leaves the screen alone when the load or a save ends after the app was closed', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const Answer = () => {
    const { record } = useProgress()
    return <button onClick={() => record([{ collectionId: 'c', itemId: 'i', correct: true }], 'quiz')}>trả lời</button>
  }
  render(<ProgressProvider><Answer /></ProgressProvider>).unmount() // still loading
  const app = render(<ProgressProvider><Answer /></ProgressProvider>)
  await waitFor(() => expect(screen.getByText('trả lời')).toBeTruthy())
  fireEvent.click(screen.getByText('trả lời'))
  app.unmount() // still saving
  vi.stubGlobal('window', undefined) // the test page is gone, as at the end of a file on CI
  await new Promise((r) => setTimeout(r, 100))
  vi.unstubAllGlobals()
  expect(error).not.toHaveBeenCalled()
  expect((await db.loadAll()).activity).toHaveLength(1) // the answer itself is kept
})

it('refuses to write over data it could not read', async () => {
  db.refuseWrites()
  await expect(db.putProgress([{ key: 'c::i' } as never])).rejects.toThrow('không ghi đè')
})
