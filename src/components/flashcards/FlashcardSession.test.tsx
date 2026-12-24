// @vitest-environment jsdom
/**
 * Behaviour tests for the flashcard session: what the learner sees and what gets recorded.
 * The deck is made up here (not read from src/data), so the tests do not depend on bundled content.
 */
import 'fake-indexeddb/auto'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FlashcardSession from './FlashcardSession'
import { ProgressProvider, useProgress } from '../../features/learning/ProgressContext'
import { ToastProvider } from '../ui'
import { ItemEditHost } from '../ui/ItemEditDialog'
import { refreshDataCollections } from '../../data'
import * as db from '../../services/storage/db'
import { saveCustomCollections } from '../../services/storage/customCollections'
import { saveSettings, loadSettings } from '../../services/storage/settings'
import type { Collection, Entry, Item } from '../../types'

// sound, vibration, speech and confetti touch browser APIs jsdom does not have; the tests only care about the UI
vi.mock('../../utils/sound', () => ({
  isSoundEnabled: () => false,
  setSoundEnabled: () => {},
  getSoundVolume: () => 0,
  setSoundVolume: () => {},
  playSound: () => {},
}))
vi.mock('../../utils/mechSound', () => ({
  isMechSoundEnabled: () => false,
  setMechSoundEnabled: () => {},
  playMechSound: () => {},
  playLevelUp: () => {},
  playPerfectScore: () => {},
}))
vi.mock('../../utils/haptic', () => ({ haptic: () => {}, isHapticEnabled: () => false, setHapticEnabled: () => {} }))
vi.mock('../../utils/confetti', () => ({ fireConfetti: () => {} }))
const { said } = vi.hoisted(() => ({ said: [] as string[] }))
vi.mock('../../utils/speech', () => ({
  speakSequence: (texts: { text: string; lang?: string }[], onEnd: () => void) => {
    said.push(texts.map((t) => `${t.lang}:${t.text}`).join(' + '))
    onEnd()
  },
  isSpeaking: () => false,
  stopSpeaking: () => {},
  speakText: () => {},
  speakEnglish: () => {},
  prefetchEnglish: () => {},
  isVietnameseText: () => false,
}))

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null })) as never
  window.scrollTo = (() => {}) as never
  Element.prototype.scrollIntoView = () => {}
})

beforeEach(() => {
  localStorage.clear()
  // wrong cards come back later unless a test turns this off
  saveSettings({ ...loadSettings(), learnUntilKnown: true })
})
afterEach(() => cleanup())

let seq = 0
/** A fresh deck per test: progress lives in IndexedDB, so ids must not repeat between tests. */
function makeDeck(kind: 'theory' | 'mc', n = 3) {
  const id = `test-deck-${++seq}`
  const items: Item[] = Array.from({ length: n }, (_, i) =>
    kind === 'theory'
      ? { id: `t${i + 1}`, type: 'theory', content: { concept: `Khái niệm ${i + 1}`, definition: `Định nghĩa ${i + 1}` } }
      : {
          id: `q${i + 1}`,
          type: 'multiple-choice',
          content: {
            question: `Câu hỏi ${i + 1}`,
            options: [
              { key: 'A', text: 'Phương án A' },
              { key: 'B', text: 'Phương án B' },
              { key: 'C', text: 'Phương án C' },
              { key: 'D', text: 'Phương án D' },
            ],
            answer: 'B',
          },
        },
  )
  const collection: Collection = {
    id,
    title: `Bộ thử ${seq}`,
    subject: 'Thử nghiệm',
    contentType: kind === 'theory' ? 'theory' : 'multiple-choice',
    description: 'bộ dữ liệu giả cho test',
    items,
  }
  const entries: Entry[] = items.map((item) => ({ collection, item }))
  return { id, entries }
}

type Api = ReturnType<typeof useProgress>

async function mount(entries: Entry[], mode: 'study' | 'review' = 'study') {
  let api!: Api
  const Probe = () => {
    api = useProgress()
    return null
  }
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <Probe />
          <ItemEditHost />
          <FlashcardSession entries={entries} mode={mode} />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  await waitFor(() => expect(api.loaded).toBe(true))
  return { api: () => api }
}

const key = (k: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(window, { key: k, ...init })
const position = () => screen.getByText(/^\d+ \/ \d+$/).textContent

describe('flashcard session', () => {
  it('does not grade the card behind the shortcut help, and Escape closes the help', async () => {
    const { id, entries } = makeDeck('theory')
    const { api } = await mount(entries)
    key('?')
    expect(screen.getByRole('dialog')).toBeTruthy()
    key('1')
    expect(position()).toBe('1 / 3')
    key('Escape')
    expect(screen.queryByRole('dialog')).toBeNull()
    key('3')
    await waitFor(() => expect(api().activity.filter((a) => a.collectionId === id).map((a) => a.result)).toEqual(['correct']))
  })

  it('a card corrected during the session is shown corrected, at the same place', async () => {
    const { id, entries } = makeDeck('theory')
    saveCustomCollections([entries[0].collection])
    refreshDataCollections()
    const { api } = await mount(entries)
    key('ArrowRight')
    key(' ')
    fireEvent.click(screen.getAllByText('Sửa câu này')[0])
    key('3') // must not grade the card behind the dialog
    fireEvent.change(screen.getByLabelText('Định nghĩa'), { target: { value: 'Định nghĩa đã sửa' } })
    fireEvent.click(screen.getByText('Lưu thay đổi'))
    expect((await screen.findAllByText('Định nghĩa đã sửa')).length).toBeGreaterThan(0)
    expect(position()).toBe('2 / 3')
    expect(api().get(id, 't2')).toBeUndefined()
  })

  it('shows the first card and its position', async () => {
    const { entries } = makeDeck('theory')
    await mount(entries)
    expect(screen.getAllByText('Khái niệm 1').length).toBeGreaterThan(0)
    expect(position()).toBe('1 / 3')
  })

  it('rating a card "good" records it as known and moves to the next card', async () => {
    const { id, entries } = makeDeck('theory')
    const { api } = await mount(entries)
    key(' ')
    key('3')
    expect(position()).toBe('2 / 3')
    expect(api().get(id, 't1')?.status).toBe('known')
    expect(screen.getAllByText('Khái niệm 2').length).toBeGreaterThan(0)
  })

  it('rating "again" records a miss and queues the card to come back (learn until known)', async () => {
    const { id, entries } = makeDeck('theory')
    const { api } = await mount(entries)
    key('1')
    expect(api().get(id, 't1')?.status).toBe('unknown')
    // the deck grew by one repeat of the missed card
    expect(position()).toBe('2 / 4')
  })

  it('does not repeat a missed card when learn-until-known is off', async () => {
    saveSettings({ ...loadSettings(), learnUntilKnown: false })
    const { entries } = makeDeck('theory')
    await mount(entries)
    key('1')
    expect(position()).toBe('2 / 3')
  })

  it('finishing the last card shows the completion screen', async () => {
    const { entries } = makeDeck('theory', 2)
    await mount(entries)
    key('3')
    key('3')
    expect(await screen.findByText(/Hoàn thành xuất sắc/)).toBeTruthy()
    expect(screen.getByText(/2 thẻ/)).toBeTruthy()
  })

  it('the completion screen tells a hard session from a perfect one, counts afresh after a restart, and offers what is left', async () => {
    saveSettings({ ...loadSettings(), learnUntilKnown: false })
    const { entries } = makeDeck('theory', 2)
    await mount(entries)
    const tile = (label: string) => screen.getByText(label).parentElement!.textContent
    key('1')
    key('1')
    expect(await screen.findByText('Xong một phiên khó!')).toBeTruthy()
    expect(tile('Lượt quên')).toContain('2')
    fireEvent.click(screen.getByText(/Học lại bộ thẻ này/))
    key('3')
    key('3')
    expect(await screen.findByText('Hoàn thành xuất sắc!')).toBeTruthy()
    expect(tile('Lượt quên')).toContain('0')
  })

  it('undo gives back the card, its progress and its log entry, also on the closing screen', async () => {
    const { id, entries } = makeDeck('theory', 2)
    const { api } = await mount(entries)
    const log = () => api().activity.filter((a) => a.collectionId === id).map((a) => a.itemId)
    expect(screen.queryByRole('button', { name: 'Hoàn tác' })).toBeNull()
    key('3')
    key('1') // forgotten: it is queued again
    expect(position()).toBe('3 / 3')
    await waitFor(() => expect(log()).toEqual(['t1', 't2']))
    const first = api().get(id, 't1')
    key('3')
    await screen.findByText(/thẻ trong phiên học/)
    await waitFor(() => expect(log()).toHaveLength(3))

    key('z', { ctrlKey: true })
    expect(position()).toBe('3 / 3')
    expect(api().get(id, 't2')).toMatchObject({ correct: 0, incorrect: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'Hoàn tác' }))
    expect(position()).toBe('2 / 2')
    expect(api().get(id, 't2')).toBeUndefined()
    expect(api().get(id, 't1')).toBe(first)
    await waitFor(() => expect(log()).toEqual(['t1']))
    // and what is stored says the same
    await waitFor(async () => {
      const saved = await db.loadAll()
      expect(saved.progress.filter((p) => p.collectionId === id).map((p) => p.itemId)).toEqual(['t1'])
      expect(saved.activity.filter((a) => a.collectionId === id)).toHaveLength(1)
    })
    // the card can be graded again at once
    key('4')
    expect(api().get(id, 't2')).toMatchObject({ correct: 1, incorrect: 0, level: 2 })
  })

  it('a choice and its rating are one answer', async () => {
    const { id, entries } = makeDeck('mc')
    const { api } = await mount(entries)
    const log = () => api().activity.filter((a) => a.collectionId === id).map((a) => `${a.itemId} ${a.result}`)
    key('b') // right, already recorded
    await waitFor(() => expect(log()).toEqual(['q1 correct']))
    key('r') // a bookmark in between must not get in the way
    key('3')
    expect(api().get(id, 'q1')).toMatchObject({ correct: 1, incorrect: 0, level: 1, review: true })
    key('a') // wrong: stays wrong, and comes back once
    key('3')
    expect(api().get(id, 'q2')).toMatchObject({ correct: 0, incorrect: 1, status: 'unknown' })
    expect(position()).toBe('3 / 4')
    key('b') // right by luck
    key('1')
    expect(api().get(id, 'q3')).toMatchObject({ correct: 0, incorrect: 1 })
    await waitFor(() => expect(log()).toEqual(['q1 correct', 'q2 incorrect', 'q3 incorrect']))
    // one undo takes back both the rating and the choice
    key('z', { ctrlKey: true })
    expect(api().get(id, 'q3')).toBeUndefined()
    key('z', { ctrlKey: true })
    expect(position()).toBe('2 / 3')
    expect(api().get(id, 'q2')).toBeUndefined()
    await waitFor(() => expect(log()).toEqual(['q1 correct']))
    key('b')
    expect(api().get(id, 'q2')).toMatchObject({ correct: 1, incorrect: 0 })
  })

  it('hands-free: reads both sides of every word, moves on by itself and records nothing', async () => {
    const id = `test-deck-${++seq}`
    const items: Item[] = [
      { id: 'a', type: 'vocabulary', content: { term: 'tall', meaning: 'cao', example: 'He is tall.' } },
      { id: 'b', type: 'vocabulary', content: { term: 'brief', meaning: 'lasting only a short time' } },
    ]
    const collection: Collection = { id, title: 'Từ', subject: 'Thử nghiệm', contentType: 'vocabulary', description: '', items }
    const { api } = await mount(items.map((item) => ({ collection, item })))
    said.length = 0
    vi.useFakeTimers()
    try {
      fireEvent.click(screen.getByRole('button', { name: /Tuỳ chọn/ }))
      fireEvent.click(screen.getByRole('button', { name: /Nghe rảnh tay/ }))
      const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
      for (let i = 0; i < 2; i++) {
        pass(400) // front
        pass(3000)
        pass(400) // back
        pass(1500)
      }
      expect(said).toEqual(['en:tall', 'vi:cao + en:He is tall.', 'en:brief', 'en:lasting only a short time'])
      expect(screen.queryByText(/Đang nghe rảnh tay/)).toBeNull()
      expect(screen.getByText('1 / 2')).toBeTruthy()
      pass(10_000)
      expect(said).toHaveLength(4)
    } finally {
      vi.useRealTimers()
    }
    expect(api().activity.filter((a) => a.collectionId === id)).toEqual([])
  })

  it('in the scrolling list a second rating corrects the first', async () => {
    const { id, entries } = makeDeck('theory', 1)
    const { api } = await mount(entries)
    fireEvent.click(screen.getByRole('button', { name: /Tuỳ chọn/ }))
    fireEvent.click(screen.getByRole('button', { name: /Cuộn liên tục/ }))
    // the search reads the answer side too
    const box = await screen.findByPlaceholderText(/Tìm kiếm nội dung thẻ/)
    fireEvent.change(box, { target: { value: 'dinh nghia 1' } })
    expect(screen.getByText(/Hiển thị 1 \/ 1/)).toBeTruthy()
    fireEvent.change(box, { target: { value: 'dinh nghia 2' } })
    expect(screen.getByText(/Hiển thị 0 \/ 1/)).toBeTruthy()
    fireEvent.change(box, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: /Hiện tất cả đáp án/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Dễ' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dễ' }))
    expect(api().get(id, 't1')).toMatchObject({ correct: 1, level: 2 })
    fireEvent.click(screen.getByRole('button', { name: 'Quên' }))
    expect(api().get(id, 't1')).toMatchObject({ correct: 0, incorrect: 1, level: 1 })
    await waitFor(() => expect(api().activity.filter((a) => a.collectionId === id).map((a) => a.result)).toEqual(['incorrect']))
  })

  it('arrow keys move between cards without recording anything', async () => {
    const { id, entries } = makeDeck('theory')
    const { api } = await mount(entries)
    key('ArrowRight')
    expect(position()).toBe('2 / 3')
    key('ArrowLeft')
    expect(position()).toBe('1 / 3')
    key('ArrowLeft') // already at the first card
    expect(position()).toBe('1 / 3')
    expect(api().get(id, 't1')).toBeUndefined()
  })

  it('keys 1-4 answer a multiple-choice card on the front; a wrong pick is recorded as a miss', async () => {
    const { id, entries } = makeDeck('mc')
    const { api } = await mount(entries)
    key('1') // option A, the correct answer is B
    await waitFor(() => expect(api().get(id, 'q1')?.status).toBe('unknown'))
    // answering did not skip the card: it is still on screen until the learner rates it
    expect(position()).toBe('1 / 4')
  })

  it('a correct multiple-choice pick is recorded as known', async () => {
    const { id, entries } = makeDeck('mc')
    const { api } = await mount(entries)
    key('b')
    await waitFor(() => expect(api().get(id, 'q1')?.status).toBe('known'))
  })

  it('"?" opens the shortcut help and the button closes it', async () => {
    const { entries } = makeDeck('theory')
    await mount(entries)
    key('?')
    expect(await screen.findByText('Phím tắt nhanh')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Đã hiểu' }))
    expect(screen.queryByText('Phím tắt nhanh')).toBeNull()
  })

  it('opens the card grid and jumps to the chosen card', async () => {
    const { entries } = makeDeck('theory')
    await mount(entries)
    fireEvent.click(screen.getByText('Tuỳ chọn'))
    fireEvent.click(screen.getByTitle('Xem bảng danh sách thẻ trong phiên'))
    const grid = await screen.findByText('Danh sách thẻ trong phiên')
    expect(grid).toBeTruthy()
    fireEvent.click(screen.getByTitle('Khái niệm 3'))
    await waitFor(() => expect(position()).toBe('3 / 3'))
  })

  it('review mode keeps the given order and has no status filter', async () => {
    const { entries } = makeDeck('theory')
    await mount(entries, 'review')
    expect(screen.queryByLabelText('Lọc theo trạng thái')).toBeNull()
    expect(position()).toBe('1 / 3')
  })

  it('study mode filters the deck by status', async () => {
    const { entries } = makeDeck('theory')
    await mount(entries)
    key('3') // card 1 becomes known
    const select = screen.getByLabelText('Lọc theo trạng thái') as HTMLSelectElement
    act(() => {
      fireEvent.change(select, { target: { value: 'known' } })
    })
    await waitFor(() => expect(position()).toBe('1 / 1'))
    expect(screen.getAllByText('Khái niệm 1').length).toBeGreaterThan(0)
  })

  it('shows an empty message when the filter matches nothing', async () => {
    const { entries } = makeDeck('theory')
    await mount(entries)
    const select = screen.getByLabelText('Lọc theo trạng thái') as HTMLSelectElement
    act(() => {
      fireEvent.change(select, { target: { value: 'known' } })
    })
    expect(await screen.findByText(/Không có thẻ nào khớp/)).toBeTruthy()
  })

  it('does not react to keys while typing in an input', async () => {
    const { id, entries } = makeDeck('theory')
    const { api } = await mount(entries)
    const input = document.createElement('input')
    document.body.appendChild(input)
    fireEvent.keyDown(input, { key: '3' })
    expect(position()).toBe('1 / 3')
    expect(api().get(id, 't1')).toBeUndefined()
    input.remove()
  })
})

describe('flashcard session, spelling mode', () => {
  function makeVocab() {
    const id = `test-vocab-${++seq}`
    const items: Item[] = ['apple', 'banana'].map((term, i) => ({ id: `v${i + 1}`, type: 'vocabulary', content: { term, meaning: `nghĩa của ${term}` } }))
    const collection: Collection = { id, title: 'Từ vựng thử', subject: 'Thử nghiệm', contentType: 'vocabulary', description: 'giả', items }
    return { entries: items.map((item) => ({ collection, item })) as Entry[] }
  }
  const field = () => screen.getByPlaceholderText(/Gõ từ tiếng Anh/) as HTMLInputElement
  const type = (v: string) => fireEvent.change(field(), { target: { value: v } })

  beforeEach(() => localStorage.setItem('psh.flashcards.spelling_mode', 'true'))

  it('shows the typing tray on a vocabulary card', async () => {
    await mount(makeVocab().entries)
    expect(field()).toBeTruthy()
  })

  it('a wrong spelling keeps the card closed and says so; typing again clears the message', async () => {
    await mount(makeVocab().entries)
    type('aple')
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    expect(screen.getByText(/Chưa đúng chính tả/)).toBeTruthy()
    type('appl')
    expect(screen.queryByText(/Chưa đúng chính tả/)).toBeNull()
  })

  it('the right word (any case, spaces around) is accepted and the card turns over', async () => {
    await mount(makeVocab().entries)
    type('  Apple ')
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(screen.getByText(/Chính xác/)).toBeTruthy()
    await waitFor(() => expect(screen.queryByPlaceholderText(/Gõ từ tiếng Anh/)).toBeNull(), { timeout: 2500 })
  })

  it('typing in the field does not trigger card hotkeys', async () => {
    await mount(makeVocab().entries)
    fireEvent.keyDown(field(), { key: '1' })
    expect(position()).toBe('1 / 2')
  })
})

describe('flashcard session, feed mode', () => {
  beforeEach(() => localStorage.setItem('psh.flashcards.view_mode', 'feed'))

  it('lists every card instead of one at a time', async () => {
    await mount(makeDeck('theory').entries)
    expect(screen.getByText(/Chế độ cuộn liên tục/)).toBeTruthy()
    for (const n of [1, 2, 3]) expect(screen.getAllByText(`Khái niệm ${n}`).length).toBeGreaterThan(0)
  })

  it('search narrows the list', async () => {
    await mount(makeDeck('theory').entries)
    fireEvent.change(screen.getByPlaceholderText('Tìm kiếm nội dung thẻ...'), { target: { value: 'Khái niệm 2' } })
    expect(screen.queryByText('Khái niệm 1')).toBeNull()
    expect(screen.getAllByText('Khái niệm 2').length).toBeGreaterThan(0)
  })

  it('"show all answers" reveals the definitions, and a grade is recorded', async () => {
    const { id, entries } = makeDeck('theory')
    const { api } = await mount(entries)
    expect(screen.queryByText('Định nghĩa 1')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Hiện tất cả đáp án/ }))
    expect(screen.getAllByText('Định nghĩa 1').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Quên' })[0])
    expect(api().get(id, 't1')?.status).toBe('unknown')
  })

  it('the back arrow returns to the flip view', async () => {
    await mount(makeDeck('theory').entries)
    fireEvent.click(screen.getByTitle('Quay lại chế độ lật thẻ 3D'))
    expect(position()).toBe('1 / 3')
  })
})

describe('flashcard session, hotkey hint bar', () => {
  it('shows the full legend to a new learner', async () => {
    await mount(makeDeck('theory').entries)
    expect(screen.getByText('Trước/Sau')).toBeTruthy()
    expect(screen.queryByText('Hiện đầy đủ')).toBeNull()
  })

  it('shrinks to one line once the learner grades with the keys, and can be expanded again', async () => {
    localStorage.setItem('psh.flashcards.hotkey_use', '30')
    await mount(makeDeck('theory').entries)
    expect(screen.queryByText('Trước/Sau')).toBeNull()
    fireEvent.click(screen.getByText('Hiện đầy đủ'))
    expect(screen.getByText('Trước/Sau')).toBeTruthy()
  })

  it('counts a card graded with a number key', async () => {
    await mount(makeDeck('theory').entries)
    key(' ')
    key('3')
    expect(localStorage.getItem('psh.flashcards.hotkey_use')).toBe('1')
  })
})
