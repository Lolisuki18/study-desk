// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { addTask, getTasks, looksLikeTask, parseTask, saveTasks } from './englishTasks'
import { SAMPLES, aiPrompt, parseJsonText, type FileKind } from './englishFiles'
import { looksLikeLesson, parseLesson } from './listeningLessons'
import { mergeExtras } from '../storage/extras'
import { validateCollection } from '../../utils/validate'

beforeEach(() => void saveTasks([]))

describe('uploaded reading, speaking and writing tasks', () => {
  it('accepts every sample, and never mistakes one format for another', () => {
    for (const kind of ['reading', 'speaking', 'writing'] as const) {
      expect(parseTask(SAMPLES[kind]).errors, kind).toEqual([])
      expect(looksLikeTask(SAMPLES[kind])).toBe(true)
      expect(looksLikeLesson(SAMPLES[kind])).toBe(false)
      expect(validateCollection(SAMPLES[kind]).ok).toBe(false)
    }
    expect(looksLikeTask(SAMPLES.listening)).toBe(false)
  })

  it('names the place of each problem and guesses nothing', () => {
    const { task, errors } = parseTask({ skill: 'reading', title: 'A', passage: 'x', questions: [{ statement: 'ok', correct: 'true' }, { statement: '', correct: 'yes' }] })
    expect(task).toBeUndefined()
    expect(errors).toEqual(['câu 2: "correct" chỉ nhận "TRUE", "FALSE" hoặc "NOT GIVEN".', 'câu 2: thiếu "statement" (phải là chữ, đặt trong dấu ngoặc kép).'])
    expect(parseTask({ skill: 'speaking', title: 'A' }).errors[0]).toContain('part1')
    expect(parseTask({ skill: 'writing', title: 'A', prompt: 'x', taskType: 'Task 3' }).errors[0]).toContain('taskType')
    expect(parseTask({ skill: 'speaking', title: 'A', part1: ['x'], part2: [] }).errors).toHaveLength(2)
  })

  it('replaces the task with the same skill and title, keeps the others, and drops damaged ones', () => {
    const w = (title: string, prompt: string) => parseTask({ skill: 'writing', title, taskType: 'Task 2', prompt }).task!
    addTask(w('A', '1'))
    addTask(w('B', '1'))
    expect(addTask(w('A', '2')).replaced).toBe(true)
    expect(getTasks().map((t) => t.skill === 'writing' && t.prompt)).toEqual(['2', '1'])

    localStorage.setItem('psh.english_tasks', JSON.stringify([w('C', '1'), { skill: 'reading' }, null]))
    window.dispatchEvent(new StorageEvent('storage', { key: 'psh.english_tasks' }))
    expect(getTasks().map((t) => t.title)).toEqual(['C'])
  })

  it('merges two devices without doubling an edited task', () => {
    const k = 'psh.english_tasks'
    const m = mergeExtras({ [k]: '[{"id":"a","v":1}]' }, { [k]: '[{"id":"a","v":2},{"id":"b"}]' })
    expect(JSON.parse(m[k])).toEqual([{ id: 'a', v: 1 }, { id: 'b' }])
  })
})

describe('AI prompt', () => {
  it('shows a valid example of the format, for every kind', () => {
    for (const kind of Object.keys(SAMPLES) as FileKind[]) {
      const p = aiPrompt(kind, 'du lịch')
      expect(p).toContain('du lịch')
      const example = JSON.parse(p.slice(p.indexOf('{'), p.lastIndexOf('}\n\nYêu cầu') + 1))
      expect((kind === 'listening' ? parseLesson(example) : parseTask(example)).errors).toEqual([])
    }
  })
  it('reads an answer wrapped in a code block', () => {
    expect(parseJsonText('Đây là bài:\n```json\n{"a":1}\n```\nChúc bạn học tốt')).toEqual({ a: 1 })
    expect(parseJsonText(' {"a":1} ')).toEqual({ a: 1 })
    expect(parseJsonText('Đây là bài:\n{"a":[1]}\nChúc bạn học tốt')).toEqual({ a: [1] })
    expect(parseJsonText('[{"a":1}]')).toEqual([{ a: 1 }])
    expect(() => parseJsonText('xin lỗi')).toThrow()
  })
})
