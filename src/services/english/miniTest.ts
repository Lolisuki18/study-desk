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

/** A random short test from the bundled and the uploaded exercises: one minute per listening question, then the reading time. */
export function buildMiniTest(lessons: ListeningLesson[], passages: ReadingDrillPassage[]): MiniTest {
  const pool = [{ title: 'Bài có sẵn', accent: 'UK' as const, form: SECTION1_DRILLS }, ...lessons].flatMap((l) => l.form.map((item) => ({ item, accent: l.accent, from: l.title })))
  const listening = shuffle(pool).slice(0, LISTENING)
  const reading = shuffle(passages).slice(0, PASSAGES)
  return { listening, reading, minutes: listening.length + readingMinutes(reading.reduce((n, p) => n + p.questions.length, 0)) }
}
