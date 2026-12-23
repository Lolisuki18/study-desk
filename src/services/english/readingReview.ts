import type { ProgressRecord } from '../../types'
import { isDue } from '../review/srs'
import { localStore } from '../storage/localStore'
import { BILINGUAL_PASSAGES } from './cambridgeBank'
import { toPassage, useTasks, type EnglishTask } from './englishTasks'
import { TFNG_DRILLS, type ReadingDrillPassage, type ReadingQuestion } from './readingLab'
import { MORE_PASSAGES } from './readingPassages'
import { reschedule } from './wrongReview'

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export const BUNDLED_PASSAGES = [...TFNG_DRILLS, ...BILINGUAL_PASSAGES, ...MORE_PASSAGES]
/** Bundled passages, then the uploaded ones. */
export const allPassages = (tasks: EnglishTask[]): ReadingDrillPassage[] => [...BUNDLED_PASSAGES, ...tasks.flatMap((t) => (t.skill === 'reading' ? toPassage(t) : []))]

// --- the last score of each passage
export interface ReadingScore {
  correct: number
  total: number
  at: string
}
const scores = localStore<Record<string, ReadingScore>>('psh.reading_scores', (raw) =>
  isObj(raw) ? (Object.fromEntries(Object.entries(raw).filter(([, v]) => isObj(v) && typeof v.correct === 'number' && typeof v.total === 'number')) as Record<string, ReadingScore>) : {},
)
export const useReadingScores = scores.use
export const saveReadingScore = (passageId: string, correct: number, total: number) => scores.set({ ...scores.get(), [passageId]: { correct, total, at: new Date().toISOString() } })

// --- questions answered wrong. Only their place is kept: the text is read from the passage, so a deleted or edited one drops out by itself.
interface Item {
  progress: ProgressRecord
  at: string
}
const store = localStore<Record<string, Item>>('psh.reading_review', (raw) =>
  isObj(raw)
    ? (Object.fromEntries(Object.entries(raw).filter(([, v]) => isObj(v) && isObj(v.progress) && typeof v.progress.level === 'number' && typeof v.progress.nextReview === 'string')) as Record<string, Item>)
    : {},
)
const keyOf = (passageId: string, q: ReadingQuestion) => `${passageId}|${q.statement}`

/** Record the answered questions of one passage. Returns false when the browser refused to store them. */
export function trackReading(passageId: string, results: { question: ReadingQuestion; correct: boolean }[], now = new Date()): boolean {
  const next = { ...store.get() }
  for (const { question, correct } of results) {
    const key = keyOf(passageId, question)
    const progress = reschedule(next[key]?.progress, key, correct, now)
    if (progress === null) delete next[key]
    else if (progress) next[key] = { progress, at: now.toISOString() }
  }
  return store.set(next)
}

/** The passages that have questions due, each with only those questions. */
export function duePassages(passages: ReadingDrillPassage[], now = new Date(), all = store.get()): ReadingDrillPassage[] {
  return passages.flatMap((p) => {
    const questions = p.questions.filter((q) => {
      const item = all[keyOf(p.id, q)]
      return item && isDue(item.progress, now)
    })
    return questions.length ? [{ ...p, questions }] : []
  })
}
/** Every question still being reviewed, due or not. */
export function useWrongReading() {
  const all = store.use()
  return allPassages(useTasks()).flatMap((passage) =>
    passage.questions.flatMap((question) => {
      const key = keyOf(passage.id, question)
      return all[key] ? [{ key, passage, question, progress: all[key].progress }] : []
    }),
  )
}
export function useDueReading(): number {
  const all = store.use()
  return duePassages(allPassages(useTasks()), new Date(), all).reduce((n, p) => n + p.questions.length, 0)
}
