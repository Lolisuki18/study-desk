// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
import { SAMPLE_LESSON, getLessons, lessonSize, parseLesson, saveLessons, validLessons } from './listeningLessons'

beforeEach(() => void saveLessons([]))

it('accepts the sample file offered for download', () => {
  const { lesson, errors } = parseLesson(SAMPLE_LESSON)
  expect(errors).toEqual([])
  expect(lesson).toMatchObject({ id: SAMPLE_LESSON.title, accent: 'UK' })
  expect([lesson!.form.length, lesson!.long.length, lesson!.dictation.length, lessonSize(lesson!)]).toEqual([2, 1, 1, 5])
  // what is stored is read back through the same check, and a lesson saved before "long" existed still opens
  expect(parseLesson(JSON.parse(JSON.stringify(lesson))).lesson).toEqual(lesson)
  expect(validLessons([{ title: 'Old', form: SAMPLE_LESSON.form }])[0].long).toEqual([])
})

it('says where each problem is', () => {
  const { lesson, errors } = parseLesson({ title: ' ', accent: 'AU', form: [{ label: 'Age', spokenText: 'I am ten.', answer: 10 }, 'x'], dictation: {} })
  expect(lesson).toBeUndefined()
  expect(errors).toHaveLength(5)
  expect(errors.join()).toMatch(/form, câu 1: thiếu "answer"/)
  expect(parseLesson({ title: 'Rỗng' }).errors[0]).toMatch(/chưa có câu nào/)
  expect(parseLesson([]).errors).toHaveLength(1)
})

it('a long recording needs questions whose quote is really heard and holds the answer', () => {
  const one = (q: object) => parseLesson({ title: 'A', long: [{ title: 'L', lines: [{ text: 'We met in May. It rained.' }], questions: [q] }] }).errors
  expect(one({ statement: 'We met in ___.', answers: ['May'], quote: 'We met in May.' })).toEqual([])
  expect(one({ statement: 'We met in ___.', answers: ['June'], quote: 'We met in May.' })).toHaveLength(1)
  expect(one({ statement: 'We met in ___.', answers: ['May'], quote: 'They met in May.' })).toHaveLength(1)
  expect(one({ statement: 'It rained.', correct: 'TRUE', quote: 'It rained.' })).toHaveLength(1)
  expect(one({ statement: 'When?', options: ['May', 'June'], correct: 'A' })).toHaveLength(1)
  expect(parseLesson({ title: 'A', long: [{ title: 'L' }] }).errors).toHaveLength(2)
})

it('leaves broken lessons out of a backup', () => {
  expect(validLessons([SAMPLE_LESSON, null, { title: 'x' }])).toHaveLength(1)
  expect(validLessons('no')).toEqual([])
})

it('keeps the old list when the browser cannot store the new one', () => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full')
  })
  expect(saveLessons(validLessons([SAMPLE_LESSON]))).toBe(false)
  setItem.mockRestore()
  expect(getLessons()).toEqual([])
})
