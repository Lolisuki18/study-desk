import type { ProgressRecord } from '../../types'
import { MAX_LEVEL, applyResult, emptyProgress, isDue } from '../review/srs'

/**
 * The schedule of listening and reading questions, which are not cards: only wrong ones enter, on the same days as cards.
 * Returns the new record, null when the question is learned (leaves the list), or undefined when nothing changes.
 */
export function reschedule(old: ProgressRecord | undefined, key: string, correct: boolean, now: Date): ProgressRecord | null | undefined {
  if (correct && (!old || !isDue(old, now))) return undefined
  // right again after the longest wait: learned
  if (correct && old!.level >= MAX_LEVEL) return null
  return applyResult(old ?? emptyProgress('english', key), correct, { now })
}
