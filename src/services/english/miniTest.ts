import type { ActivityRecord } from '../../types'
import { shuffle } from '../../utils'
import { SECTION1_DRILLS } from './listeningLab'
import type { ListeningLesson } from './listeningLessons'
import type { ReadingDrillPassage } from './readingLab'

export const MINI_TEST_ID = 'english-mini-test'
const LISTENING = 5
const PASSAGES = 2

export interface MiniTest {
  listening: { item: ListeningLesson['form'][number]; accent: 'UK' | 'US'; from: string }[]
  reading: ReadingDrillPassage[]
  minutes: number
}

/** The real test gives 20 minutes for about 13 reading questions. */
export const readingMinutes = (questions: number) => Math.ceil(questions * 1.5)

/** Same name in the log of the listening room, which adds the place in the lesson. */
const logName = (collectionId: string, itemId = '') => `${collectionId}|${itemId.replace(/ \(câu \d+\)$/, '')}`

/**
 * A random short test from the bundled and the uploaded exercises: one minute per listening question, then the reading time.
 * Exercises never done come first, then the ones done longest ago.
 */
export function buildMiniTest(lessons: ListeningLesson[], passages: ReadingDrillPassage[], activity: ActivityRecord[] = []): MiniTest {
  const last = new Map<string, string>()
  for (const a of activity) {
    const key = a.kind === 'reading' ? a.collectionId : a.kind === 'listening' ? logName(a.collectionId, a.itemId) : ''
    if (key && a.ts > (last.get(key) ?? '')) last.set(key, a.ts)
  }
  const pick = <T>(list: T[], n: number, key: (x: T) => string) => {
    const at = (x: T) => last.get(key(x)) ?? ''
    return shuffle(list).sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0)).slice(0, n)
  }
  const pool = [{ title: 'Bài có sẵn', accent: 'UK' as const, form: SECTION1_DRILLS }, ...lessons].flatMap((l) => l.form.map((item) => ({ item, accent: l.accent, from: l.title })))
  const listening = pick(pool, LISTENING, (q) => logName(`nghe:${q.from}`, `Bài nghe: ${q.item.label}`))
  const reading = pick(passages, PASSAGES, (p) => `doc:${p.title}`)
  return { listening, reading, minutes: listening.length + readingMinutes(reading.reduce((n, p) => n + p.questions.length, 0)) }
}

/** The short test being taken, with a copy of its exercises. Like the exam draft it stays on this device. */
export interface MiniDraft {
  test: MiniTest
  typed: Record<number, string>
  answers: Record<string, string>
  heard: number[]
  step: number
  /** seconds left; the clock does not run while the test is closed */
  left: number
}
const KEY = 'psh.mini_test.draft'

export function loadMiniDraft(): MiniDraft | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as MiniDraft | null
    const ok =
      d &&
      Array.isArray(d.test?.listening) &&
      d.test.listening.every((q) => typeof q?.item?.answer === 'string' && typeof q.item.spokenText === 'string') &&
      Array.isArray(d.test.reading) &&
      d.test.reading.every((p) => typeof p?.passage === 'string' && Array.isArray(p.questions)) &&
      Array.isArray(d.heard) &&
      d.typed &&
      d.answers &&
      d.left > 0
    return ok ? d : null
  } catch {
    return null
  }
}

/** Returns false when the browser refuses to store it. */
export function saveMiniDraft(d: MiniDraft): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(d))
    return true
  } catch {
    return false
  }
}

export function clearMiniDraft() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing stored */
  }
}
