import type { Entry, Item } from '../types'
import { signatureOf } from './twins'

/**
 * Confusable pairs: two questions worded almost the same but with different correct answers
 * ("X is Y" next to "X is Z"). They are the ones a learner mixes up, so they are best revised side by side.
 * This only compares wording; it never decides which answer is right.
 */
export interface ConfusablePair {
  a: Entry
  b: Entry
  /** share of the (meaningful) words the two questions have in common, 0..1 */
  similarity: number
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Words too common to tell two questions apart. */
const STOP = new Set(['la', 'cua', 'va', 'cac', 'nhung', 'mot', 'trong', 'cho', 'co', 'duoc', 'khong', 'nao', 'sau', 'day', 'theo', 'voi', 'nhu', 'the', 'nay', 'do', 'khi', 'de', 'tu', 'den', 've', 'cau', 'dung', 'sai'])

const textOf = (item: Item): string | null =>
  item.type === 'multiple-choice' ? item.content.question : item.type === 'true-false' ? item.content.statement : null

const tokensOf = (text: string): Set<string> => new Set(fold(text).split(' ').filter((w) => w.length >= 3 && !STOP.has(w)))

/** Questions this short or with this few meaningful words are too thin to compare. */
const MIN_TOKENS = 4
/** A word found in more questions than this does not help to find a partner (and keeps the search fast). */
const MAX_DOC_FREQ = 80
const MIN_SIMILARITY = 0.3
const MIN_SHARED = 3

export function findConfusablePairs(entries: Entry[], limit = 400): ConfusablePair[] {
  // one representative per distinct question (twins in other decks share its signature)
  const reps = new Map<string, { e: Entry; tokens: Set<string> }>()
  for (const e of entries) {
    const text = textOf(e.item)
    const sig = signatureOf(e.item)
    if (!text || !sig || reps.has(sig)) continue
    const tokens = tokensOf(text)
    if (tokens.size >= MIN_TOKENS) reps.set(sig, { e, tokens })
  }
  const list = [...reps.entries()]
  const index = new Map<string, number[]>()
  list.forEach(([, r], i) => {
    for (const t of r.tokens) {
      const bucket = index.get(t)
      if (bucket) bucket.push(i)
      else index.set(t, [i])
    }
  })

  const pairs: ConfusablePair[] = []
  for (let i = 0; i < list.length; i++) {
    const shared = new Map<number, number>()
    for (const t of list[i][1].tokens) {
      const bucket = index.get(t)
      if (!bucket || bucket.length > MAX_DOC_FREQ) continue
      for (const j of bucket) if (j > i) shared.set(j, (shared.get(j) ?? 0) + 1)
    }
    for (const [j, n] of shared) {
      if (n < MIN_SHARED) continue
      const ra = list[i][1]
      const rb = list[j][1]
      // identical questions were merged above; keep pairs that read alike but have a different correct answer
      const union = ra.tokens.size + rb.tokens.size - n
      const similarity = n / union
      if (similarity < MIN_SIMILARITY || sameAnswer(ra.e.item, rb.e.item)) continue
      pairs.push({ a: ra.e, b: rb.e, similarity: Math.round(similarity * 100) / 100 })
    }
  }
  return pairs.sort((x, y) => y.similarity - x.similarity).slice(0, limit)
}

const answerKey = (item: Item): string =>
  item.type === 'multiple-choice'
    ? [...item.content.answer].map((k) => fold(item.content.options.find((o) => o.key === k)?.text ?? '')).sort().join('|')
    : item.type === 'true-false'
      ? String(item.content.answer)
      : ''

const sameAnswer = (x: Item, y: Item) => answerKey(x) === answerKey(y)

/** Order two decks' worth of cards so each pair sits side by side: a1, b1, a2, b2 ... without repeats. */
export function interleavePairs(pairs: ConfusablePair[]): Entry[] {
  const seen = new Set<string>()
  const out: Entry[] = []
  for (const { a, b } of pairs) {
    for (const e of [a, b]) {
      const k = `${e.collection.id}::${e.item.id}`
      if (seen.has(k)) continue
      seen.add(k)
      out.push(e)
    }
  }
  return out
}
