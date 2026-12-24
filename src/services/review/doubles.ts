import type { ActivityRecord, ProgressRecord } from '../../types'
import { INTERVAL_DAYS, MAX_LEVEL } from './srs'

/**
 * Until 24/12/2026 the last question of every practice quiz was recorded twice in a row. This finds those second records
 * and works out the progress without them. Nobody answers the same question twice this fast: it takes a new quiz.
 */
const SAME_MOMENT_MS = 500

const near = (from: string, to?: string) => {
  const gap = to ? new Date(to).getTime() - new Date(from).getTime() : -1
  return gap >= 0 && gap < SAME_MOMENT_MS
}
const keyOf = (r: { collectionId: string; itemId: string }) => `${r.collectionId}::${r.itemId}`

/** The second record of each doubled answer. */
export function findDoubles(activity: ActivityRecord[]): ActivityRecord[] {
  const last = new Map<string, ActivityRecord>()
  const doubles: ActivityRecord[] = []
  for (const a of activity) {
    if (a.kind !== 'quiz') continue
    const before = last.get(keyOf(a))
    if (before && before.result === a.result && near(before.ts, a.ts)) {
      doubles.push(a)
      last.delete(keyOf(a)) // only ever two
    } else last.set(keyOf(a), a)
  }
  return doubles
}

/** Progress records to write once `doubles` are taken out. `twinsOf`: copies of the question that were updated along with it. */
export function planDoubleRepair(progress: Map<string, ProgressRecord>, doubles: ActivityRecord[], twinsOf: (key: string) => string[] = () => []): ProgressRecord[] {
  const out = new Map<string, ProgressRecord>()
  const undo = (key: string, d: ActivityRecord, twin: boolean) => {
    const p = out.get(key) ?? progress.get(key)
    if (!p) return // progress was reset or the deck deleted
    const count = d.result === 'correct' ? 'correct' : 'incorrect'
    // the box and date can only be worked out when nothing was answered since
    const latest = near(d.ts, p.lastStudied)
    if (p[count] < 2 || (twin && !latest)) return
    const next = { ...p, [count]: p[count] - 1 }
    // a card in the last box may have been there already: leave it
    if (latest && count === 'correct' && p.level > 1 && p.level < MAX_LEVEL) {
      next.level = p.level - 1
      // an FSRS date does not come from the box
      if (p.stability === undefined) next.nextReview = new Date(new Date(p.lastStudied!).getTime() + INTERVAL_DAYS[next.level] * 86_400_000).toISOString()
    }
    out.set(key, next)
  }
  for (const d of doubles) {
    undo(keyOf(d), d, false)
    twinsOf(keyOf(d)).forEach((k) => undo(k, d, true))
  }
  return [...out.values()]
}
