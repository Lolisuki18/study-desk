import type { Item } from '../types'
import { sameTone } from '.'

/** lowercase and strip Vietnamese diacritics, so "dang" matches "Đảng". */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')

/** Everything searchable in an item: question, options, answers, explanation and enrichment. */
export function searchText(item: Item): string {
  const parts: (string | undefined)[] = []
  switch (item.type) {
    case 'vocabulary': {
      const c = item.content
      parts.push(c.term, c.meaning, c.example, c.translation, ...(c.collocations ?? []), ...(c.synonyms ?? []))
      break
    }
    case 'multiple-choice':
      parts.push(item.content.question, ...item.content.options.map((o) => o.text), item.content.explanation)
      break
    case 'true-false':
      parts.push(item.content.statement, item.content.explanation)
      break
    case 'theory':
      parts.push(item.content.concept, item.content.definition, ...(item.content.points ?? []), item.content.explanation)
      break
    case 'programming':
      parts.push(item.content.concept, item.content.definition, item.content.code, item.content.explanation, item.content.application)
      break
  }
  parts.push(item.enrichment?.text)
  return parts.filter(Boolean).join('\n')
}

function parseQuery(query: string) {
  const q = sameTone(query.trim().toLowerCase())
  return { words: q.split(/\s+/).filter(Boolean), prep: fold(q) !== q ? (s: string) => sameTone(s.toLowerCase()) : fold }
}

/**
 * Sort key for matching texts (from `searchText`), lower first: a line that is exactly the query (the word itself, its
 * meaning), then the query as whole words in a row (the title before the meaning before the examples), then the rest ("o nhiem" is also inside "có trách nhiệm").
 */
export function closeness(query: string): (text: string) => number {
  const { words, prep } = parseQuery(query)
  const plain = (l: string) => ` ${l.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')} `
  const phrase = plain(words.join(' '))
  return (text) => {
    const lines = prep(text).split('\n').map(plain)
    if (lines.includes(phrase)) return 0
    const at = lines.findIndex((l) => l.includes(phrase))
    return at < 0 ? Number.MAX_SAFE_INTEGER : at + 1
  }
}

/**
 * Build a matcher for a query. Every word must appear. A query typed without diacritics matches
 * accent-insensitively; a query with diacritics must match them exactly.
 */
export function matcher(query: string): (text: string) => boolean {
  const { words, prep } = parseQuery(query)
  if (!words.length) return () => false
  return (text) => {
    const t = prep(text)
    return words.every((w) => t.includes(w))
  }
}
