import type { Collection, Item, VocabularyContent } from '../../types'
import { refreshDataCollections } from '../../data'
import { MY_WORDS_ID, addCustomCollection, deleteCustomCollection, getCustomCollections } from '../storage/customCollections'

/** The learner's own words: an ordinary uploaded deck, so flashcards, quizzes, the schedule and the backup already work with it. */
export type MyWord = Item & { type: 'vocabulary'; content: VocabularyContent }

const deck = (): Collection | undefined => getCustomCollections().find((c) => c.id === MY_WORDS_ID)
const wordsOf = (c?: Collection): MyWord[] => (c?.items ?? []).filter((i): i is MyWord => i.type === 'vocabulary')
export const getMyWords = () => wordsOf(deck())

/** The id is the word itself: saving it again updates the card and keeps its progress. */
export const wordId = (term: string) => term.trim().toLowerCase().replace(/\s+/g, ' ').replace(/:+/g, ':')

export function saveWord(content: VocabularyContent): { ok: boolean; replaced: boolean } {
  const id = wordId(content.term)
  const old = deck()
  const items: Item[] = old?.items ?? []
  const word = { id, type: 'vocabulary', content } as Item
  const replaced = items.some((i) => i.id === id)
  const { ok } = addCustomCollection({
    ...(old ?? { id: MY_WORDS_ID, title: 'Tiếng Anh: Sổ từ của tôi', subject: 'Tiếng Anh', description: 'Những từ bạn tự lưu trong lúc học.', contentType: 'vocabulary' }),
    items: replaced ? items.map((i) => (i.id === id ? word : i)) : [word, ...items],
  } as Collection)
  refreshDataCollections()
  return { ok, replaced }
}

export function deleteWord(id: string): boolean {
  const old = deck()
  if (!old) return true
  const items = old.items.filter((i) => i.id !== id)
  let ok = true
  // a deck may not be empty
  if (items.length) ok = addCustomCollection({ ...old, items }).ok
  else deleteCustomCollection(MY_WORDS_ID)
  refreshDataCollections()
  return ok
}

/** A selection worth saving: one English word or a short phrase. Returns it without the punctuation around it. */
export function selectedWord(raw: string): string | undefined {
  const s = raw.replace(/\s+/g, ' ').replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '')
  return s.length > 1 && s.length <= 60 && s.split(' ').length <= 6 && /^[A-Za-z][A-Za-z'’ -]*$/.test(s) ? s : undefined
}
