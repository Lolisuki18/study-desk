// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
import { SAMPLE_LESSON, getLessons, parseLesson, saveLessons, validLessons } from './listeningLessons'

beforeEach(() => void saveLessons([]))

it('accepts the sample file offered for download', () => {
  const { lesson, errors } = parseLesson(SAMPLE_LESSON)
  expect(errors).toEqual([])
  expect(lesson).toMatchObject({ id: SAMPLE_LESSON.title, accent: 'UK' })
  expect([lesson!.form.length, lesson!.dictation.length]).toEqual([2, 1])
})

it('says where each problem is', () => {
  const { lesson, errors } = parseLesson({ title: ' ', accent: 'AU', form: [{ label: 'Age', spokenText: 'I am ten.', answer: 10 }, 'x'], dictation: {} })
  expect(lesson).toBeUndefined()
  expect(errors).toHaveLength(5)
  expect(errors.join()).toMatch(/form, câu 1: thiếu "answer"/)
  expect(parseLesson({ title: 'Rỗng' }).errors[0]).toMatch(/chưa có câu nào/)
  expect(parseLesson([]).errors).toHaveLength(1)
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
