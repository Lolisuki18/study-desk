import { expect, it } from 'vitest'
import { fitExam } from './exam'

const ready = [{ count: 40, minutes: 50 }]

it('cuts a ready-made exam and its time down to a small subject', () => {
  expect(fitExam({ count: 40, minutes: 50 }, 6, ready)).toEqual({ count: 6, minutes: 8 })
  expect(fitExam({ count: 40, minutes: 50 }, 40, ready)).toEqual({ count: 40, minutes: 50 })
  expect(fitExam({ count: 40, minutes: 50 }, 0, ready)).toEqual({ count: 0, minutes: 50 })
})

it('leaves a time the learner typed alone, no limit included', () => {
  expect(fitExam({ count: 40, minutes: 45 }, 6, ready)).toEqual({ count: 6, minutes: 45 })
  expect(fitExam({ count: 40, minutes: 0 }, 6, ready)).toEqual({ count: 6, minutes: 0 })
})
