import { mergeExtras } from './extras'
import { MY_WORDS_ID } from './customCollections'
import type { ActivityRecord, BackupFile, ExamRecord, NoteRecord, ProgressRecord } from '../../types'

/**
 * Merge two backups of the same learner (this device and a file written by another one), so syncing through a
 * file in OneDrive / Google Drive never loses work. Nothing is deleted; where both sides have the same thing,
 * the more recent one wins.
 */

const time = (iso?: string) => (iso ? Date.parse(iso) || 0 : 0)

/** The record that reflects more recent study; on a tie, the one with more answers behind it. */
function newerProgress(a: ProgressRecord, b: ProgressRecord): ProgressRecord {
  const ta = time(a.lastStudied)
  const tb = time(b.lastStudied)
  if (ta !== tb) return ta > tb ? a : b
  return a.correct + a.incorrect >= b.correct + b.incorrect ? a : b
}

function unionBy<T>(a: T[], b: T[], key: (x: T) => string): T[] {
  const seen = new Map<string, T>()
  for (const x of [...a, ...b]) if (!seen.has(key(x))) seen.set(key(x), x)
  return [...seen.values()]
}

export function mergeBackups(local: BackupFile, remote: BackupFile): BackupFile {
  const progress = new Map<string, ProgressRecord>()
  for (const p of [...local.progress, ...remote.progress]) {
    const have = progress.get(p.key)
    progress.set(p.key, have ? newerProgress(have, p) : p)
  }

  const activity = unionBy<ActivityRecord>(local.activity ?? [], remote.activity ?? [], (x) => `${x.ts}|${x.collectionId}|${x.itemId}|${x.kind}|${x.result}`).sort(
    (x, y) => time(x.ts) - time(y.ts),
  )
  const exams = unionBy<ExamRecord>(local.exams ?? [], remote.exams ?? [], (x) => `${x.ts}|${x.collectionId}|${x.title}`).sort((x, y) => time(x.ts) - time(y.ts))

  const notes = new Map<string, NoteRecord>()
  for (const n of [...(local.notes ?? []), ...(remote.notes ?? [])]) {
    const have = notes.get(n.key)
    if (!have || time(n.updatedAt) > time(have.updatedAt)) notes.set(n.key, n)
  }

  // highlights: per field, keep the local list when it has one; otherwise take the remote one
  const highlights = { ...(remote.highlights ?? {}), ...(local.highlights ?? {}) }
  // an uploaded deck is one file, but the word book grows on every device: its words are merged one by one
  const remoteWords = remote.customCollections?.find((c) => c.id === MY_WORDS_ID)?.items ?? []
  const customCollections = unionBy(local.customCollections ?? [], remote.customCollections ?? [], (c) => c.id).map((c) =>
    c.id === MY_WORDS_ID ? { ...c, items: unionBy(c.items, remoteWords, (i) => i.id) } : c,
  )
  const listeningLessons = unionBy(local.listeningLessons ?? [], remote.listeningLessons ?? [], (l) => l.id)
  const answerFlags = { ...(remote.answerFlags ?? {}) }
  for (const [k, v] of Object.entries(local.answerFlags ?? {})) if (!answerFlags[k] || time(v.at) >= time(answerFlags[k].at)) answerFlags[k] = v

  return {
    app: 'personal-study-hub',
    version: 1,
    exportedAt: new Date().toISOString(),
    progress: [...progress.values()],
    activity,
    exams,
    notes: [...notes.values()],
    highlights,
    customCollections,
    listeningLessons,
    survivalHighScore: Math.max(local.survivalHighScore ?? 0, remote.survivalHighScore ?? 0) || undefined,
    answerFlags,
    extras: mergeExtras(local.extras, remote.extras),
  }
}
