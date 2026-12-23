import { describe, expect, it } from 'vitest'
import { isSection1AnswerCorrect, SECTION1_DRILLS } from './listeningLab'
import { isReadingCorrect } from './readingLab'
import { MORE_PASSAGES } from './readingPassages'
import { BUNDLED_PASSAGES } from './readingReview'

describe('bundled exercises', () => {
  it('has unique passage ids, and unique statements inside a passage (the review key)', () => {
    expect(new Set(BUNDLED_PASSAGES.map((p) => p.id)).size).toBe(BUNDLED_PASSAGES.length)
    for (const p of BUNDLED_PASSAGES) expect(new Set(p.questions.map((q) => q.statement)).size).toBe(p.questions.length)
  })

  it('finds every quote and every missing word in the passage', () => {
    for (const p of MORE_PASSAGES)
      for (const q of p.questions) {
        const where = `${p.id} ${q.id}`
        expect(p.passage, where).toContain(q.referenceQuote)
        expect(isReadingCorrect(q, q.correct), where).toBe(true)
        // only NOT GIVEN has nothing to quote
        expect(q.referenceQuote === '', where).toBe(q.correct === 'NOT GIVEN')
        if (q.answers) {
          expect(q.statement, where).toContain('___')
          for (const a of q.answers) expect(q.referenceQuote, where).toContain(a)
        } else if (q.options) expect(q.options['ABCD'.indexOf(q.correct)], where).toBeTruthy()
        else expect(['TRUE', 'FALSE', 'NOT GIVEN'], where).toContain(q.correct)
      }
  })

  it('has unique listening ids and spells the names out correctly', () => {
    expect(new Set(SECTION1_DRILLS.map((i) => i.id)).size).toBe(SECTION1_DRILLS.length)
    for (const i of SECTION1_DRILLS.filter((x) => x.category === 'name' || x.category === 'postcode')) {
      const spelled = i.spokenText.replace(/double ([A-Z])\./gi, '$1. $1.').match(/\b[A-Z0-9]\. ?/g)!.join('').replace(/[. ]/g, '')
      expect(spelled.toLowerCase(), i.id).toBe(i.answer.replace(/ /g, '').toLowerCase())
    }
  })

  it('accepts a date in either order, but not another date or a swapped code', () => {
    for (const typed of ['14th July', '14 july', 'July 14', 'July 14th', 'the 14th of July']) expect(isSection1AnswerCorrect(typed, '14th July'), typed).toBe(true)
    expect(isSection1AnswerCorrect('13th July', '14th July')).toBe(false)
    expect(isSection1AnswerCorrect('48209 TR', 'TR 48209')).toBe(false)
  })
})
