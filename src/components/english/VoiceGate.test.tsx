// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { KokoroState } from '../../services/tts/kokoro'

const voice = vi.hoisted(() => ({ ready: false, supported: true, state: { status: 'none', pct: 0 } as KokoroState, notify: () => {}, downloads: 0, declined: false }))
vi.mock('../../services/tts/kokoro', async () => {
  const { useSyncExternalStore } = await import('react')
  return {
    useKokoro: () => useSyncExternalStore((l) => ((voice.notify = l), () => {}), () => voice.state),
    kokoroReady: () => voice.ready,
    kokoroStatus: () => voice.state.status,
    kokoroSupported: async () => voice.supported,
    warmUpKokoro: async () => {},
    pauseKokoro: async () => {},
    checkPartial: async () => {},
    kokoroDeclined: () => voice.declined,
    declineKokoro: () => void (voice.declined = true),
    downloadKokoro: async () => {
      voice.downloads++
      set({ status: 'downloading', pct: 40 })
    },
  }
})
const { VoiceGate } = await import('./VoiceGate')

const set = (s: KokoroState) => {
  voice.state = s
  voice.notify()
}
const mount = () => act(async () => void render(<VoiceGate>lab</VoiceGate>))
const agree = () => act(async () => void fireEvent.click(screen.getByText('Đồng ý, tải về')))

beforeEach(() => {
  Object.assign(voice, { ready: false, supported: true, state: { status: 'none', pct: 0 }, downloads: 0, declined: false })
})
afterEach(cleanup)

it('asks first, downloads only after a yes, and opens when the voice is ready', async () => {
  await mount()
  expect(voice.downloads).toBe(0)
  await agree()
  expect(voice.downloads).toBe(1)
  expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('40')
  expect(screen.queryByText('lab')).toBeNull()
  voice.ready = true
  act(() => set({ status: 'installed', pct: 100 }))
  expect(screen.getByText('lab')).toBeTruthy()
})

it('lets the learner in while it downloads, which is not a no', async () => {
  await mount()
  await agree()
  fireEvent.click(screen.getByText('Vào học bằng giọng trình duyệt'))
  expect(screen.getByText('lab')).toBeTruthy()
  expect(voice.declined).toBe(false)
})

it('takes a no for good: no download, and no question on the next visit', async () => {
  await mount()
  fireEvent.click(screen.getByText('Không, dùng giọng trình duyệt'))
  expect(screen.getByText('lab')).toBeTruthy()
  cleanup()
  await mount()
  expect(screen.getByText('lab')).toBeTruthy()
  expect(voice.downloads).toBe(0)
})

it('offers to continue after a failed download', async () => {
  await mount()
  await agree()
  act(() => set({ status: 'none', pct: 40, error: 'mất mạng' }))
  expect(screen.getByRole('status').textContent).toContain('mất mạng')
  await act(async () => void fireEvent.click(screen.getByText('Tải tiếp')))
  expect(voice.downloads).toBe(2)
})

it('does not call it a failed download when everything is there but the voice did not start', async () => {
  await mount()
  await agree()
  act(() => set({ status: 'none', pct: 100, error: "Can't create a session" }))
  expect(screen.getByText('Chưa mở được giọng đọc AI')).toBeTruthy()
  expect(screen.queryByText(/create a session|Tải tiếp/)).toBeNull()
  await act(async () => void fireEvent.click(screen.getByText('Mở lại')))
  expect(voice.downloads).toBe(2)
})

it.each([
  ['the device cannot run the voice', { supported: false }],
  ['the installed voice does not start', { state: { status: 'installed', pct: 0 } }],
])('opens without downloading when %s', async (_, setup) => {
  Object.assign(voice, setup)
  await mount()
  expect(screen.getByText('lab')).toBeTruthy()
  expect(voice.downloads).toBe(0)
})
