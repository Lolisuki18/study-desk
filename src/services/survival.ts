import type { Entry, Item } from '../types'
import { sameKeys } from '../utils/answers'

/** Survival mode rules, kept out of the page so they can be tested. */
export const QUESTION_TIME_LIMIT = 15 // seconds per question
export const MAX_LIVES = 3

const HIGH_SCORE_KEY = 'psh.survival.highscore'

export function getSavedHighScore(): number {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY) ?? '0') || 0
  } catch {
    return 0
  }
}

/** Keep the best score only. */
export function saveHighScore(score: number): void {
  try {
    if (score > getSavedHighScore()) {
      localStorage.setItem(HIGH_SCORE_KEY, String(score))
      window.dispatchEvent(new CustomEvent('survival-highscore-changed'))
    }
  } catch {
    /* ignore */
  }
}

/** A right answer is exactly the right set of options: for a select-all question one correct letter is not enough. */
export const isSurvivalCorrect = (picked: string, answer: string) => picked !== '' && sameKeys(picked, answer)

/**
 * Points for a right answer. Base: 2 per second left (at least 10). Combo: 5 more for every right answer already in a
 * row, up to 50, so a long streak is worth more than a lucky single answer.
 */
export function pointsFor(timeLeft: number, comboBefore: number): { base: number; bonus: number; total: number } {
  const base = Math.max(10, timeLeft * 2)
  const bonus = Math.min(Math.max(comboBefore, 0), 10) * 5
  return { base, bonus, total: base + bonus }
}

/**
 * Vocabulary has no options of its own, so a word becomes a 4-option question (meaning of the word, with meanings of
 * other words of the same deck as wrong options). The item keeps its id, so the answer still counts for that word.
 * A deck needs at least 4 different meanings, otherwise its words are skipped.
 */
export function vocabularyAsChoice(entries: Entry[], rnd: () => number = Math.random): Entry[] {
  const out: Entry[] = []
  const byDeck = new Map<string, Entry[]>()
  for (const e of entries) if (e.item.type === 'vocabulary') byDeck.set(e.collection.id, [...(byDeck.get(e.collection.id) ?? []), e])
  for (const deck of byDeck.values()) {
    const meanings = [...new Set(deck.map((e) => (e.item.type === 'vocabulary' ? e.item.content.meaning.trim() : '')).filter(Boolean))]
    if (meanings.length < 4) continue
    for (const e of deck) {
      if (e.item.type !== 'vocabulary') continue
      const right = e.item.content.meaning.trim()
      if (!right) continue
      const wrong = meanings.filter((m) => m !== right).sort(() => rnd() - 0.5).slice(0, 3)
      const texts = [right, ...wrong].sort(() => rnd() - 0.5)
      const keys = ['A', 'B', 'C', 'D']
      const item: Item = {
        id: e.item.id,
        type: 'multiple-choice',
        content: {
          question: 'Nghĩa của "' + e.item.content.term + '" là gì?',
          options: texts.map((text, i) => ({ key: keys[i], text })),
          answer: keys[texts.indexOf(right)],
        },
      }
      out.push({ collection: e.collection, item })
    }
  }
  return out
}

const questionKey = (e: Entry) => (e.item.type === 'multiple-choice' ? e.item.content.question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() : '')

/**
 * Multiple-choice questions to draw from, one per distinct question text. Several decks repeat the same bank, and
 * standalone decks are copies of other decks by design, so those only add questions nobody else has.
 */
export function buildSurvivalPool(entries: Entry[]): Entry[] {
  const mcs = [...entries.filter((e) => e.item.type === 'multiple-choice'), ...vocabularyAsChoice(entries)]
  const seen = new Set<string>()
  const out: Entry[] = []
  for (const standalonePass of [false, true]) {
    for (const e of mcs) {
      if (!!e.collection.standalone !== standalonePass) continue
      const k = questionKey(e)
      if (!k || seen.has(k)) continue
      seen.add(k)
      out.push(e)
    }
  }
  return out
}
