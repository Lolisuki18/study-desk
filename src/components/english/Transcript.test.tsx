// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { WorkerReply, WorkerRequest } from '../../services/stt/protocol'

/** the browser's file cache */
const files = new Map<string, true>()
const workers: FakeWorker[] = []
let sound = 0.5

class FakeWorker {
  onmessage?: (e: { data: WorkerReply }) => void
  asked: string[] = []
  terminate = vi.fn()
  constructor() {
    workers.push(this)
  }
  postMessage(m: WorkerRequest) {
    this.asked.push(m.type)
  }
  answer(data: WorkerReply) {
    this.onmessage?.({ data })
  }
}
vi.stubGlobal('Worker', FakeWorker)
vi.stubGlobal('OfflineAudioContext', class {
  decodeAudioData = async () => ({ getChannelData: () => new Float32Array(100).fill(sound) })
})
vi.stubGlobal('caches', { open: async () => ({ match: async (url: string) => files.get(url) }), delete: async () => files.clear() })

const { Transcript } = await import('./Transcript')
const { MODEL_FILES } = await import('../../services/stt/protocol')
const { removeWhisper } = await import('../../services/stt/whisper')

beforeEach(async () => {
  await removeWhisper()
  workers.length = 0
  sound = 0.5
})
afterEach(cleanup)

const recording = { arrayBuffer: async () => new ArrayBuffer(1) } as Blob
const click = (name: RegExp) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

it('asks first: nothing is downloaded until the learner agrees, then the text comes', async () => {
  const onText = vi.fn()
  render(<Transcript recording={recording} seconds={6} onText={onText} />)
  await click(/Chép lời bằng AI/)
  expect(screen.getByText(/Dùng AI để chép lời/)).toBeTruthy()
  expect(workers).toHaveLength(0)
  await click(/Không, để sau/)
  expect(workers).toHaveLength(0)

  await click(/Chép lời bằng AI/)
  await click(/Đồng ý/)
  await waitFor(() => expect(workers[0]?.asked).toEqual(['load']))
  act(() => workers[0].answer({ type: 'progress', loaded: 40_000_000 }))
  expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
  MODEL_FILES.forEach((f) => files.set(f, true))
  await act(async () => workers[0].answer({ type: 'ready' }))
  await waitFor(() => expect(workers[0].asked).toEqual(['load', 'transcribe']))
  await act(async () => workers[0].answer({ type: 'text', text: 'I live in a small town' }))
  expect(screen.getByRole('status').textContent).toContain('6 từ · khoảng 60 từ/phút')
  expect(onText).toHaveBeenCalledExactlyOnceWith('I live in a small town')
})

it('asks again when the browser has dropped the files, and says so when nobody spoke', async () => {
  MODEL_FILES.slice(1).forEach((f) => files.set(f, true))
  render(<Transcript recording={recording} seconds={6} />)
  await click(/Chép lời bằng AI/)
  expect(screen.getByText(/Dùng AI để chép lời/)).toBeTruthy()
  await click(/Không, để sau/)

  files.set(MODEL_FILES[0], true)
  sound = 0.001
  await click(/Chép lời bằng AI/)
  expect(screen.getByRole('status').textContent).toContain('Không nghe thấy tiếng nói')
  expect(workers).toHaveLength(0)
})

it('stops the work when the learner leaves', async () => {
  MODEL_FILES.forEach((f) => files.set(f, true))
  const app = render(<Transcript recording={recording} seconds={6} />)
  await click(/Chép lời bằng AI/)
  await waitFor(() => expect(workers[0]?.asked).toEqual(['transcribe']))
  app.unmount()
  expect(workers[0].terminate).toHaveBeenCalled()
})
