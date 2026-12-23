/**
 * Shape check for a backup file, run BEFORE anything on the device is replaced.
 * Returns a message for the first problem, or null when the file can be imported.
 */
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function badList(name: string, v: unknown, needKey: boolean): string | null {
  if (v === undefined) return null
  if (!Array.isArray(v)) return `"${name}" phải là một danh sách`
  const i = v.findIndex((r) => !isObj(r) || (needKey && (typeof r.key !== 'string' || !r.key)))
  return i >= 0 ? `"${name}" có bản ghi hỏng ở vị trí ${i + 1}` : null
}

export function backupProblem(b: unknown): string | null {
  if (!isObj(b) || b.app !== 'personal-study-hub') return 'File sao lưu không hợp lệ'
  if (!Array.isArray(b.progress)) return 'File sao lưu không hợp lệ'
  return (
    badList('progress', b.progress, true) ??
    badList('activity', b.activity, false) ??
    badList('exams', b.exams, false) ??
    badList('notes', b.notes, true) ??
    badList('listeningLessons', b.listeningLessons, false) ??
    (b.customCollections !== undefined && !Array.isArray(b.customCollections) ? '"customCollections" phải là một danh sách' : null) ??
    (b.extras !== undefined && !isObj(b.extras) ? '"extras" phải là một object' : null)
  )
}
