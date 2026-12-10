import { describe, expect, it } from 'vitest'
import { backupNotice } from './backupStatus'

const now = new Date('2026-01-20T12:00:00Z')
const base = { hasProgress: true, enabled: false, needsPermission: false, now }

describe('backup notice', () => {
  it('says nothing before there is any progress', () => {
    expect(backupNotice({ ...base, hasProgress: false })).toBeNull()
  })
  it('asks for permission when automatic backup is paused', () => {
    expect(backupNotice({ ...base, enabled: true, needsPermission: true, fileName: 'b.json' })).toEqual({ kind: 'permission', fileName: 'b.json' })
  })
  it('is quiet while automatic backup works', () => {
    expect(backupNotice({ ...base, enabled: true })).toBeNull()
  })
  it('nudges when never backed up', () => {
    expect(backupNotice(base)).toEqual({ kind: 'stale', age: null })
  })
  it('is quiet for 6 days and nudges from the 7th', () => {
    expect(backupNotice({ ...base, lastAt: '2026-01-14T12:00:01Z' })).toBeNull()
    expect(backupNotice({ ...base, lastAt: '2026-01-13T12:00:00Z' })).toEqual({ kind: 'stale', age: 7 })
  })
})
