/** The custom-exam settings of one subject (chapters, question pool, size, time), remembered between visits. */
export type PoolType = 'all' | 'unseen' | 'weak' | 'starred'

export interface CustomExam {
  /** chosen chapter labels; empty = every chapter */
  chapters: string[]
  pool: PoolType
  count: number
  minutes: number
}

export const DEFAULT_CUSTOM: CustomExam = { chapters: [], pool: 'all', count: 25, minutes: 30 }

const KEY = 'psh.exam.custom'
const POOLS: PoolType[] = ['all', 'unseen', 'weak', 'starred']

const clampInt = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fallback
  return Math.min(max, Math.max(min, n))
}

/** Accepts whatever is stored (it may be old or hand-edited) and returns a usable config. */
export function sanitizeCustom(raw: unknown): CustomExam {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    chapters: Array.isArray(r.chapters) ? r.chapters.filter((c): c is string => typeof c === 'string') : [],
    pool: POOLS.includes(r.pool as PoolType) ? (r.pool as PoolType) : 'all',
    count: clampInt(r.count, 1, 200, DEFAULT_CUSTOM.count),
    minutes: clampInt(r.minutes, 0, 300, DEFAULT_CUSTOM.minutes),
  }
}

function loadAll(): Record<string, unknown> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown
    return all && typeof all === 'object' ? (all as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export const loadCustom = (subject: string): CustomExam => sanitizeCustom(loadAll()[subject])

export function saveCustom(subject: string, c: CustomExam) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadAll(), [subject]: c }))
  } catch {
    // the settings are a convenience; they just will not be remembered
  }
}
