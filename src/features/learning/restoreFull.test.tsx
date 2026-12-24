// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import type { BackupFile, Collection } from '../../types'
import * as db from '../../services/storage/db'
import { getCustomCollections, saveCustomCollections, STORAGE_KEY } from '../../services/storage/customCollections'
import { ProgressProvider, useProgress } from './ProgressContext'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const deck = (id: string): Collection => ({
  id, title: id, subject: 'Thử', description: 'thử', contentType: 'theory', source: { document: 'thử' },
  items: [{ id: 'a', type: 'theory', content: { concept: 'x', definition: 'y' } }],
} as Collection)
let restore: ReturnType<typeof useProgress>['importBackup']
const Grab = () => {
  restore = useProgress().importBackup
  return <p>sẵn sàng</p>
}
const row = (key: string) => ({ key, collectionId: 'c', itemId: key }) as never
const backup = (extra: object) => ({ app: 'personal-study-hub', version: 1, exportedAt: '2026-01-01T00:00:00Z', progress: [], activity: [], ...extra }) as unknown as BackupFile
/** the browser refuses to store these entries, as when it is full */
const refuse = (...keys: string[]) => {
  const real = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
    if (keys.includes(k) && !v.includes('may-nay')) throw new DOMException('full', 'QuotaExceededError')
    real.call(this, k, v)
  })
}

it('changes nothing and says so when the decks of a backup do not fit', async () => {
  saveCustomCollections([deck('may-nay')])
  await db.putProgress([row('c::cu')])
  render(<ProgressProvider><Grab /></ProgressProvider>)
  await waitFor(() => expect(screen.getByText('sẵn sàng')).toBeTruthy())

  refuse(STORAGE_KEY)
  await expect(restore(backup({ customCollections: [deck('trong-file')] }))).rejects.toThrow('không đủ chỗ')
  expect(getCustomCollections().map((c) => c.id)).toEqual(['may-nay'])
  expect(localStorage.getItem(STORAGE_KEY)).toContain('may-nay')
  expect((await db.loadAll()).progress).toHaveLength(1)

  vi.restoreAllMocks()
  refuse('psh.settings')
  await expect(restore(backup({ customCollections: [deck('trong-file')], extras: { 'psh.settings': '{}' } }))).rejects.toThrow('thiếu')
  expect(getCustomCollections().map((c) => c.id)).toEqual(['trong-file'])
  expect((await db.loadAll()).progress).toHaveLength(0)
})
