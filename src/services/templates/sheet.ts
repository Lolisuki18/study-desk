import type { Item } from '../../types'
import { readXlsx, type Sheet } from '../../utils/xlsx'
import { fold } from '../../utils/search'
import { resolveAnswerKeys } from './rawParser'

/** One table for every type of item: which columns are filled tells the type of a row. The first name is the one written out. */
const COLUMNS = {
  term: ['Từ', 'Từ vựng', 'Từ mới', 'Thuật ngữ', 'Word', 'Term', 'Vocabulary'],
  meaning: ['Nghĩa', 'Ý nghĩa', 'Nghĩa tiếng Việt', 'Meaning'],
  pronunciation: ['Phiên âm', 'Phát âm', 'IPA', 'Pronunciation'],
  partOfSpeech: ['Từ loại', 'Loại từ', 'Part of speech', 'Type'],
  example: ['Ví dụ', 'Câu ví dụ', 'Example'],
  translation: ['Dịch ví dụ', 'Dịch', 'Bản dịch', 'Translation'],
  collocations: ['Cụm từ hay đi kèm', 'Cụm từ', 'Collocation', 'Collocations'],
  synonyms: ['Từ đồng nghĩa', 'Đồng nghĩa', 'Synonym', 'Synonyms'],
  question: ['Câu hỏi', 'Nội dung câu hỏi', 'Đề bài', 'Question'],
  ...(Object.fromEntries([...'ABCDEFGH'].map((k, i) => [k, [k, ...[k, i + 1].flatMap((n) => ['Đáp án', 'Phương án', 'Lựa chọn', 'Option', 'Answer', 'Choice'].map((w) => `${w} ${n}`))]])) as Record<Key, string[]>),
  answer: ['Đáp án đúng', 'Đáp án', 'Trả lời', 'Answer', 'Correct answer', 'Key'],
  concept: ['Khái niệm', 'Concept'],
  definition: ['Định nghĩa', 'Definition'],
  points: ['Ý chính', 'Points'],
  code: ['Code'],
  language: ['Ngôn ngữ', 'Language'],
  application: ['Ứng dụng', 'Application'],
  explanation: ['Giải thích', 'Lời giải', 'Explanation'],
}
type Key = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
type Field = keyof typeof COLUMNS
type Row = Partial<Record<Field, string>>
const FIELDS = Object.keys(COLUMNS) as Field[]
const KEYS = [...'ABCDEFGH'] as Key[]

const plain = (s: string) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim()
const FIELD_OF = new Map(FIELDS.flatMap((f) => COLUMNS[f].map((name) => [plain(name), f])))
/** "Từ (tiếng Anh)" is still the column "Từ" */
const fieldOf = (cell: string) => FIELD_OF.get(plain(cell)) ?? FIELD_OF.get(plain(cell.replace(/\(.*?\)/g, '')))

/** A row names the columns when it has a name for the thing asked and for its answer. */
export function headerOf(row: string[]): (Field | undefined)[] | null {
  const fields = row.map(fieldOf)
  const has = (...f: Field[]) => f.every((x) => fields.includes(x))
  return has('term', 'meaning') || has('question', 'answer') || has('concept', 'definition') ? fields : null
}

/** Without names: word, (sound), meaning, example, translation. */
function guessRow(cells: string[]): Row {
  const rest = cells.slice(1)
  const ipa = rest.findIndex((c) => /^[/[].+[/\]]$/.test(c))
  const pronunciation = ipa >= 0 ? rest.splice(ipa, 1)[0] : undefined
  return { term: cells[0], pronunciation, meaning: rest[0], example: rest[1], translation: rest[2] }
}

const list = (s?: string) => {
  const out = s?.split(/[;\n]/).flatMap((x) => (/[;\n]/.test(s) ? [x] : x.split(','))).map((x) => x.trim()).filter(Boolean)
  return out?.length ? out : undefined
}

export interface SheetResult {
  items: Item[]
  warnings: string[]
  skipped: number
}

/** "1", "2", "3"… in the first column, with at least a word and its meaning after it: row numbers, not words */
function isNumbered(rows: string[][]): boolean {
  const body = rows.filter((r) => r.filter(Boolean).length > 1)
  const first = parseInt(body[0]?.[0])
  return body.length > 1 && body.some((r) => r.filter(Boolean).length > 2) && body.every((r, i) => r[0].replace(/\.$/, '') === String(first + i))
}

/** The columns are "Đáp án 1", "Đáp án 2"…, so the answer "2" is the second one, unless "2" is also the text of another option. */
function keysByNumber(answer: string, options: { key: string; text: string }[]): string {
  if (!/^\d(\s*[,;&]\s*\d)*$/.test(answer)) return answer
  const keys = [...answer.matchAll(/\d/g)].map(([n]) => ({ n, key: KEYS[Number(n) - 1] }))
  return keys.some(({ n, key }) => !key || options.some((o) => o.text === n && o.key !== key)) ? '' : keys.map((k) => k.key).join('')
}

/** Rows of a table as items. A row that cannot be read for certain is left out with a warning, never filled in. */
export const rowsToItems = (rows: string[][]) => sheetsToItems([{ name: '', rows }])

/** All sheets of a file as one list. Once a sheet names its columns, a sheet that does not is taken for notes and left out. */
export function sheetsToItems(sheets: Pick<Sheet, 'name' | 'rows'>[]): SheetResult {
  const items: Item[] = []
  const warnings: string[] = []
  const total = { skipped: 0 }
  const filled = sheets.filter((s) => s.rows.some((r) => r.some(Boolean)))
  const named = filled.some((s) => headerAt(s.rows) >= 0)
  const seen = new Set<string>()
  const counts = filled.map((s) => {
    const before = items.length
    if (named && headerAt(s.rows) < 0) warnings.push(`Trang "${s.name}": không có dòng tên cột nên không đọc.`)
    else readRows(s.rows, filled.length > 1 ? s.name : '', items, warnings, seen, total)
    return `"${s.name}" (${items.length - before})`
  })
  if (counts.length > 1) warnings.unshift(`File có ${counts.length} trang tính. Số mục đọc được: ${counts.join(', ')}.`)
  return { items, warnings, skipped: total.skipped }
}

/** Where the names of the columns are: a title or notes may stand above them. */
const headerAt = (rows: string[][]) => rows.slice(0, 10).findIndex((r) => headerOf(r))

function readRows(rows: string[][], sheet: string, items: Item[], warnings: string[], seen: Set<string>, total: { skipped: number }) {
  const at = (i: number) => (sheet ? `Trang "${sheet}", dòng ${i + 1}` : `Dòng ${i + 1}`)
  const warn = (text: string) => warnings.push(sheet ? `Trang "${sheet}": ${text}` : text)
  const start = headerAt(rows)
  let header = start >= 0 ? headerOf(rows[start]) : null
  let byNumber = false
  const numbered = !header && isNumbered(rows)
  const above = rows.slice(0, Math.max(start, 0)).flatMap((r, i) => (r.some(Boolean) ? [i + 1] : []))
  if (above.length) warn(`Bỏ qua dòng ${above.join(', ')} nằm trên dòng tên cột.`)
  if (header) {
    const unknown = rows[start].filter((c, i) => c && !header![i])
    if (unknown.length) warn(`Không dùng cột: ${unknown.join(', ')}.`)
  } else warn(`Không thấy dòng tên cột, nên ${numbered ? 'bỏ cột số thứ tự, rồi ' : ''}hiểu cột 1 là từ, cột 2 là nghĩa, cột 3 là ví dụ.`)
  const repeats: number[] = []

  rows.forEach((row, i) => {
    if (i < start || !row.some(Boolean)) return
    const again = header && headerOf(row) // the first time, or repeated above the next part of the list
    if (again) {
      header = again
      byNumber = row.some((c, n) => again[n] && KEYS.includes(again[n] as Key) && /\d\s*$/.test(c))
      return
    }
    const cells = numbered ? row.slice(1) : row
    const skip = (why: string) => {
      total.skipped++
      warnings.push(`${at(i)}: ${why}`)
    }
    const add = (item: Item) => {
      const same = JSON.stringify([item.type, item.content])
      if (seen.has(same)) return void repeats.push(i + 1)
      seen.add(same)
      items.push(item)
    }
    let r: Row = {}
    if (header)
      header.forEach((f, c) => {
        if (f && cells[c]) r[f] ??= cells[c]
      })
    else if (/\?$/.test(cells[0]) || (cells.length > 3 && /^[A-H]$/.test(cells.at(-1)!))) return skip('giống câu hỏi. Hãy thêm dòng đầu ghi tên cột như trong file mẫu.')
    else r = guessRow(cells)
    const id = String(items.length + 1).padStart(3, '0')
    const source = { ref: at(i) }
    const explanation = r.explanation
    if (r.question) {
      const options = KEYS.filter((k) => r[k]).map((key) => ({ key, text: r[key]! }))
      if (!r.answer) return skip('thiếu đáp án.')
      if (!options.length) {
        const tf = r.answer.trim().match(/^(?:(đúng|true|đ|t)|(sai|false|s|f))$/i)
        if (!tf) return skip(`không có phương án nào, và đáp án "${r.answer}" không phải Đúng hay Sai.`)
        add({ id: `q-${id}`, type: 'true-false', source, content: { statement: r.question, answer: !!tf[1], explanation } })
        return
      }
      if (options.length < 2) return skip('chỉ có 1 phương án.')
      const answer = resolveAnswerKeys(byNumber ? keysByNumber(r.answer, options) : r.answer, options)
      if (!answer) return skip(`đáp án "${r.answer}" không khớp với phương án nào.`)
      add({ id: `q-${id}`, type: 'multiple-choice', source, content: { question: r.question, options, answer, explanation } })
    } else if (r.term) {
      if (!r.meaning) return skip(`"${r.term}" thiếu nghĩa.`)
      const { term, meaning, pronunciation, partOfSpeech, example, translation } = r
      add({ id: `v-${id}`, type: 'vocabulary', content: { term, meaning, pronunciation, partOfSpeech, example, translation, collocations: list(r.collocations), synonyms: list(r.synonyms) } })
    } else if (r.concept) {
      if (!r.definition) return skip(`"${r.concept}" thiếu định nghĩa.`)
      const { concept, definition, code, language, application } = r
      if (code || application) add({ id: `k-${id}`, type: 'programming', content: { concept, definition, code, language, explanation, application } })
      else add({ id: `k-${id}`, type: 'theory', content: { concept, definition, points: r.points?.split('\n').map((p) => p.trim()).filter(Boolean), explanation } })
    } else skip('thiếu từ hoặc câu hỏi.')
  })
  if (repeats.length) warn(`Bỏ ${repeats.length} dòng lặp lại y hệt một dòng khác: ${repeats.slice(0, 10).join(', ')}${repeats.length > 10 ? '…' : ''}.`)
}

/** The deck as a table that `rowsToItems` reads back. Only the columns the deck uses are written. */
export function itemsToRows(items: Item[]): string[][] {
  const rows = items.map((it): Row => {
    if (it.type === 'multiple-choice') {
      const { options, ...c } = it.content
      return { ...c, ...Object.fromEntries(options.map((o) => [o.key, o.text])) }
    }
    if (it.type === 'true-false') return { question: it.content.statement, answer: it.content.answer ? 'Đúng' : 'Sai', explanation: it.content.explanation }
    if (it.type === 'vocabulary') return { ...it.content, collocations: it.content.collocations?.join('; '), synonyms: it.content.synonyms?.join('; ') }
    if (it.type === 'theory') return { ...it.content, points: it.content.points?.join('\n') }
    return { ...it.content }
  })
  const used = FIELDS.filter((f) => rows.some((r) => r[f]))
  return [used.map((f) => COLUMNS[f][0]), ...rows.map((r) => used.map((f) => r[f] ?? ''))]
}

/** Comma, semicolon (Excel with Vietnamese settings) or tab, whichever the first line has most of. Quoted cells may hold line breaks. */
export function parseCsv(raw: string, separator?: string): string[][] {
  const s = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const firstLine = s.replace(/"(?:[^"]|"")*"/g, '').trimStart().split('\n')[0]
  const count = (d: string) => firstLine.split(d).length
  const delimiter = separator ?? [',', ';', '\t'].reduce((a, b) => (count(b) > count(a) ? b : a))
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i <= s.length; i++) {
    const c = s[i]
    if (quoted && c !== undefined) {
      if (c !== '"') cell += c
      else if (s[i + 1] === '"') cell += s[++i]
      else quoted = false
    } else if (c === '"' && !cell.trim()) {
      quoted = true
      cell = ''
    } else if (c === delimiter || c === '\n' || c === undefined) {
      rows[rows.length - 1].push(cell.trim())
      cell = ''
      if (c === '\n') rows.push([])
    } else cell += c
  }
  return rows
}

/** The mark at the start tells Excel that this is UTF-8; without it Vietnamese letters break. */
export const toCsv = (rows: string[][]) => `\uFEFF${rows.map((r) => r.map((c) => (/[",;\t\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n')}`

export const isSheetFile = (name: string) => /\.(xlsx|csv|tsv|xls)$/i.test(name)

/** Reads an .xlsx or .csv file. Every error is a sentence for the learner. */
export async function readSheetFile(name: string, bytes: Uint8Array): Promise<SheetResult> {
  if (/\.xls$/i.test(name)) throw new Error('File .xls là định dạng Excel cũ. Hãy mở bằng Excel, chọn Lưu thành (Save As) rồi lưu kiểu .xlsx.')
  if (/\.xlsx$/i.test(name)) {
    let sheets
    try {
      sheets = await readXlsx(bytes)
    } catch {
      throw new Error('Không mở được file Excel này. File có thể bị hỏng hoặc được đặt mật khẩu.')
    }
    const res = sheetsToItems(sheets)
    const dates = sheets.flatMap((s) => s.dates.map((d) => (sheets.length > 1 ? `${d} (${s.name})` : d)))
    if (dates.length) res.warnings.unshift(`Excel đã đổi ô ${dates.slice(0, 8).join(', ')}${dates.length > 8 ? '…' : ''} thành ngày tháng, nên chữ có thể khác lúc bạn gõ. Hãy kiểm tra lại các ô này.`)
    return res
  }
  let text: string
  try {
    const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe
    text = new TextDecoder(utf16 ? 'utf-16le' : 'utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('File CSV này không lưu bằng UTF-8 nên chữ tiếng Việt bị hỏng. Trong Excel, hãy chọn Lưu thành (Save As) rồi chọn "CSV UTF-8" hoặc .xlsx.')
  }
  return rowsToItems(parseCsv(text))
}

export const SHEET_SAMPLES = [
  {
    id: 'tu-vung',
    name: 'Từ vựng',
    rows: [
      ['Từ', 'Nghĩa', 'Phiên âm', 'Từ loại', 'Ví dụ', 'Dịch ví dụ', 'Từ đồng nghĩa'],
      ['resilient', 'kiên cường, phục hồi nhanh', '/rɪˈzɪl.jənt/', 'adj', 'Local communities have been remarkably resilient.', 'Các cộng đồng địa phương đã tỏ ra rất kiên cường.', 'tough; adaptable'],
      ['give up', 'từ bỏ', '', '', 'Do not give up now.', '', ''],
    ],
  },
  {
    id: 'cau-hoi',
    name: 'Câu hỏi trắc nghiệm, đúng sai',
    rows: [
      ['Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án đúng', 'Giải thích'],
      ['Thủ đô của Việt Nam là thành phố nào?', 'Huế', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'B', ''],
      ['Những số nào là số chẵn? (chọn nhiều đáp án)', '2', '3', '4', '5', 'AC', '2 và 4 chia hết cho 2.'],
      ['Nước sôi ở 100 độ C khi áp suất là 1 atm.', '', '', '', '', 'Đúng', 'Câu đúng sai thì bỏ trống các cột A, B, C, D.'],
    ],
  },
]

export function downloadFile(filename: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
