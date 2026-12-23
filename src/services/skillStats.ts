import type { ActivityRecord, SkillKind } from '../types'
import { dayKey } from '../utils'
import { addDays } from './stats'

export interface SkillWeek {
  answers: number
  correct: number
  days: number
}
export interface SkillStat {
  kind: SkillKind
  /** today and the 6 days before */
  week: SkillWeek
  /** the 7 days before those */
  before: SkillWeek
}

/** Work in the four English rooms: the last 7 days next to the 7 days before. Empty when nothing was ever done there. */
export function skillStats(activity: ActivityRecord[], now = new Date()): SkillStat[] {
  const from = dayKey(addDays(now, -6))
  const fromBefore = dayKey(addDays(now, -13))
  const sum = (list: ActivityRecord[]): SkillWeek => ({
    answers: list.length,
    correct: list.filter((a) => a.result === 'correct').length,
    days: new Set(list.map((a) => dayKey(a.ts))).size,
  })
  const kinds: SkillKind[] = ['listening', 'reading', 'speaking', 'writing']
  if (!activity.some((a) => (kinds as string[]).includes(a.kind))) return []
  return kinds.map((kind) => {
    const own = activity.filter((a) => a.kind === kind)
    return {
      kind,
      week: sum(own.filter((a) => dayKey(a.ts) >= from)),
      before: sum(own.filter((a) => dayKey(a.ts) >= fromBefore && dayKey(a.ts) < from)),
    }
  })
}
