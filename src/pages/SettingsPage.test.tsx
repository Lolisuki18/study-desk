// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const content = JSON.stringify({ app: 'personal-study-hub', version: 1, exportedAt: '2020-01-01T00:00:00Z', progress: [], activity: [] })
const written: string[] = []
const handle = {
  name: 'cu.json',
  queryPermission: async () => 'granted',
  requestPermission: async () => 'granted',
  getFile: async () => ({ text: async () => content }),
  createWritable: async () => ({ write: async (d: string) => void written.push(d), close: async () => {} }),
}
// the app looks for the file dialogs once, when it starts
Object.assign(window, { showSaveFilePicker: async () => handle, showOpenFilePicker: async () => [handle] })
window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
// a fake handle holds functions, which IndexedDB cannot store
vi.mock('../services/storage/db', async (original) => ({ ...(await original<object>()), kvSet: async () => {} }))

const { default: SettingsPage } = await import('./SettingsPage')
const { ProgressProvider } = await import('../features/learning/ProgressContext')
const { ToastProvider } = await import('../components/ui')

afterEach(cleanup)

it('connects an existing backup file without touching it, and asks to merge', async () => {
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <SettingsPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(await screen.findByText(/Dùng file sao lưu có sẵn…/))
  await waitFor(() => expect(screen.getByRole('button', { name: /Gộp/ })).toBeTruthy())
  expect(written).toHaveLength(0)
})

it('takes out answers recorded twice, after asking and after a backup file', async () => {
  const db = await import('../services/storage/db')
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = () => {}
  const saved = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const ts = (ms: number) => new Date(Date.UTC(2026, 11, 1) + ms).toISOString()
  const a = { collectionId: 'c', itemId: 'x', kind: 'quiz', result: 'correct' } as const
  await db.addActivity([{ ...a, ts: ts(0) }, { ...a, ts: ts(5) }])
  await db.putProgress([{ key: 'c::x', collectionId: 'c', itemId: 'x', status: 'known', review: false, correct: 2, incorrect: 0, level: 2, lastResult: 'correct', lastStudied: ts(5), nextReview: ts(5 + 3 * 86_400_000) }])
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <SettingsPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Sửa lại tiến độ' }, { timeout: 5000 }))
  expect((await db.loadAll()).activity).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Sao lưu rồi sửa' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Sửa lại tiến độ' })).toBeNull())
  expect(saved).toHaveBeenCalledOnce()
  const after = await db.loadAll()
  expect(after.activity.map((x) => x.ts)).toEqual([ts(0)])
  expect(after.progress[0]).toMatchObject({ correct: 1, level: 1, nextReview: ts(5 + 86_400_000) })
})
