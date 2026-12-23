import { useSyncExternalStore } from 'react'
import { onOtherTab } from '../storage/otherTab'

/** A listening lesson the learner uploaded as JSON. Only text is stored: the voice reads it when it is played. */
export interface ListeningLesson {
  id: string
  title: string
  accent: 'UK' | 'US'
  /** listen, then fill in one answer */
  form: { label: string; spokenText: string; answer: string; question?: string; context?: string; tip?: string }[]
  /** listen, then type the whole sentence */
  dictation: { text: string; title?: string; translation?: string; keyFocus?: string }[]
}

export const SAMPLE_LESSON = {
  title: 'Bài nghe mẫu: Đặt phòng khách sạn',
  accent: 'UK',
  form: [
    {
      label: 'Guest name',
      question: 'Can I take your surname, please?',
      spokenText: 'Yes, it is Parker. That is spelled P. A. R. K. E. R.',
      answer: 'Parker',
      tip: 'question, context và tip là tuỳ chọn. question được đọc bằng giọng thứ hai.',
    },
    { label: 'Number of nights', question: 'How long would you like to stay?', spokenText: 'We would like to stay for three nights.', answer: 'three' },
  ],
  dictation: [{ text: 'The hotel is located within walking distance of the station.', title: 'Vị trí khách sạn', translation: 'Khách sạn nằm trong khoảng cách đi bộ tới nhà ga.' }],
}

const KEY = 'psh.listening_lessons'

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Check an uploaded file. Every problem is reported with its place, and nothing is guessed or filled in. */
export function parseLesson(raw: unknown): { lesson?: ListeningLesson; errors: string[] } {
  if (!isObj(raw)) return { errors: ['File phải là một object JSON { "title": ..., "form": [...], "dictation": [...] }.'] }
  const errors: string[] = []

  const list = (name: 'form' | 'dictation', required: string[], optional: string[]) => {
    const rows = raw[name] ?? []
    if (!Array.isArray(rows)) {
      errors.push(`"${name}" phải là một danh sách.`)
      return []
    }
    return rows.map((row: unknown, i) => {
      const out: Record<string, string> = {}
      if (!isObj(row)) {
        errors.push(`${name}, câu ${i + 1}: phải là một object.`)
        return out
      }
      for (const field of [...required, ...optional]) {
        const v = row[field]
        if (typeof v === 'string' && v.trim()) out[field] = v.trim()
        else if (required.includes(field)) errors.push(`${name}, câu ${i + 1}: thiếu "${field}" (phải là chữ, đặt trong dấu ngoặc kép).`)
        else if (v !== undefined && typeof v !== 'string') errors.push(`${name}, câu ${i + 1}: "${field}" phải là chữ.`)
      }
      return out
    })
  }

  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title) errors.push('Thiếu "title" (tên bài nghe).')
  if (raw.accent !== undefined && raw.accent !== 'UK' && raw.accent !== 'US') errors.push('"accent" chỉ nhận "UK" hoặc "US".')
  const form = list('form', ['label', 'spokenText', 'answer'], ['question', 'context', 'tip']) as ListeningLesson['form']
  const dictation = list('dictation', ['text'], ['title', 'translation', 'keyFocus']) as ListeningLesson['dictation']
  if (!errors.length && !form.length && !dictation.length) errors.push('Bài nghe chưa có câu nào: cần ít nhất một câu trong "form" hoặc "dictation".')
  if (errors.length) return { errors }

  // without an id the title identifies the lesson: uploading the same title again updates it
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : title
  return { lesson: { id, title, accent: raw.accent === 'US' ? 'US' : 'UK', form, dictation }, errors }
}

let cache: ListeningLesson[] | undefined
const listeners = new Set<() => void>()
onOtherTab(KEY, () => {
  cache = undefined
  listeners.forEach((l) => l())
})

/** Used for stored data and backups: broken entries are left out instead of breaking the screen. */
export const validLessons = (raw: unknown): ListeningLesson[] => (Array.isArray(raw) ? raw.flatMap((r) => parseLesson(r).lesson ?? []) : [])

export function getLessons(): ListeningLesson[] {
  if (!cache) {
    try {
      cache = validLessons(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
    } catch {
      cache = []
    }
  }
  return cache
}

/** Returns false, and changes nothing, when the browser refuses to store the list. */
export function saveLessons(list: ListeningLesson[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    return false
  }
  cache = list
  listeners.forEach((l) => l())
  window.dispatchEvent(new CustomEvent('listening-lessons-changed'))
  return true
}

/** Add a lesson, or replace the one with the same id. */
export function addLesson(lesson: ListeningLesson): { ok: boolean; replaced: boolean } {
  const rest = getLessons().filter((l) => l.id !== lesson.id)
  const replaced = rest.length < getLessons().length
  return { ok: saveLessons([lesson, ...rest]), replaced }
}

export const deleteLesson = (id: string) => saveLessons(getLessons().filter((l) => l.id !== id))

export const lessonSize = (l: ListeningLesson) => l.form.length + l.dictation.length

/** Tells an uploaded listening lesson from a study deck (which has "items"). */
export const looksLikeLesson = (raw: unknown) => isObj(raw) && !('items' in raw) && ('form' in raw || 'dictation' in raw)

export const useLessons = () =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }, getLessons)
