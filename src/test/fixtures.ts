import type { Collection } from '../types'

/**
 * Made-up multiple-choice decks for tests. The bundled decks change whenever the learner adds or removes a file under
 * src/data/collections, so behaviour tests must not depend on them. Smoke / integration tests load these through
 * `seedFixtureDecks()` (uploaded decks live in localStorage); pure-logic tests can use them directly.
 */
export const FIXTURE_SUBJECT = 'Môn thử'
export const FIXTURE_CH1 = 'mon-thu-chuong-1'
export const FIXTURE_CH2 = 'mon-thu-chuong-2'
export const FIXTURE_COPY = 'mon-thu-ban-sao'

const KEYS = ['A', 'B', 'C', 'D']

function mcDeck(id: string, title: string, count: number, tag: string, answerShift = 0): Collection {
  return {
    id,
    title,
    subject: FIXTURE_SUBJECT,
    description: 'Bộ câu hỏi giả dùng cho kiểm thử',
    contentType: 'multiple-choice',
    items: Array.from({ length: count }, (_, i) => {
      const n = String(i + 1).padStart(3, '0')
      return {
        id: `q-${n}`,
        type: 'multiple-choice' as const,
        content: {
          question: `Câu hỏi thử ${tag} số ${n}: chọn phương án đúng`,
          options: KEYS.map((key) => ({ key, text: `Phương án ${key} của ${tag} số ${n}` })),
          answer: KEYS[(i + answerShift) % 4],
        },
      }
    }),
  }
}

/** Two chapters of 50 questions each, plus a small deck repeating two questions of chapter 1 (twins). */
export function fixtureDecks(): Collection[] {
  const ch1 = mcDeck(FIXTURE_CH1, `${FIXTURE_SUBJECT} – Chương 1`, 50, 'c1')
  const ch2 = mcDeck(FIXTURE_CH2, `${FIXTURE_SUBJECT} – Chương 2`, 50, 'c2', 1)
  const copy: Collection = {
    id: FIXTURE_COPY,
    title: `${FIXTURE_SUBJECT} – Bản sao`,
    subject: FIXTURE_SUBJECT,
    description: 'Lặp lại vài câu của chương 1 (câu sinh đôi)',
    contentType: 'multiple-choice',
    items: ch1.items.slice(0, 3).map((it) => ({ ...it, id: `copy-${it.id}` })),
  }
  return [ch1, ch2, copy]
}
