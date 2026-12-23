// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { VoiceRecorder } from './VoiceRecorder'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const track = { stop: vi.fn() }
class FakeRecorder {
  state = 'inactive'
  mimeType = 'audio/webm'
  ondataavailable?: (e: { data: Blob }) => void
  onstop?: () => void
  constructor(public stream: unknown) {}
  start() { this.state = 'recording' }
  stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['x']) }); this.onstop?.() }
}
const setup = (getUserMedia: () => Promise<unknown>) => {
  vi.stubGlobal('MediaRecorder', FakeRecorder)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
}

it('plays the recording back, lets go of the microphone, and ignores a try that is too short', async () => {
  track.stop.mockClear()
  setup(async () => ({ getTracks: () => [track] }))
  const onRecorded = vi.fn()
  render(<VoiceRecorder onRecorded={onRecorded} />)
  await act(async () => void fireEvent.click(screen.getByText('Ghi âm để nghe lại')))
  fireEvent.click(screen.getByText(/Dừng/))
  expect(screen.getByLabelText('Bản ghi âm của bạn').getAttribute('src')).toBe('blob:x')
  expect(track.stop).toHaveBeenCalled()
  expect(onRecorded).not.toHaveBeenCalled()
  const now = Date.now()
  await act(async () => void fireEvent.click(screen.getByText('Ghi âm lại')))
  vi.spyOn(Date, 'now').mockReturnValue(now + 5000)
  fireEvent.click(screen.getByText(/Dừng/))
  vi.restoreAllMocks()
  expect(onRecorded).toHaveBeenCalledTimes(1)
})

it('says so when the microphone is refused', async () => {
  setup(() => Promise.reject(new Error('denied')))
  render(<VoiceRecorder onRecorded={() => {}} />)
  await act(async () => void fireEvent.click(screen.getByText('Ghi âm để nghe lại')))
  expect(screen.getByRole('alert').textContent).toContain('micro')
})
