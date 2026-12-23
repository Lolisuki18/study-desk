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
