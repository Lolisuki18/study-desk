import { localStore } from '../storage/localStore'

/** Answers chosen but not handed in yet, one entry per passage. `at` lets a merge of two devices keep the newer one. */
type Draft = { answers: Record<string, string>; at: string }
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

const store = localStore<Record<string, Draft>>('psh.reading_drafts', (raw) =>
  isObj(raw) ? (Object.fromEntries(Object.entries(raw).filter(([, d]) => isObj(d) && isObj(d.answers) && Object.values(d.answers).every((a) => typeof a === 'string'))) as Record<string, Draft>) : {},
)

export const getReadingDraft = (passageId: string) => store.get()[passageId]?.answers ?? {}

/** No answers = forget the draft. Returns false when the browser refused to store it. */
export function saveReadingDraft(passageId: string, answers: Record<string, string>): boolean {
  const { [passageId]: old, ...rest } = store.get()
  if (Object.values(answers).some((a) => a.trim())) return store.set({ ...rest, [passageId]: { answers, at: new Date().toISOString() } })
  return old ? store.set(rest) : true
}
