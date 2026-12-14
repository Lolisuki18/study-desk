import { describe, expect, it } from 'vitest'
import { backupNotice, remoteIsNewer } from './backupStatus'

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

describe('remote backup newer than this device', () => {
  it('holds the write when another device saved later than our last backup', () => {
    expect(remoteIsNewer('2026-01-20T12:30:00Z', '2026-01-20T12:00:00Z')).toBe(true)
  })
  it('does not hold for our own write (same time, or within clock slack)', () => {
    expect(remoteIsNewer('2026-01-20T12:00:00Z', '2026-01-20T12:00:05Z')).toBe(false)
    expect(remoteIsNewer('2026-01-20T12:00:30Z', '2026-01-20T12:00:00Z')).toBe(false)
  })
  it('treats an existing file as foreign when this device never backed up', () => {
    expect(remoteIsNewer('2026-01-20T12:00:00Z', undefined)).toBe(true)
  })
  it('ignores a file with a bad date', () => {
    expect(remoteIsNewer('not a date', '2026-01-20T12:00:00Z')).toBe(false)
  })
})
