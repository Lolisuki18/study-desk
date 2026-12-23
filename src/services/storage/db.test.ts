import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import type { ProgressRecord } from '../../types'
import { deleteCollectionData, loadAll, putProgress, replaceAll } from './db'

const prog = (collectionId: string, itemId: string): ProgressRecord => ({
  key: `${collectionId}::${itemId}`,
  collectionId,
  itemId,
  status: 'known',
  review: false,
  correct: 1,
  incorrect: 0,
  level: 1,
})

describe('storage transactions', () => {
  it('a failed replaceAll leaves the old data untouched', async () => {
    await putProgress([prog('dbtest-a', '1')])
    const bad = [{ itemId: 'no-key' }] as unknown as ProgressRecord[]
    await expect(replaceAll(bad, [])).rejects.toBeTruthy()
    const { progress } = await loadAll()
    expect(progress.some((p) => p.key === 'dbtest-a::1')).toBe(true)
  })

  it('deleteCollectionData removes only that collection', async () => {
    await putProgress([prog('dbtest-b', '1'), prog('dbtest-c', '1')])
    await deleteCollectionData('dbtest-b')
    const keys = (await loadAll()).progress.map((p) => p.key)
    expect(keys).not.toContain('dbtest-b::1')
    expect(keys).toContain('dbtest-c::1')
  })
})
