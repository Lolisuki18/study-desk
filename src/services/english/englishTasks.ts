import { localStore } from '../storage/localStore'
import { GAP, optionLetter, type ReadingDrillPassage, type TFNGChoice } from './readingLab'
import type { SpeakingPart1Topic, SpeakingPart2CueCard } from './speakingLab'
import type { WritingPrompt } from './writingLab'

/** Reading, speaking and writing tasks the learner uploaded as JSON. `skill` tells them apart; the title identifies a task. */
export type Skill = 'reading' | 'speaking' | 'writing'

export interface ReadingTask {
  skill: 'reading'
  id: string
  title: string
  field?: string
  passage: string
  /** `options` makes it multiple choice, `answers` a gap to fill; neither: True / False / Not Given */
  questions: { statement: string; correct?: string; options?: string[]; answers?: string[]; explanation?: string; quote?: string }[]
}
export interface SpeakingTask {
  skill: 'speaking'
  id: string
  title: string
  tip?: string
  part1: { question: string; modelAnswer?: string; translation?: string; keyVocab: string[] }[]
  part2?: { cuePrompt: string; bulletPoints: string[]; modelAnswer?: string; keyVocab: string[] }
}
export interface WritingTask {
  skill: 'writing'
  id: string
  title: string
  taskType: 'Task 1' | 'Task 2'
  prompt: string
  sample?: string
  keyVocab: string[]
}
export type EnglishTask = ReadingTask | SpeakingTask | WritingTask

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const SKILLS: Skill[] = ['reading', 'speaking', 'writing']
const CHOICES: TFNGChoice[] = ['TRUE', 'FALSE', 'NOT GIVEN']

/** Tells an uploaded task from a study deck or a listening lesson. */
export const looksLikeTask = (raw: unknown) => isObj(raw) && !('items' in raw) && SKILLS.includes(raw.skill as Skill)

/** Check an uploaded file. Every problem is reported with its place; nothing is guessed or filled in. */
export function parseTask(raw: unknown): { task?: EnglishTask; errors: string[] } {
  if (!isObj(raw) || !SKILLS.includes(raw.skill as Skill)) return { errors: ['File phải là một object JSON có "skill" là "reading", "speaking" hoặc "writing".'] }
  const errors: string[] = []
  const text = (o: Obj, field: string, where = ''): string => {
    const v = o[field]
    if (typeof v === 'string' && v.trim()) return v.trim()
    errors.push(`${where}thiếu "${field}" (phải là chữ, đặt trong dấu ngoặc kép).`)
    return ''
  }
  const optional = (o: Obj, field: string, where = ''): string | undefined => {
    const v = o[field]
    if (v === undefined || v === null || v === '') return undefined
    if (typeof v !== 'string') errors.push(`${where}"${field}" phải là chữ.`)
    return typeof v === 'string' ? v.trim() || undefined : undefined
  }
  const words = (o: Obj, field: string, where = ''): string[] => {
    const v = o[field] ?? []
    if (Array.isArray(v) && v.every((x) => typeof x === 'string')) return v.map((x: string) => x.trim()).filter(Boolean)
    errors.push(`${where}"${field}" phải là danh sách các chuỗi chữ.`)
    return []
  }
  const rows = <T,>(field: string, label: string, read: (row: Obj, where: string) => T): T[] => {
    const v = raw[field] ?? []
    if (!Array.isArray(v)) {
      errors.push(`"${field}" phải là một danh sách.`)
      return []
    }
    return v.flatMap((row: unknown, i) => {
      if (isObj(row)) return [read(row, `${label} ${i + 1}: `)]
      errors.push(`${label} ${i + 1}: phải là một object.`)
      return []
    })
  }

  const title = text(raw, 'title')
  const id = `${raw.skill as Skill}:${title}`
  let task: EnglishTask
  if (raw.skill === 'reading') {
    task = {
      skill: 'reading',
      id,
      title,
      field: optional(raw, 'field'),
      passage: text(raw, 'passage'),
      questions: rows('questions', 'câu', (q, where) => {
        const rest = () => ({ statement: text(q, 'statement', where), explanation: optional(q, 'explanation', where), quote: optional(q, 'quote', where) })
        if (q.options !== undefined && q.answers !== undefined) errors.push(`${where}chỉ dùng một trong hai: "options" (trắc nghiệm) hoặc "answers" (điền từ).`)
        if (q.answers !== undefined) {
          const answers = words(q, 'answers', where)
          if (!answers.length) errors.push(`${where}"answers" cần ít nhất một đáp án.`)
          if (typeof q.statement === 'string' && !q.statement.includes(GAP)) errors.push(`${where}câu điền từ phải có chỗ trống "${GAP}" trong "statement".`)
          return { ...rest(), answers }
        }
        const correct = String(q.correct ?? '').trim().toUpperCase()
        if (q.options !== undefined) {
          const options = words(q, 'options', where)
          const letters = options.map((_, i) => optionLetter(i))
          if (options.length < 2 || options.length > 8) errors.push(`${where}"options" cần từ 2 đến 8 lựa chọn.`)
          else if (!letters.includes(correct)) errors.push(`${where}"correct" phải là chữ cái của một lựa chọn: ${letters.join(', ')}.`)
          return { ...rest(), options, correct }
        }
        if (!CHOICES.includes(correct as TFNGChoice)) errors.push(`${where}"correct" chỉ nhận "TRUE", "FALSE" hoặc "NOT GIVEN".`)
        return { ...rest(), correct }
      }),
    }
    if (!errors.length && !task.questions.length) errors.push('Bài đọc cần ít nhất một câu trong "questions".')
  } else if (raw.skill === 'speaking') {
    task = {
      skill: 'speaking',
      id,
      title,
      tip: optional(raw, 'tip'),
      part1: rows('part1', 'part1, câu', (q, where) => ({
        question: text(q, 'question', where),
        modelAnswer: optional(q, 'modelAnswer', where),
        translation: optional(q, 'translation', where),
        keyVocab: words(q, 'keyVocab', where),
      })),
    }
    if (raw.part2 !== undefined && !isObj(raw.part2)) errors.push('"part2" phải là một object.')
    if (isObj(raw.part2)) {
      const p = raw.part2
      task.part2 = {
        cuePrompt: text(p, 'cuePrompt', 'part2: '),
        bulletPoints: words(p, 'bulletPoints', 'part2: '),
        modelAnswer: optional(p, 'modelAnswer', 'part2: '),
        keyVocab: words(p, 'keyVocab', 'part2: '),
      }
    }
    if (!errors.length && !task.part1.length && !task.part2) errors.push('Đề nói cần có "part1" (danh sách câu hỏi) hoặc "part2" (thẻ gợi ý).')
  } else {
    if (raw.taskType !== 'Task 1' && raw.taskType !== 'Task 2') errors.push('"taskType" chỉ nhận "Task 1" hoặc "Task 2".')
    task = {
      skill: 'writing',
      id,
      title,
      taskType: raw.taskType === 'Task 1' ? 'Task 1' : 'Task 2',
      prompt: text(raw, 'prompt'),
      sample: optional(raw, 'sample'),
      keyVocab: words(raw, 'keyVocab'),
    }
  }
  return errors.length ? { errors } : { task, errors }
}

const store = localStore<EnglishTask[]>('psh.english_tasks', (raw) => (Array.isArray(raw) ? raw.flatMap((r) => parseTask(r).task ?? []) : []))
export const getTasks = store.get
export const saveTasks = store.set
export const useTasks = store.use

/** Add a task, or replace the one of the same skill and title in its place. */
export function addTask(task: EnglishTask): { ok: boolean; replaced: boolean } {
  const list = getTasks()
  const replaced = list.some((t) => t.id === task.id)
  return { ok: saveTasks(replaced ? list.map((t) => (t.id === task.id ? task : t)) : [...list, task]), replaced }
}
export const deleteTask = (id: string) => saveTasks(getTasks().filter((t) => t.id !== id))

/** What is in the task, in a few words. */
export function taskSummary(t: EnglishTask): string {
  if (t.skill === 'reading') return `${t.questions.length} câu hỏi`
  if (t.skill === 'writing') return t.taskType
  return [t.part1.length ? `Part 1: ${t.part1.length} câu` : '', t.part2 ? 'Part 2: 1 thẻ gợi ý' : ''].filter(Boolean).join(' · ')
}

// The rooms were built for the bundled tasks: uploaded ones are given the same shape.
export const toPassage = (t: ReadingTask): ReadingDrillPassage => ({
  id: t.id,
  title: t.title,
  academicField: t.field ?? '',
  passage: t.passage,
  questions: t.questions.map((q, i) => ({ id: `${t.id}#${i}`, statement: q.statement, correct: q.correct ?? '', options: q.options, answers: q.answers, explanation: q.explanation ?? '', referenceQuote: q.quote ?? '' })),
})
export const toPart1 = (t: SpeakingTask): SpeakingPart1Topic => ({
  id: t.id,
  topic: t.title,
  examinerTip: t.tip ?? '',
  questions: t.part1.map((q) => ({ question: q.question, modelAnswer: q.modelAnswer ?? '', translation: q.translation ?? '', keyVocab: q.keyVocab })),
})
export const toCueCard = (t: SpeakingTask & { part2: object }): SpeakingPart2CueCard => ({
  id: t.id,
  title: t.title,
  cuePrompt: t.part2!.cuePrompt,
  bulletPoints: t.part2!.bulletPoints,
  preparationTimeSeconds: 60,
  speakingTimeSeconds: 120,
  frameworkGuide: [],
  modelAnswer: t.part2!.modelAnswer ?? '',
  translation: '',
  bandScore: 'Đề của bạn',
  lexicalHighlights: t.part2!.keyVocab,
})
export const toWritingPrompt = (t: WritingTask): WritingPrompt => ({
  id: t.id,
  taskType: t.taskType,
  title: t.title,
  prompt: t.prompt,
  targetWordCount: t.taskType === 'Task 1' ? 150 : 250,
  recommendedMinutes: t.taskType === 'Task 1' ? 20 : 40,
  modelOutline: [],
  band8Sample: t.sample ?? '',
  modelHighlights: t.keyVocab,
})
