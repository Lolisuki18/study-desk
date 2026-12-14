/**
 * One readiness score per subject per day, kept in localStorage so the dashboard can say "+0.8 since last week".
 * Pure helpers take and return plain data; `loadHistory` / `saveHistory` do the storage.
 */
export interface ScorePoint {
  /** YYYY-MM-DD */
  day: string
  score10: number
}
export type History = Record<string, ScorePoint[]>

const KEY = 'psh.readiness.history'
/** Keep about a quarter of daily points per subject. */
const MAX_POINTS = 90
/** Trend compares with a point at least this many days old (the nearest one to a week, else the oldest if >= MIN_AGE). */
export const TREND_DAYS = 7
export const MIN_AGE_DAYS = 3

const DAY = 86_400_000
const dayNum = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY)
}

export function loadHistory(): History {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown
    return raw && typeof raw === 'object' ? (raw as History) : {}
  } catch {
    return {}
  }
}

export function saveHistory(h: History) {
  try {
    localStorage.setItem(KEY, JSON.stringify(h))
  } catch {
    // history is a convenience; losing it just hides the trend
  }
}

/** Add (or replace) today's point for each subject. Returns the same object when nothing changed. */
export function recordScores(history: History, scores: Record<string, number>, today: string): History {
  let changed = false
  const next: History = { ...history }
  for (const [subject, score10] of Object.entries(scores)) {
    const list = history[subject] ?? []
    const last = list[list.length - 1]
    if (last?.day === today && last.score10 === score10) continue
    const kept = last?.day === today ? list.slice(0, -1) : list
    next[subject] = [...kept, { day: today, score10 }].slice(-MAX_POINTS)
    changed = true
  }
  return changed ? next : history
}

/**
 * Change in score since about a week ago. `null` while there is no point old enough to compare with
 * (a new learner should see no arrow rather than a made-up one).
 */
export function trendSince(points: ScorePoint[] | undefined, current: number, today: string): number | null {
  if (!points?.length) return null
  const now = dayNum(today)
  const older = points.filter((p) => now - dayNum(p.day) >= MIN_AGE_DAYS)
  if (!older.length) return null
  const target = now - TREND_DAYS
  // the latest point on or before the target day; if the history is shorter than a week, the oldest one
  const before = older.filter((p) => dayNum(p.day) <= target)
  const ref = before.length ? before[before.length - 1] : older[0]
  return Math.round((current - ref.score10) * 10) / 10
}
