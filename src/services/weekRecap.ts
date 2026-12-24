import type { ActivityRecord, ProgressRecord, SkillKind } from '../types'
import { dayKey } from '../utils'
import { isMastered } from './review/srs'
import { skillStats } from './skillStats'
import { addDays } from './stats'

export interface WeekRecap {
  /** days studied in the last 7 days, and in the 7 days before */
  days: number
  daysBefore: number
  /** cards answered for the first time in the last 7 days; `mastered` = those known well by now */
  fresh: number
  mastered: number
  /** the English skill practised least; undefined when the English rooms were never used */
  weakSkill?: SkillKind
  next: 'start' | 'review' | 'days' | 'skill' | 'keep'
}

/** More cards waiting than this and reviewing comes before anything new. */
export const BACKLOG = 30

/** The last 7 days in a few numbers, and one thing to do next. `progress` = the records of the decks still in the app. */
export function weekRecap(activity: ActivityRecord[], progress: ProgressRecord[], needReview: number, now = new Date()): WeekRecap {
  const from = dayKey(addDays(now, -6))
  const fromBefore = dayKey(addDays(now, -13))
  const days = new Set<string>()
  const daysBefore = new Set<string>()
  const first = new Map<string, string>()
  for (const a of activity) {
    const day = dayKey(a.ts)
    if (day >= from) days.add(day)
    else if (day >= fromBefore) daysBefore.add(day)
    const key = `${a.collectionId}::${a.itemId}`
    if (day < (first.get(key) ?? '~')) first.set(key, day)
  }
  const fresh = progress.filter((p) => (first.get(p.key) ?? '') >= from)
  const [weak] = skillStats(activity, now).sort((a, b) => a.week.days - b.week.days || a.week.answers - b.week.answers)
  return {
    days: days.size,
    daysBefore: daysBefore.size,
    fresh: fresh.length,
    mastered: fresh.filter(isMastered).length,
    weakSkill: weak?.kind,
    next: !days.size ? 'start' : needReview > BACKLOG ? 'review' : days.size < 4 ? 'days' : weak && weak.week.days < 2 ? 'skill' : 'keep',
  }
}
