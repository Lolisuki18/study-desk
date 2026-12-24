import { Check, X } from 'lucide-react'
import type { Entry, Grade, Item, Status } from '../../types'
import { isVietnameseText } from '../../utils/speech'

export type Filter = 'all' | Status | 'review'
export const FILTERS: { v: Filter; label: string }[] = [
  { v: 'all', label: 'Tất cả thẻ' },
  { v: 'new', label: 'Thẻ mới' },
  { v: 'unknown', label: 'Chưa nhớ' },
  { v: 'known', label: 'Đã thuộc' },
  { v: 'review', label: 'Cần ôn lại' },
]

export const GRADES: { g: Grade; label: string; hint: string; k: string; cls: string; icon?: typeof Check }[] = [
  { g: 'again', label: 'Quên', hint: 'Chưa nhớ: về hộp 1, ôn lại ngay', k: '1', cls: 'bg-[#ffdad6] text-[#93000b] hover:brightness-95 dark:bg-[#93000b] dark:text-[#ffdad6] dark:hover:brightness-110', icon: X },
  { g: 'hard', label: 'Khó', hint: 'Nhớ nhưng chật vật: giữ nguyên hộp, ôn lại sớm hơn', k: '2', cls: 'bg-[#ffdbca] text-[#331200] hover:brightness-95 dark:bg-[#763300] dark:text-[#ffdbca] dark:hover:brightness-110' },
  { g: 'good', label: 'Được', hint: 'Nhớ đúng: lên 1 hộp', k: '3', cls: 'bg-primary text-white hover:opacity-90 dark:text-indigo-950', icon: Check },
  { g: 'easy', label: 'Dễ', hint: 'Nhớ ngay lập tức: lên 2 hộp', k: '4', cls: 'bg-[#95f8a7] text-[#00210a] hover:brightness-95 dark:bg-[#005323] dark:text-[#95f8a7] dark:hover:brightness-110' },
]

/** How many cards the learner has graded with the number keys; once it is high the hint bar shrinks to a line. */
const HOTKEY_USE_KEY = 'psh.flashcards.hotkey_use'
export const HOTKEY_LEARNED = 30
export function getHotkeyUse(): number {
  try {
    return Number(localStorage.getItem(HOTKEY_USE_KEY)) || 0
  } catch {
    return 0
  }
}
export function bumpHotkeyUse() {
  try {
    localStorage.setItem(HOTKEY_USE_KEY, String(getHotkeyUse() + 1))
  } catch {
    /* ignore */
  }
}

/** learn-until-known: a card answered wrong comes back this many cards later */
export const REQUEUE_GAP = 3
export type Slot = { e: Entry; repeat: boolean }

/** Where the learner stopped: the deck order (item keys), the filter and the current card. */
export interface Resume {
  filter: Filter
  shuffled: boolean
  keys: string[]
  cur: string
}
export const resumeStorageKey = (k: string) => `psh.flashcards.resume.${k}`
export const entryKey = (e: Entry) => `${e.collection.id}::${e.item.id}`

export function loadResume(resumeKey: string | undefined, entries: Entry[]): Resume | null {
  if (!resumeKey) return null
  try {
    const r = JSON.parse(localStorage.getItem(resumeStorageKey(resumeKey)) ?? 'null') as Resume | null
    if (!r || !Array.isArray(r.keys) || !r.keys.length) return null
    const known = new Set(entries.map(entryKey))
    return r.keys.every((k) => known.has(k)) && r.keys.includes(r.cur) ? r : null
  } catch {
    return null
  }
}

/** One side of a card, to be read aloud: each piece in its own language, or the example would be read by the Vietnamese voice. */
export function getSpeech(item: Item, back: boolean): { text: string; lang?: 'en' | 'vi' }[] {
  if (item.type !== 'vocabulary') return [{ text: getTextToSpeak(item, back) }]
  const { term, meaning, example } = item.content
  if (!back) return [{ text: term, lang: 'en' }]
  // short meanings such as "cao" carry no accent marks; a long one without any is an English definition
  const vi = isVietnameseText(meaning) || meaning.trim().split(/\s+/).length <= 3
  return [{ text: meaning, lang: vi ? 'vi' : 'en' }, ...(example ? [{ text: example, lang: 'en' as const }] : [])]
}

function getTextToSpeak(item: Item, back: boolean): string {
  if (back) {
    if (item.type === 'multiple-choice') {
      const ans = [...item.content.answer].map((k) => item.content.options.find((o) => o.key === k)?.text).filter(Boolean).join(', ')
      return `Đáp án: ${ans}. ${item.content.explanation ?? ''}`
    }
    if (item.type === 'true-false') {
      return `Đáp án: ${item.content.answer ? 'Đúng' : 'Sai'}. ${item.content.explanation ?? ''}`
    }
    if (item.type === 'theory' || item.type === 'programming') {
      return `${item.content.definition}. ${item.content.explanation ?? ''}`
    }
  } else {
    if (item.type === 'multiple-choice') return item.content.question
    if (item.type === 'true-false') return item.content.statement
    if (item.type === 'theory' || item.type === 'programming') return item.content.concept
  }
  return ''
}

export function getHintText(item: Item): string {
  if (item.type === 'multiple-choice') {
    const keys = [...item.content.answer].join(', ')
    const expSnippet = item.content.explanation ? ` · ${item.content.explanation.split('.')[0]}` : ''
    return `Đáp án thuộc nhóm [ ${keys} ]${expSnippet}`
  }
  if (item.type === 'vocabulary') {
    return `Bắt đầu bằng "${item.content.meaning.slice(0, 4)}..." (${item.content.partOfSpeech || 'Từ vựng'})`
  }
  if (item.type === 'true-false') {
    return 'Gợi ý: Đọc kỹ mốc thời gian hoặc từ ngữ khẳng định/phủ định trong mệnh đề.'
  }
  if (item.type === 'theory') {
    return `Khái niệm liên quan đến: "${item.content.definition.slice(0, 30)}..."`
  }
  return 'Hãy nhớ lại các ý chính đã học trong giáo trình.'
}
