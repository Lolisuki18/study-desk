import type { Collection, ProgressRecord } from '../types'
import { isMastered, reviewReasons } from './review/srs'

const DAY = 86_400_000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

export interface ExamPlanRow {
  subject: string
  total: number
  /** items not yet mastered (the work left before the exam) */
  notMastered: number
  /** items whose SRS interval has passed */
  needReview: number
  /** whole days from today to the exam; negative once it has passed */
  daysLeft: number
  /** items to study per day to cover `notMastered` before the exam */
  perDay: number
  /** distinct items of this subject answered today */
  doneToday: number
  /** items still to do today to meet the quota */
  left: number
}

/**
 * Study quota per subject that has an exam date: not-mastered items spread evenly over the days left
 * (the exam day itself counts as a day to revise, so `daysLeft` = 0 means "everything today").
 */
export function buildExamPlan(opts: {
  collections: Collection[]
  examDates: Record<string, string>
  progress: (collectionId: string, itemId: string) => ProgressRecord | undefined
  /** `collectionId::itemId` of every item answered today */
  doneToday: Set<string>
  now?: Date
}): ExamPlanRow[] {
  const today = startOfDay(opts.now ?? new Date())
  const rows: ExamPlanRow[] = []
  for (const subject of new Set(opts.collections.map((c) => c.subject))) {
    const date = opts.examDates[subject]
    if (!date) continue
    const cols = opts.collections.filter((c) => c.subject === subject)
    let total = 0
    let notMastered = 0
    let needReview = 0
    let doneToday = 0
    for (const c of cols)
      for (const it of c.items) {
        total++
        const p = opts.progress(c.id, it.id)
        if (!isMastered(p)) notMastered++
        if (reviewReasons(p, opts.now).length) needReview++
        if (opts.doneToday.has(`${c.id}::${it.id}`)) doneToday++
      }
    const [y, m, d] = date.split('-').map(Number)
    const daysLeft = Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / DAY)
    const perDay = daysLeft > 0 ? Math.ceil(notMastered / daysLeft) : notMastered
    rows.push({ subject, total, notMastered, needReview, daysLeft, perDay, doneToday, left: Math.max(0, perDay - doneToday) })
  }
  return rows.sort((a, b) => a.daysLeft - b.daysLeft)
}

/**
 * A daily goal that would cover every upcoming exam: the quotas of the subjects whose exam is still ahead,
 * added up and rounded up to a multiple of 5. `null` when no subject has an exam date ahead.
 */
export function suggestDailyGoal(rows: ExamPlanRow[]): number | null {
  const upcoming = rows.filter((r) => r.daysLeft > 0 && r.notMastered > 0)
  if (!upcoming.length) return null
  const sum = upcoming.reduce((s, r) => s + r.perDay, 0)
  return Math.max(5, Math.ceil(sum / 5) * 5)
}
