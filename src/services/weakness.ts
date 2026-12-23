import type { ActivityRecord, Collection } from '../types'

export interface Bucket {
  label: string
  total: number
  correct: number
  /** correct / total, 0..1 (0 when there are no answers) */
  rate: number
}

/** Fewer answers than this and a percentage says nothing. */
export const MIN_ANSWERS = 10

const KIND_LABEL: Record<string, string> = {
  'multiple-choice': 'Trắc nghiệm',
  'true-false': 'Đúng / Sai',
  theory: 'Lý thuyết',
  programming: 'Lập trình',
  vocabulary: 'Từ vựng',
}

const bucket = (label: string, total: number, correct: number): Bucket => ({ label, total, correct, rate: total ? correct / total : 0 })

/** Accuracy per kind of item (multiple choice, true/false, theory ...), worst first. Kinds with too few answers are left out. */
export function accuracyByItemType(activity: ActivityRecord[], collections: Collection[], min = MIN_ANSWERS): Bucket[] {
  const type = new Map<string, string>()
  for (const c of collections) for (const it of c.items) type.set(`${c.id}::${it.id}`, it.type)
  const acc = new Map<string, { total: number; correct: number }>()
  for (const a of activity) {
    const t = type.get(`${a.collectionId}::${a.itemId}`)
    if (!t) continue
    const e = acc.get(t) ?? { total: 0, correct: 0 }
    e.total++
    if (a.result === 'correct') e.correct++
    acc.set(t, e)
  }
  return [...acc]
    .filter(([, v]) => v.total >= min)
    .map(([t, v]) => bucket(KIND_LABEL[t] ?? t, v.total, v.correct))
    .sort((a, b) => a.rate - b.rate)
}

/** The parts of the day, so a handful of answers per hour do not each become a tiny bar. */
export const DAY_PARTS = [
  { label: 'Sáng sớm (5–8h)', from: 5, to: 8 },
  { label: 'Buổi sáng (9–11h)', from: 9, to: 11 },
  { label: 'Buổi trưa (12–13h)', from: 12, to: 13 },
  { label: 'Buổi chiều (14–17h)', from: 14, to: 17 },
  { label: 'Buổi tối (18–21h)', from: 18, to: 21 },
  { label: 'Khuya (22–4h)', from: 22, to: 4 },
]

const inPart = (h: number, p: (typeof DAY_PARTS)[number]) => (p.from <= p.to ? h >= p.from && h <= p.to : h >= p.from || h <= p.to)

/** Accuracy by time of day (local time). Parts with too few answers are left out. */
export function accuracyByDayPart(activity: ActivityRecord[], min = MIN_ANSWERS): Bucket[] {
  return DAY_PARTS.map((p) => {
    let total = 0
    let correct = 0
    for (const a of activity) {
      const h = new Date(a.ts).getHours()
      // speaking and writing are practice without a right or wrong answer
      if (!inPart(h, p) || a.kind === 'speaking' || a.kind === 'writing') continue
      total++
      if (a.result === 'correct') correct++
    }
    return bucket(p.label, total, correct)
  }).filter((b) => b.total >= min)
}
