import type { Collection } from '../types'

export interface ValidationResult {
  ok: boolean
  errors: string[]
  warnings: string[]
}

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
type Raw = Record<string, unknown>
const isStrArr = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string')
/** collection ids: lowercase words joined by hyphens, e.g. "triet-hoc-chuong-1" */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ITEM_TYPES = ['vocabulary', 'multiple-choice', 'true-false', 'theory', 'programming']

/** Content profile validators: one per item type. Return list of problems. */
const profiles: Record<string, (c: Raw) => string[]> = {
  vocabulary: (c) => [
    ...(isStr(c.term) ? [] : ['thiếu từ cần học ("term")']),
    ...(isStr(c.meaning) ? [] : ['thiếu nghĩa ("meaning")']),
    ...(c.collocations === undefined || isStrArr(c.collocations) ? [] : ['"collocations" phải là danh sách các cụm từ']),
    ...(c.synonyms === undefined || isStrArr(c.synonyms) ? [] : ['"synonyms" phải là danh sách các từ']),
  ],
  'multiple-choice': (c) => {
    const p: string[] = []
    if (!isStr(c.question)) p.push('thiếu câu hỏi ("question")')
    if (!Array.isArray(c.options) || c.options.length < 2) p.push('cần ít nhất 2 phương án ("options")')
    else {
      const opts = c.options as (Raw | null)[]
      const keys = opts.map((o) => o?.key)
      if (opts.some((o) => !isStr(o?.key) || !isStr(o?.text))) p.push('mỗi phương án phải có chữ cái ("key") và nội dung ("text")')
      if (new Set(keys).size !== keys.length) p.push('có hai phương án trùng chữ cái ("key")')
      const ans = typeof c.answer === 'string' ? [...c.answer] : []
      if (!ans.length || ans.some((k) => !keys.includes(k)) || new Set(ans).size !== ans.length)
        p.push(typeof c.answer === 'string' && c.answer ? `đáp án "${c.answer}" không khớp chữ cái của phương án nào ("answer" là "B", hoặc "AB" nếu có nhiều đáp án đúng)` : 'chưa có đáp án đúng ("answer")')
    }
    return p
  },
  'true-false': (c) => [
    ...(isStr(c.statement) ? [] : ['thiếu mệnh đề ("statement")']),
    ...(typeof c.answer === 'boolean' ? [] : ['đáp án ("answer") phải là true hoặc false, không đặt trong ngoặc kép']),
  ],
  theory: (c) => [
    ...(isStr(c.concept) ? [] : ['thiếu khái niệm ("concept")']),
    ...(isStr(c.definition) ? [] : ['thiếu định nghĩa ("definition")']),
    ...(c.points === undefined || isStrArr(c.points) ? [] : ['"points" phải là danh sách các ý']),
  ],
  programming: (c) => [
    ...(isStr(c.concept) ? [] : ['thiếu khái niệm ("concept")']),
    ...(isStr(c.definition) ? [] : ['thiếu định nghĩa ("definition")']),
  ],
}

export function validateCollection(raw: unknown): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  const c = raw as Partial<Collection> | null
  if (!c || typeof c !== 'object') return { ok: false, errors: ['File không phải là một bộ học (phải bắt đầu bằng dấu "{").'], warnings }
  for (const f of ['id', 'title', 'subject', 'description'] as const) if (!isStr(c[f])) errors.push(`Bộ học thiếu ${{ id: 'mã bộ', title: 'tên bộ', subject: 'tên môn', description: 'mô tả' }[f]} ("${f}").`)
  if (isStr(c.id) && !SLUG.test(c.id)) errors.push(`Mã bộ "${c.id}" không hợp lệ: "id" chỉ gồm chữ thường không dấu, số và dấu gạch ngang, ví dụ "triet-hoc-chuong-1".`)
  if (c.contentType !== 'mixed' && !ITEM_TYPES.includes(c.contentType as string)) errors.push(`Loại nội dung ("contentType") phải là một trong: ${[...ITEM_TYPES, 'mixed'].join(', ')}.`)
  if (!Array.isArray(c.items) || c.items.length === 0) {
    errors.push('Bộ học chưa có câu nào ("items" trống hoặc không phải danh sách).')
    return { ok: false, errors, warnings }
  }
  const seen = new Set<string>()
  c.items.forEach((raw, i) => {
    const item = raw as unknown as Raw | null
    const label = `Câu ${i + 1}${item?.id ? ` (mã "${String(item.id)}")` : ''}`
    if (!item || !isStr(item.id)) return errors.push(`${label}: thiếu mã riêng của câu ("id")`)
    // progress is stored under "collectionId::itemId", so "::" inside an id would make keys ambiguous
    if (item.id.includes('::')) errors.push(`${label}: mã câu không được chứa "::"`)
    if (seen.has(item.id)) errors.push(`${label}: trùng mã với một câu phía trên`)
    seen.add(item.id)
    if (typeof item.type !== 'string' || !ITEM_TYPES.includes(item.type)) return errors.push(`${label}: loại câu ("type") phải là một trong: ${ITEM_TYPES.join(', ')}`)
    if (c.contentType !== 'mixed' && item.type !== c.contentType)
      warnings.push(`${label}: loại câu "${String(item.type)}" khác loại của bộ ("${c.contentType}")`)
    if (!item.content || typeof item.content !== 'object') return errors.push(`${label}: thiếu nội dung ("content")`)
    for (const p of profiles[item.type](item.content as Raw)) errors.push(`${label}: ${p}`)
    if (item.enrichment && !isStr((item.enrichment as Raw).text)) errors.push(`${label}: phần bổ sung ("enrichment") thiếu "text"`)
  })
  return { ok: errors.length === 0, errors, warnings }
}
