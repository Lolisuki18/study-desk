import { reportStorageError } from '../storage/errors'
import { extrasChanged } from '../storage/extras'

/** Unfinished essays, one per prompt id. `at` lets a merge of two devices keep the newer text. */
type Drafts = Record<string, { text: string; at: string }>
const KEY = 'psh.essay_drafts'

function load(): Drafts {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Drafts) : {}
  } catch {
    return {}
  }
}

export const getEssayDraft = (promptId: string): string => {
  const text = load()[promptId]?.text
  return typeof text === 'string' ? text : ''
}

export function saveEssayDraft(promptId: string, text: string) {
  const all = load()
  if ((all[promptId]?.text ?? '') === text) return
  if (text) all[promptId] = { text, at: new Date().toISOString() }
  else delete all[promptId]
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
    extrasChanged()
  } catch (e) {
    reportStorageError(e)
  }
}
