// @vitest-environment jsdom
/**
 * Behaviour tests for the quiz runner: practice feedback, exam submission, the result screen and what gets recorded.
 * Questions are made up here, so the tests do not depend on bundled content.
 */
import 'fake-indexeddb/auto'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuizRunner from './QuizRunner'
import { ProgressProvider, useProgress } from '../../features/learning/ProgressContext'
import { ToastProvider } from '../ui'
import { ItemEditHost } from '../ui/ItemEditDialog'
import { buildQuiz, type Question } from '../../services/quiz/generate'
import { loadExamDraft } from '../../services/quiz/examDraft'
import { entriesFor, refreshDataCollections } from '../../data'
import { saveCustomCollections } from '../../services/storage/customCollections'
import { speakEnglish } from '../../utils/speech'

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
vi.mock('../../utils/speech', async (original) => ({ ...(await original<object>()), speakEnglish: vi.fn(), stopSpeaking: () => {} }))
vi.mock('../../utils/haptic', () => ({ haptic: () => {}, isHapticEnabled: () => false, setHapticEnabled: () => {} }))
vi.mock('../../utils/confetti', () => ({ fireConfetti: () => {} }))

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null })) as never
  window.scrollTo = (() => {}) as never
  Element.prototype.scrollIntoView = () => {}
})
beforeEach(() => localStorage.clear())
afterEach(() => cleanup())

let seq = 0
/** Fresh question ids per test (progress is kept in IndexedDB). Question 1 is B, 2 is true, 3 is C. */
function makeQuestions() {
  const c = `quiz-test-${++seq}`
  const opts = ['A', 'B', 'C', 'D'].map((key) => ({ key, text: `Phương án ${key}` }))
  const qs: Question[] = [
    { id: `${c}::m1`, collectionId: c, itemId: 'm1', kind: 'mc', prompt: 'Câu trắc nghiệm một', options: opts, answer: 'B', answerText: 'Phương án B', explanation: 'Vì B đúng.' },
    { id: `${c}::t1`, collectionId: c, itemId: 't1', kind: 'tf', prompt: 'Câu đúng sai hai', answer: true },
    { id: `${c}::m2`, collectionId: c, itemId: 'm2', kind: 'mc', prompt: 'Câu trắc nghiệm ba', options: opts, answer: 'C', answerText: 'Phương án C' },
  ]
  return { c, qs }
}

type Api = ReturnType<typeof useProgress>

async function mount(qs: Question[], mode: 'practice' | 'exam', extra: Partial<Parameters<typeof QuizRunner>[0]> = {}) {
  let api!: Api
  const Probe = () => {
    api = useProgress()
    return null
  }
  const onExit = vi.fn()
  const onRetry = vi.fn()
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <Probe />
          <ItemEditHost />
          <QuizRunner questions={qs} mode={mode} onExit={onExit} onRetry={onRetry} {...extra} />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  await waitFor(() => expect(api.loaded).toBe(true))
  return { api: () => api, onExit, onRetry }
}

const key = (k: string) => fireEvent.keyDown(window, { key: k })
const progressLabel = () => screen.getByText(/^\d+ \/ \d+$/).textContent

describe('quiz runner, practice mode', () => {
  it('records every question once, the last one too', async () => {
    const { c, qs } = makeQuestions()
    const { api } = await mount(qs, 'practice')
    for (const k of ['b', '1', 'c']) {
      key(k)
      key('Enter')
    }
    await waitFor(() => expect(screen.getByText('Kết quả bài làm')).toBeTruthy())
    await waitFor(() => expect(api().activity.filter((a) => a.collectionId === c).map((a) => a.itemId).sort()).toEqual(['m1', 'm2', 't1']))
  })

  it('reads a listening question aloud, hides the word until it is answered, then shows its sound and example', async () => {
    const c = 'quiz-listen'
    saveCustomCollections([{ id: c, title: 'T', subject: 'S', description: '', contentType: 'vocabulary', items: [{ id: 'w', type: 'vocabulary', content: { term: 'harbour', meaning: 'bến cảng', pronunciation: '/ˈhɑːbə/', example: 'Boats left the harbour.' } }] }])
    refreshDataCollections()
    const options = [{ key: 'A', text: 'bến cảng' }, { key: 'B', text: 'ngọn núi' }]
    await mount([{ id: 'q', collectionId: c, itemId: 'w', kind: 'mc', prompt: 'Nghe và chọn nghĩa đúng', say: 'harbour', options, answer: 'A', answerText: 'bến cảng' }], 'practice')
    expect(vi.mocked(speakEnglish).mock.calls).toEqual([['harbour']])
    expect(screen.queryByText('harbour')).toBeNull()
    key('b')
    expect(await screen.findByText('/ˈhɑːbə/')).toBeTruthy()
    expect(screen.getByText('Boats left the harbour.')).toBeTruthy()
    expect(screen.queryByText(/chưa có giải thích/)).toBeNull()
  })

  it('a wrong key corrected in the middle of a quiz counts at once, also with shuffled options', async () => {
    const c = 'quiz-edit'
    saveCustomCollections([{ id: c, title: 'T', subject: 'S', description: 'd', contentType: 'multiple-choice', items: [{ id: 'q', type: 'multiple-choice', content: { question: 'Hỏi?', options: [{ key: 'A', text: 'sai' }, { key: 'B', text: 'đúng' }, { key: 'C', text: 'khác' }], answer: 'A' } }] }])
    refreshDataCollections()
    const qs = buildQuiz(entriesFor(c), { count: 1, kinds: ['mc'], randomize: false, shuffleOptions: true })
    const { api } = await mount(qs, 'practice')
    key((qs[0] as Question & { kind: 'mc' }).options.find((o) => o.text === 'đúng')!.key)
    expect(await screen.findByText('Chưa đúng')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Sửa câu này' }))
    key('Enter') // the quiz behind the dialog must not move on
    expect(api().activity.filter((a) => a.collectionId === c)).toEqual([])
    fireEvent.click(screen.getByLabelText('A là đáp án đúng'))
    fireEvent.click(screen.getByLabelText('B là đáp án đúng'))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    expect(await screen.findByText('Chính xác!')).toBeTruthy()
    key('Enter')
    await waitFor(() => expect(api().get(c, 'q')?.lastResult).toBe('correct'))
  })

  it('shows the first question and its position', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    expect(screen.getByText('Câu trắc nghiệm một')).toBeTruthy()
    expect(progressLabel()).toBe('1 / 3')
  })

  it('a right answer is checked at once and shows the explanation', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    key('b')
    expect(await screen.findByText(/Vì B đúng/)).toBeTruthy()
  })

  it('a wrong answer shows the correct one', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    key('a')
    expect(await screen.findByText(/Đáp án đúng: B\. Phương án B/)).toBeTruthy()
  })

  it('Enter moves on after a question has been checked', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    key('b')
    key('Enter')
    expect(progressLabel()).toBe('2 / 3')
    expect(screen.getByText('Câu đúng sai hai')).toBeTruthy()
  })

  it('the arrow keys do not skip a question that has not been answered', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    key('ArrowRight')
    expect(progressLabel()).toBe('1 / 3')
  })

  it('answering every question ends on the result screen, records each answer and offers a retry of the misses', async () => {
    const { c, qs } = makeQuestions()
    const { api, onRetry } = await mount(qs, 'practice')
    key('b') // right
    key('Enter')
    key('2') // false: wrong
    key('Enter')
    key('c') // right
    key('Enter') // last question: finishes
    expect(await screen.findByText('Kết quả bài làm')).toBeTruthy()
    expect(screen.getByText('67%')).toBeTruthy()
    await waitFor(() => {
      expect(api().get(c, 'm1')?.status).toBe('known')
      expect(api().get(c, 't1')?.status).toBe('unknown')
      expect(api().get(c, 'm2')?.status).toBe('known')
    })
    fireEvent.click(screen.getByRole('button', { name: /Làm lại câu sai \(1\)/ }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onRetry.mock.calls[0][0].map((q: Question) => q.itemId)).toEqual(['t1'])
  })

  it('a perfect run has no retry button', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    key('b')
    key('Enter')
    key('1') // true
    key('Enter')
    key('c')
    key('Enter')
    expect(await screen.findByText('Kết quả bài làm')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Làm lại câu sai/ })).toBeNull()
  })

  it('the result screen can filter to the wrong answers only', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'practice')
    key('a') // wrong
    key('Enter')
    key('1') // right
    key('Enter')
    key('c') // right
    key('Enter')
    await screen.findByText('Kết quả bài làm')
    fireEvent.click(screen.getByRole('button', { name: /Câu sai \(1\)/ }))
    expect(screen.getByText(/Đang hiển thị 1 câu/)).toBeTruthy()
  })

  it('"Bài mới" leaves the quiz', async () => {
    const { qs } = makeQuestions()
    const { onExit } = await mount(qs, 'practice')
    key('b')
    key('Enter')
    key('1')
    key('Enter')
    key('c')
    key('Enter')
    await screen.findByText('Kết quả bài làm')
    fireEvent.click(screen.getByRole('button', { name: 'Bài mới' }))
    expect(onExit).toHaveBeenCalled()
  })
})

describe('quiz runner, exam mode', () => {
  it('gives no feedback while answering and lets the learner move freely', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'exam')
    key('a')
    expect(screen.queryByText(/Đáp án đúng/)).toBeNull()
    key('ArrowRight')
    expect(progressLabel()).toBe('2 / 3')
    key('ArrowLeft')
    expect(progressLabel()).toBe('1 / 3')
  })

  it('submitting scores out of 10, saves the exam and records every answer', async () => {
    const { c, qs } = makeQuestions()
    const { api } = await mount(qs, 'exam', { exam: { title: 'Thi thử thử', collectionId: c } })
    key('b') // right
    key('ArrowRight')
    key('2') // wrong
    key('ArrowRight')
    key('c') // right
    // everything answered and nothing flagged: no confirmation step
    fireEvent.click(screen.getByRole('button', { name: /Nộp bài/ }))
    expect(await screen.findByText('Kết quả bài làm')).toBeTruthy()
    expect(screen.getByText(/\/ 10/)).toBeTruthy()
    expect(screen.getByText('6.7')).toBeTruthy()
    await waitFor(() => expect(api().exams.some((e) => e.collectionId === c)).toBe(true))
    expect(api().exams.find((e) => e.collectionId === c)).toMatchObject({ title: 'Thi thử thử', total: 3, correct: 2 })
    await waitFor(() => {
      expect(api().get(c, 'm1')?.status).toBe('known')
      expect(api().get(c, 't1')?.status).toBe('unknown')
    })
  })

  it('asks for confirmation when questions are unanswered, and they count as wrong', async () => {
    const { c, qs } = makeQuestions()
    const { api } = await mount(qs, 'exam', { exam: { title: 'Bỏ trống', collectionId: c } })
    key('b') // only the first question is answered
    fireEvent.click(screen.getByRole('button', { name: /Nộp bài/ }))
    const dialog = await screen.findByRole('dialog', { name: /Kiểm tra trước khi nộp bài/ })
    fireEvent.click(within(dialog).getByRole('button', { name: /Nộp bài ngay/ }))
    await screen.findByText('Kết quả bài làm')
    await waitFor(() => expect(api().exams.some((e) => e.collectionId === c)).toBe(true))
    expect(api().exams.find((e) => e.collectionId === c)).toMatchObject({ total: 3, correct: 1 })
  })

  it('going back from the confirmation keeps the exam open', async () => {
    const { qs } = makeQuestions()
    await mount(qs, 'exam')
    fireEvent.click(screen.getByRole('button', { name: /Nộp bài/ }))
    await screen.findByRole('dialog')
    key('Escape')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText('Kết quả bài làm')).toBeNull()
  })
})

describe('quiz runner, timed exam', () => {
  it('shows the countdown and ends the exam by itself when the time is up', async () => {
    const { c, qs } = makeQuestions()
    const { api } = await mount(qs, 'exam', { exam: { title: 'Có hẹn giờ', collectionId: c, limitSec: 2 } })
    expect(screen.getByText(/^00:0[12]$/)).toBeTruthy()
    key('b') // one right answer before time runs out
    await screen.findByText('Kết quả bài làm', {}, { timeout: 5000 })
    await waitFor(() => expect(api().exams.some((e) => e.collectionId === c)).toBe(true))
    const saved = api().exams.find((e) => e.collectionId === c)!
    expect(saved).toMatchObject({ title: 'Có hẹn giờ', total: 3, correct: 1, limitSec: 2 })
  }, 15000)

  it('an exam without a limit shows no countdown', async () => {
    const { c, qs } = makeQuestions()
    await mount(qs, 'exam', { exam: { title: 'Không hẹn giờ', collectionId: c } })
    expect(screen.queryByText(/^\d\d:\d\d$/)).toBeNull()
  })
})

describe('leaving in the middle', () => {
  it('practice: records a checked question even when "next" was never pressed', async () => {
    const { c, qs } = makeQuestions()
    const { api } = await mount(qs, 'practice')
    fireEvent.click(screen.getByText('Phương án B'))
    const check = screen.queryByRole('button', { name: /Kiểm tra/ })
    if (check) fireEvent.click(check)
    const { record } = api()
    expect(record).toBeTruthy()
    expect(api().get(c, 'm1')).toBeUndefined()
    window.dispatchEvent(new Event('pagehide'))
    await waitFor(() => expect(api().get(c, 'm1')?.correct).toBe(1))
    // leaving again must not count it twice
    window.dispatchEvent(new Event('pagehide'))
    await new Promise((r) => setTimeout(r, 20))
    expect(api().get(c, 'm1')?.correct).toBe(1)
  })

  it('exam: asks first, keeps a draft, continues from it and drops it when submitted', async () => {
    const { qs } = makeQuestions()
    const exam = { title: 'Đề', collectionId: 'x', limitSec: 600 }
    const { onExit } = await mount(qs, 'exam', { exam })
    fireEvent.click(screen.getByText('Phương án B'))
    fireEvent.click(screen.getByRole('button', { name: 'Thoát' }))
    expect(onExit).not.toHaveBeenCalled()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Thoát' }))
    expect(onExit).toHaveBeenCalledOnce()
    cleanup()

    const draft = loadExamDraft()!
    expect(draft.answers[qs[0].id]).toBe('B')
    expect(draft.exam).toEqual(exam)
    await mount(draft.questions, 'exam', { exam: draft.exam, draft: { ...draft, usedMs: 700_000 } })
    // the time already used counts: the limit has passed, so the exam is submitted
    await waitFor(() => expect(loadExamDraft()).toBeNull(), { timeout: 3000 })
  })
})
