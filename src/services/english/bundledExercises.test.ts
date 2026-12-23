import { describe, expect, it } from 'vitest'
import { isSection1AnswerCorrect, SECTION1_DRILLS } from './listeningLab'
import { LISTENING_SECTIONS } from './listeningSections'
import { isReadingCorrect } from './readingLab'
import { MORE_SPEED_ARTICLES } from './speedReading'
import { MORE_PASSAGES } from './readingPassages'
import { BUNDLED_PASSAGES } from './readingReview'
import { SPEAKING_PART1_TOPICS, SPEAKING_PART2_CUE_CARDS } from './speakingLab'
import { ESSAY_BANK } from './essayBank'
import { PARAPHRASE_DRILLS, promptText, WRITING_PROMPTS } from './writingLab'
import { MORE_CUE_CARDS, MORE_PART1_TOPICS, SPEAKING_PART3_TOPICS } from './speakingMore'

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

  it('finds every quote and gap of the long recordings in one turn, and can review it', () => {
    for (const s of LISTENING_SECTIONS)
      for (const q of s.questions) {
        const where = `${s.id} ${q.id}`
        expect(s.lines.some((l) => l.text.includes(q.referenceQuote)), where).toBe(true)
        // the quote is dictated on its own in a review: whole sentences only
        expect(q.referenceQuote, where).toMatch(/^[A-Z].*[.?!]$/)
        if (q.answers) {
          expect(q.statement, where).toContain('___')
          expect(q.answers, where).toContain(q.correct)
          expect(q.referenceQuote, where).toContain(q.correct)
        } else expect(q.options!['ABC'.indexOf(q.correct)], where).toBeTruthy()
      }
  })

  it('has a Part 3 for every cue card, unique ids, and key phrases that are in the answers', () => {
    expect(SPEAKING_PART3_TOPICS.map((t) => t.id.slice(4)).sort()).toEqual(SPEAKING_PART2_CUE_CARDS.map((c) => c.id.slice(4)).sort())
    const ids = [...SPEAKING_PART1_TOPICS, ...SPEAKING_PART2_CUE_CARDS, ...SPEAKING_PART3_TOPICS].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const c of MORE_CUE_CARDS) for (const w of c.lexicalHighlights) expect(c.modelAnswer.toLowerCase(), c.id).toContain(w.toLowerCase())
    for (const q of [...MORE_PART1_TOPICS, ...SPEAKING_PART3_TOPICS].flatMap((t) => t.questions))
      for (const w of q.keyVocab) expect(q.modelAnswer.toLowerCase(), q.question).toContain(w.toLowerCase())
  })

  it('has a complete chart for every Task 1, unique writing ids, and key phrases that are in the samples', () => {
    for (const p of [...WRITING_PROMPTS, ...ESSAY_BANK]) {
      expect(!!p.chart, p.id).toBe(p.taskType === 'Task 1')
      if (!p.chart) continue
      expect(p.chart.series.length, p.id).toBeLessThanOrEqual(4)
      for (const s of p.chart.series) {
        expect(s.values.length, p.id).toBe(p.chart.categories.length)
        expect(promptText(p), p.id).toContain(`${s.name}: ${p.chart.categories[0]} = ${s.values[0]}`)
      }
    }
    const ids = [...WRITING_PROMPTS, ...PARAPHRASE_DRILLS].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of WRITING_PROMPTS.slice(2)) for (const w of p.modelHighlights) expect(p.band8Sample.toLowerCase(), p.id).toContain(w.toLowerCase())
    for (const d of PARAPHRASE_DRILLS) for (const w of d.keyElements) expect(d.modelAnswer.toLowerCase(), d.id).toContain(w.toLowerCase())
  })

  it('quotes the speed reading passages word for word, and has an answer for every question', () => {
    for (const a of MORE_SPEED_ARTICLES)
      for (const q of a.comprehensionQuiz) {
        expect(q.options[q.correctIndex], q.question).toBeTruthy()
        expect(a.passage, q.question).toContain(q.explanation.match(/"(.+)"/)![1])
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
