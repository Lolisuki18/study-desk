import { expect, it } from 'vitest'
import { subjectsOf } from '.'

it('lists each subject once, in Vietnamese order', () => {
  const decks = ['Triết học', 'Tiếng Anh', 'Đạo đức', 'Lịch sử', 'Âm nhạc', 'Đạo đức'].map((subject) => ({ subject }))
  expect(subjectsOf(decks)).toEqual(['Âm nhạc', 'Đạo đức', 'Lịch sử', 'Tiếng Anh', 'Triết học'])
})
