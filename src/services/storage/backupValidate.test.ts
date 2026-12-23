import { describe, expect, it } from 'vitest'
import { backupProblem } from './backupValidate'

const ok = { app: 'personal-study-hub', version: 1, exportedAt: '2026-01-01T00:00:00Z', progress: [{ key: 'c::a' }], activity: [], exams: [] }

describe('backupProblem', () => {
  it('accepts a normal backup and an older one without optional sections', () => {
    expect(backupProblem(ok)).toBeNull()
    expect(backupProblem({ app: 'personal-study-hub', progress: [] })).toBeNull()
  })

  it('rejects files that are not ours', () => {
    expect(backupProblem(null)).not.toBeNull()
    expect(backupProblem({ app: 'other', progress: [] })).not.toBeNull()
    expect(backupProblem({ app: 'personal-study-hub' })).not.toBeNull()
  })

  it('rejects damaged sections before anything is replaced', () => {
    expect(backupProblem({ ...ok, progress: [{ itemId: 'x' }] })).toMatch(/progress/)
    expect(backupProblem({ ...ok, activity: {} })).toMatch(/activity/)
    expect(backupProblem({ ...ok, exams: [null] })).toMatch(/exams/)
    expect(backupProblem({ ...ok, notes: [{ text: 'no key' }] })).toMatch(/notes/)
    expect(backupProblem({ ...ok, customCollections: 'x' })).toMatch(/customCollections/)
  })
})
