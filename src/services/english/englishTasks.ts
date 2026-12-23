import { localStore } from '../storage/localStore'
import { fieldReader, isObj, toQuestions, type UploadedQuestion } from './fileCheck'
import type { ReadingDrillPassage } from './readingLab'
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
  questions: UploadedQuestion[]
}
type SpeakingRow = { question: string; modelAnswer?: string; translation?: string; keyVocab: string[] }
export interface SpeakingTask {
  skill: 'speaking'
  id: string
  title: string
  tip?: string
  part1: SpeakingRow[]
  part2?: { cuePrompt: string; bulletPoints: string[]; modelAnswer?: string; keyVocab: string[] }
  part3: SpeakingRow[]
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

const SKILLS: Skill[] = ['reading', 'speaking', 'writing']

/** Tells an uploaded task from a study deck or a listening lesson. */
export const looksLikeTask = (raw: unknown) => isObj(raw) && !('items' in raw) && SKILLS.includes(raw.skill as Skill)

/** Check an uploaded file. Every problem is reported with its place; nothing is guessed or filled in. */
export function parseTask(raw: unknown): { task?: EnglishTask; errors: string[] } {
  if (!isObj(raw) || !SKILLS.includes(raw.skill as Skill)) return { errors: ['File phải là một object JSON có "skill" là "reading", "speaking" hoặc "writing".'] }
  const errors: string[] = []
  const { text, optional, words, rows, question } = fieldReader(errors)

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
      questions: rows(raw, 'questions', 'câu', question),
    }
    if (!errors.length && !task.questions.length) errors.push('Bài đọc cần ít nhất một câu trong "questions".')
  } else if (raw.skill === 'speaking') {
    const speakingRows = (part: 'part1' | 'part3') =>
      rows(raw, part, `${part}, câu`, (q, where) => ({
        question: text(q, 'question', where),
        modelAnswer: optional(q, 'modelAnswer', where),
        translation: optional(q, 'translation', where),
        keyVocab: words(q, 'keyVocab', where),
      }))
    task = {
      skill: 'speaking',
      id,
      title,
      tip: optional(raw, 'tip'),
      part1: speakingRows('part1'),
      part3: speakingRows('part3'),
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
    if (!errors.length && !task.part1.length && !task.part2 && !task.part3.length) errors.push('Đề nói cần có "part1", "part3" (danh sách câu hỏi) hoặc "part2" (thẻ gợi ý).')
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
  return [t.part1.length ? `Part 1: ${t.part1.length} câu` : '', t.part2 ? 'Part 2: 1 thẻ gợi ý' : '', t.part3.length ? `Part 3: ${t.part3.length} câu` : ''].filter(Boolean).join(' · ')
}

// The rooms were built for the bundled tasks: uploaded ones are given the same shape.
export const toPassage = (t: ReadingTask): ReadingDrillPassage => ({
  id: t.id,
  title: t.title,
  academicField: t.field ?? '',
  passage: t.passage,
  questions: toQuestions(t.id, t.questions),
})
const toTopic = (t: SpeakingTask, part: 'part1' | 'part3'): SpeakingPart1Topic => ({
  id: t.id,
  topic: t.title,
  examinerTip: t.tip ?? '',
  questions: t[part].map((q) => ({ question: q.question, modelAnswer: q.modelAnswer ?? '', translation: q.translation ?? '', keyVocab: q.keyVocab })),
})
export const toPart1 = (t: SpeakingTask) => toTopic(t, 'part1')
export const toPart3 = (t: SpeakingTask) => toTopic(t, 'part3')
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
  lexicalHighlights: t.part2!.keyVocab,
})
export const toWritingPrompt = (t: WritingTask): WritingPrompt => ({
  id: t.id,
  taskType: t.taskType,
  title: t.title,
  prompt: t.prompt,
  targetWordCount: t.taskType === 'Task 1' ? 150 : 250,
  recommendedMinutes: t.taskType === 'Task 1' ? 20 : 40,
  band8Sample: t.sample ?? '',
  modelHighlights: t.keyVocab,
})
