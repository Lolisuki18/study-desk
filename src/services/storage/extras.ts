/**
 * Small things the learner made that live in localStorage (settings, exam dates, stars, drafts ...), carried in the
 * backup file as raw strings. The main sections (progress, decks, highlights ...) have their own fields.
 */
export type Extras = Record<string, string>

export const EXTRAS_EVENT = 'psh-extras-changed'

/** Keys copied into a backup. Per-device state (window layout, voice model, timers) is left out on purpose. */
const TEXT_KEYS = ['psh.scratchpad.text', 'psh.ielts.target_band', 'psh.shadow_text']
const JSON_KEYS = [
  'psh.settings',
  'psh.starred_items',
  'psh.mistake_reasons',
  'psh.ielts.spelling_mistakes',
  'psh.ielts.sprint_high',
  'psh.readiness.history',
  'psh.exam.custom',
  'psh.pomodoro.log',
  'psh.essay_drafts',
  'psh.english_tasks',
  'psh.listening_review',
  'psh.reading_review',
  'psh.reading_scores',
  'psh.reading_drafts',
  'psh.badges',
  'psh.speech_speed',
]

/** Tell the automatic backup that one of these entries changed. */
export const extrasChanged = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EXTRAS_EVENT))
}

const parse = (s: string | undefined): unknown => {
  try {
    return s === undefined ? undefined : JSON.parse(s)
  } catch {
    return undefined
  }
}
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function getExtras(): Extras {
  const out: Extras = {}
  try {
    for (const k of [...TEXT_KEYS, ...JSON_KEYS]) {
      const v = localStorage.getItem(k)
      if (v !== null) out[k] = v
    }
  } catch {
    /* storage blocked: nothing to add */
  }
  return out
}

/** Write the entries of a backup. Unknown keys and damaged values are ignored. The page must be reloaded afterwards. */
export function restoreExtras(extras: unknown): void {
  if (!isObj(extras)) return
  for (const k of [...TEXT_KEYS, ...JSON_KEYS]) {
    const v = extras[k]
    if (typeof v !== 'string' || (JSON_KEYS.includes(k) && parse(v) === undefined)) continue
    localStorage.setItem(k, v)
  }
}

/** Both sides are kept; where they clash the newer one wins if it is dated (`at`), otherwise this device does. */
function mergeObjects(local: Record<string, unknown>, remote: Record<string, unknown>): Record<string, unknown> {
  const out = { ...remote, ...local }
  for (const [k, r] of Object.entries(remote)) {
    const l = local[k]
    if (isObj(l) && isObj(r) && typeof l.at === 'string' && typeof r.at === 'string' && r.at > l.at) out[k] = r
  }
  return out
}

function mergeValue(key: string, l: string, r: string): string {
  if (key === 'psh.scratchpad.text') return !l.trim() || r.includes(l) ? r : l.includes(r) ? l : `${l}\n\n${r}`
  const a = parse(l)
  const b = parse(r)
  if (a === undefined) return b === undefined ? l : r
  if (typeof a === 'number' && typeof b === 'number') return String(Math.max(a, b))
  if (Array.isArray(a) && Array.isArray(b)) {
    const id = (x: unknown) => (isObj(x) && typeof x.term === 'string' ? x.term.toLowerCase() : isObj(x) && typeof x.id === 'string' ? x.id : JSON.stringify(x))
    const have = new Set(a.map(id))
    return JSON.stringify([...a, ...b.filter((x) => !have.has(id(x)))])
  }
  if (isObj(a) && isObj(b)) {
    const out = mergeObjects(a, b)
    // a badge is never lost: the higher tier of the two devices
    if (key === 'psh.badges') for (const [k, v] of Object.entries(b)) out[k] = Math.max(Number(v) || 0, Number(a[k]) || 0)
    // per-subject settings: a subject set up only on the other device must survive
    if (key === 'psh.settings') for (const f of ['examDates', 'examPresets']) if (isObj(a[f]) && isObj(b[f])) out[f] = { ...b[f], ...a[f] }
    return JSON.stringify(out)
  }
  return l
}

export function mergeExtras(local: Extras = {}, remote: Extras = {}): Extras {
  const out: Extras = { ...remote, ...local }
  for (const k of Object.keys(local)) if (typeof remote[k] === 'string' && remote[k] !== local[k]) out[k] = mergeValue(k, local[k], remote[k])
  return out
}
