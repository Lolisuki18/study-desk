// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BackupFile } from '../../types'

const file = (exportedAt: string, over: Partial<BackupFile> = {}): BackupFile => ({
  app: 'personal-study-hub', version: 1, exportedAt, progress: [], activity: [], ...over,
})

function fakeHandle(initial: BackupFile | null) {
  let content = initial ? JSON.stringify(initial) : ''
  const writes: string[] = []
  return {
    name: 'b.json',
    writes,
    get content() { return content },
    queryPermission: async () => 'granted' as PermissionState,
    requestPermission: async () => 'granted' as PermissionState,
    createWritable: async () => ({ write: async (d: string) => { content = d; writes.push(d) }, close: async () => {} }),
    getFile: async () => ({ text: async () => content }),
  }
}

async function load(handle: ReturnType<typeof fakeHandle>) {
  vi.resetModules()
  // a real file handle can be stored in IndexedDB; this fake (functions) cannot, so the key-value store is replaced
  vi.doMock('./db', () => ({ kvGet: async () => undefined, kvSet: async () => {}, kvDel: async () => {} }))
  ;(window as unknown as Record<string, unknown>).showSaveFilePicker = async () => handle
  return import('./autoBackup')
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())

describe('automatic backup file', () => {
  it('writes when the file is not newer than this device', async () => {
    const h = fakeHandle(null)
    const ab = await load(h)
    await ab.enableAutoBackup(file('2026-01-01T00:00:00Z'))
    expect(h.writes).toHaveLength(1)
  })

  it('refuses to overwrite a file another device saved later, and offers a merge', async () => {
    const h = fakeHandle(null)
    const ab = await load(h)
    await ab.enableAutoBackup(file('2026-01-01T00:00:00Z'))
    // another device saves later than this device's last backup (lastAt uses the real clock, hence the far future)
    const remote = file('2099-01-01T00:00:00Z', { progress: [{ key: 'c::x', collectionId: 'c', itemId: 'x', status: 'known', review: false, correct: 1, incorrect: 0, level: 1, lastStudied: '2099-01-01T00:00:00Z' }] })
    await h.createWritable().then(async (w) => { await w.write(JSON.stringify(remote)); await w.close() })
    const before = h.writes.length
    await ab.grantAutoBackup(file('2026-01-02T00:00:00Z'))
    expect(h.writes.length).toBe(before) // nothing written by this device
    expect(h.content).toBe(JSON.stringify(remote)) // the other device's data is intact
    expect(ab.mergeWithRemote(file('2026-01-02T00:00:00Z'))?.progress.map((p) => p.key)).toContain('c::x')
  })

  it('overwriteRemote writes anyway once the learner chooses this device', async () => {
    const h = fakeHandle(null)
    const ab = await load(h)
    await ab.enableAutoBackup(file('2026-01-01T00:00:00Z'))
    await h.createWritable().then(async (w) => { await w.write(JSON.stringify(file('2099-01-01T00:00:00Z'))); await w.close() })
    await ab.overwriteRemote(file('2026-01-05T00:00:00Z'))
    expect(JSON.parse(h.content).exportedAt).toBe('2026-01-05T00:00:00Z')
  })
})

describe('connecting a file that already exists', () => {
  const connect = async (h: ReturnType<typeof fakeHandle>) => {
    const ab = await load(h)
    ;(window as unknown as Record<string, unknown>).showOpenFilePicker = async () => [h]
    return ab
  }

  it('never overwrites an older backup in it: a merge is offered, also after later changes', async () => {
    const old = file('2020-01-01T00:00:00Z')
    const h = fakeHandle(old)
    const ab = await connect(h)
    await ab.connectAutoBackup(file('2026-01-01T00:00:00Z'))
    await ab.grantAutoBackup(file('2026-01-02T00:00:00Z'))
    expect(h.writes).toHaveLength(0)
    expect(h.content).toBe(JSON.stringify(old))
    expect(ab.mergeWithRemote(file('2026-01-02T00:00:00Z'))).toBeTruthy()
  })

  it('refuses a file that is not a backup and leaves it alone', async () => {
    const h = fakeHandle({ hello: 1 } as never)
    const ab = await connect(h)
    await expect(ab.connectAutoBackup(file('2026-01-01T00:00:00Z'))).rejects.toThrow('không phải file sao lưu')
    expect(h.writes).toHaveLength(0)
  })
})
