import { describe, expect, it } from 'vitest'
import type { ActivityRecord, BackupFile, ProgressRecord } from '../../types'
import { mergeBackups } from './backupMerge'

const prog = (id: string, lastStudied: string | undefined, correct = 1, incorrect = 0): ProgressRecord => ({
  key: `c::${id}`,
  collectionId: 'c',
  itemId: id,
  status: 'known',
  review: false,
  correct,
  incorrect,
  level: 1,
  lastStudied,
})
const act = (ts: string, itemId = 'a'): ActivityRecord => ({ ts, collectionId: 'c', itemId, kind: 'quiz', result: 'correct' })
const file = (over: Partial<BackupFile> = {}): BackupFile => ({ app: 'personal-study-hub', version: 1, exportedAt: '2026-01-01T00:00:00Z', progress: [], activity: [], ...over })

describe('merging two backups', () => {
  it('keeps items only one side has, and the more recently studied record when both have it', () => {
    const local = file({ progress: [prog('a', '2026-01-05T10:00:00Z', 3), prog('only-local', '2026-01-02T00:00:00Z')] })
    const remote = file({ progress: [prog('a', '2026-01-06T10:00:00Z', 5), prog('only-remote', '2026-01-03T00:00:00Z')] })
    const m = mergeBackups(local, remote)
    expect(m.progress.map((p) => p.itemId).sort()).toEqual(['a', 'only-local', 'only-remote'])
    expect(m.progress.find((p) => p.itemId === 'a')?.correct).toBe(5)
  })

  it('on equal study time takes the record with more answers; a studied record beats a blank one', () => {
    const m = mergeBackups(file({ progress: [prog('a', '2026-01-05T10:00:00Z', 1, 0), prog('b', undefined, 0, 0)] }), file({ progress: [prog('a', '2026-01-05T10:00:00Z', 4, 2), prog('b', '2026-01-01T00:00:00Z', 1)] }))
    expect(m.progress.find((p) => p.itemId === 'a')?.correct).toBe(4)
    expect(m.progress.find((p) => p.itemId === 'b')?.lastStudied).toBe('2026-01-01T00:00:00Z')
  })

  it('unions the activity log without duplicating shared entries, in time order', () => {
    const shared = act('2026-01-02T08:00:00Z')
    const m = mergeBackups(file({ activity: [act('2026-01-03T08:00:00Z', 'x'), shared] }), file({ activity: [shared, act('2026-01-01T08:00:00Z', 'y')] }))
    expect(m.activity.map((a) => a.ts)).toEqual(['2026-01-01T08:00:00Z', '2026-01-02T08:00:00Z', '2026-01-03T08:00:00Z'])
  })

  it('keeps the latest note, the higher Survival score and decks from both sides', () => {
    const deck = (id: string) => ({ id, title: id, subject: 's', contentType: 'mixed' as const, description: '', items: [] })
    const m = mergeBackups(
      file({ notes: [{ key: 'c::a', collectionId: 'c', itemId: 'a', text: 'cũ', updatedAt: '2026-01-01T00:00:00Z' }], survivalHighScore: 10, customCollections: [deck('d1')] }),
      file({ notes: [{ key: 'c::a', collectionId: 'c', itemId: 'a', text: 'mới', updatedAt: '2026-01-02T00:00:00Z' }], survivalHighScore: 30, customCollections: [deck('d1'), deck('d2')] }),
    )
    expect(m.notes?.[0].text).toBe('mới')
    expect(m.survivalHighScore).toBe(30)
    expect(m.customCollections?.map((c) => c.id).sort()).toEqual(['d1', 'd2'])
  })

  it('is safe with older backups that lack the optional sections', () => {
    const m = mergeBackups(file(), file())
    expect(m.progress).toEqual([])
    expect(m.survivalHighScore).toBeUndefined()
  })
})

it('keeps the listening lessons of both devices', () => {
  const lesson = (id: string) => ({ id, title: id, accent: 'UK' as const, form: [], long: [], dictation: [{ text: 'Hi.' }] })
  const file = (...ids: string[]) => ({ app: 'personal-study-hub' as const, version: 1 as const, exportedAt: '', progress: [], activity: [], listeningLessons: ids.map(lesson) })
  expect(mergeBackups(file('a', 'b'), file('b', 'c')).listeningLessons!.map((l) => l.id)).toEqual(['a', 'b', 'c'])
})
