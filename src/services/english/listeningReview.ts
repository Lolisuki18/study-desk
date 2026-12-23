import type { ProgressRecord } from '../../types'
import { MAX_LEVEL, applyResult, emptyProgress, isDue } from '../review/srs'
import { localStore } from '../storage/localStore'
import { parseLesson, type ListeningLesson } from './listeningLessons'

/**
 * Listening questions answered wrong, brought back on the same days as cards (1, 3, 7, 14, 30). They are not cards of a
 * collection, so they are kept here with a copy of the question: it still works after its lesson was deleted.
 */
export interface ReviewItem {
  accent: 'UK' | 'US'
  form?: ListeningLesson['form'][number]
  dictation?: ListeningLesson['dictation'][number]
  progress: ProgressRecord
  /** last answer; a merge of two devices keeps the newer one */
  at: string
}
type Question = Pick<ReviewItem, 'form' | 'dictation'>

/** The same checks as an uploaded lesson, for a single question. */
const clean = (q: Question): Question | undefined => {
  const l = parseLesson({ title: '-', form: q.form ? [q.form] : [], dictation: q.dictation ? [q.dictation] : [] }).lesson
  return l && { form: l.form[0], dictation: l.dictation[0] }
}
const keyOf = ({ form, dictation }: Question) => (form ? `form|${form.label}|${form.spokenText}` : `dictation|${dictation?.text}`)

const store = localStore<Record<string, ReviewItem>>('psh.listening_review', (raw) => {
  const out: Record<string, ReviewItem> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const v of Object.values(raw as Record<string, ReviewItem>)) {
    const q = v && typeof v === 'object' ? clean(v) : undefined
    if (q && typeof v.progress?.level === 'number' && typeof v.progress.nextReview === 'string') out[keyOf(q)] = { ...q, accent: v.accent === 'US' ? 'US' : 'UK', progress: v.progress, at: String(v.at) }
  }
  return out
})
export const useListeningReview = store.use

/** Call with the first try of a question. A wrong one enters the list; a right one only counts when it is due. */
export function trackListening(question: Question, accent: 'UK' | 'US', correct: boolean, now = new Date()): boolean {
  const q = clean(question)
  if (!q) return true
  const key = keyOf(q)
  const { [key]: old, ...rest } = store.get()
  if (correct && (!old || !isDue(old.progress, now))) return true
  // right again after the longest wait: learned, so it leaves the list
  if (correct && old!.progress.level >= MAX_LEVEL) return store.set(rest)
  const progress = applyResult(old?.progress ?? emptyProgress('nghe', key), correct, { now })
  return store.set({ ...rest, [key]: { ...q, accent: old?.accent ?? accent, progress, at: now.toISOString() } })
}

const due = (all: Record<string, ReviewItem>, now: Date) => Object.values(all).filter((r) => isDue(r.progress, now))
export const useDueListening = () => due(useListeningReview(), new Date()).length

export const REVIEW_ID = '__on-cau-nghe-sai'

/** The questions due now as a lesson, or undefined when there are none. */
export function reviewLesson(now = new Date()): ListeningLesson | undefined {
  const items = due(store.get(), now)
  if (!items.length) return undefined
  return {
    id: REVIEW_ID,
    title: 'Ôn câu nghe sai',
    // shortcut: one voice for the whole round, that of the first question; give each question its own if learners ask
    accent: items[0].accent,
    form: items.flatMap((r) => r.form ?? []),
    dictation: items.flatMap((r) => r.dictation ?? []),
  }
}
