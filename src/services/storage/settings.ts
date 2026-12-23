import type { Settings } from '../../types'
import { extrasChanged } from './extras'

const KEY = 'psh.settings'
const MIGRATION_KEY = 'psh.theme.force_light_default_v3'
export const defaultSettings: Settings = {
  shuffleFlashcards: false,
  quizCount: 20,
  quizPracticeDefault: true,
  examDates: {},
  dailyGoal: 30,
  newFrom: '',
  examPresets: {},
  theme: 'light',
  learnUntilKnown: true,
  scheduler: 'leitner',
  pomodoroWork: 25,
  pomodoroBreak: 5,
}

/** Keep only the saved values that have the same type as the default, so a damaged entry cannot break a screen. */
function sanitize(saved: unknown): Partial<Settings> {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  const out: Record<string, unknown> = {}
  const defaults = defaultSettings as unknown as Record<string, unknown>
  for (const [k, v] of Object.entries(saved)) {
    // `accent` is optional, so it has no default value to compare with
    if (k === 'accent') {
      if (typeof v === 'string') out[k] = v
      continue
    }
    if (!(k in defaults)) continue
    const d = defaults[k]
    const sameKind = typeof v === typeof d && Array.isArray(v) === Array.isArray(d) && (v !== null || d === null)
    if (sameKind) out[k] = v
  }
  return out as Partial<Settings>
}

export function loadSettings(): Settings {
  try {
    const saved = sanitize(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
    // Migration: force light mode once. The flag is set only after the migration succeeded.
    if (typeof window !== 'undefined' && !localStorage.getItem(MIGRATION_KEY)) {
      if (localStorage.getItem(KEY)) {
        saved.theme = 'light'
        localStorage.setItem(KEY, JSON.stringify({ ...saved }))
      }
      localStorage.setItem(MIGRATION_KEY, 'true')
    }
    return { ...defaultSettings, ...saved }
  } catch {
    return defaultSettings
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
    extrasChanged()
  } catch {
    /* ignore */
  }
}
