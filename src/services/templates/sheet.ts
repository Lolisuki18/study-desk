import type { Item } from '../../types'
import { readXlsx } from '../../utils/xlsx'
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
  ...(Object.fromEntries([...'ABCDEFGH'].map((k) => [k, [k, `Đáp án ${k}`, `Phương án ${k}`, `Lựa chọn ${k}`, `Option ${k}`]])) as Record<Key, string[]>),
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

/** The first row names the columns when it has a name for the thing asked and for its answer. */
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

/** Rows of a table as items. A row that cannot be read for certain is left out with a warning, never filled in. */
export function rowsToItems(rows: string[][]): SheetResult {
  const items: Item[] = []
  const warnings: string[] = []
  let skipped = 0
  const start = rows.findIndex((r) => r.some(Boolean))
  const header = start >= 0 ? headerOf(rows[start]) : null
  if (header) {
    const unknown = rows[start].filter((c, i) => c && !header[i])
    if (unknown.length) warnings.push(`Không dùng cột: ${unknown.join(', ')}.`)
  } else if (start >= 0) warnings.push('Không thấy dòng tên cột, nên hiểu cột 1 là từ, cột 2 là nghĩa, cột 3 là ví dụ.')

  rows.forEach((cells, i) => {
    if (i < start || (header && i === start) || !cells.some(Boolean)) return
    const skip = (why: string) => {
      skipped++
      warnings.push(`Dòng ${i + 1}: ${why}`)
    }
    let r: Row = {}
    if (header)
      header.forEach((f, c) => {
        if (f && cells[c]) r[f] ??= cells[c]
      })
    else if (/\?$/.test(cells[0])) return skip('giống câu hỏi. Hãy thêm dòng đầu ghi tên cột như trong file mẫu.')
    else r = guessRow(cells)
    const id = String(items.length + 1).padStart(3, '0')
    const source = { ref: `Dòng ${i + 1}` }
    const explanation = r.explanation
    if (r.question) {
      const options = KEYS.filter((k) => r[k]).map((key) => ({ key, text: r[key]! }))
      if (!r.answer) return skip('thiếu đáp án.')
      if (!options.length) {
        const tf = r.answer.trim().match(/^(?:(đúng|true|đ|t)|(sai|false|s|f))$/i)
        if (!tf) return skip(`không có phương án nào, và đáp án "${r.answer}" không phải Đúng hay Sai.`)
        items.push({ id: `q-${id}`, type: 'true-false', source, content: { statement: r.question, answer: !!tf[1], explanation } })
        return
      }
      if (options.length < 2) return skip('chỉ có 1 phương án.')
      const answer = resolveAnswerKeys(r.answer, options)
      if (!answer) return skip(`đáp án "${r.answer}" không khớp với phương án nào.`)
      items.push({ id: `q-${id}`, type: 'multiple-choice', source, content: { question: r.question, options, answer, explanation } })
    } else if (r.term) {
      if (!r.meaning) return skip(`"${r.term}" thiếu nghĩa.`)
      const { term, meaning, pronunciation, partOfSpeech, example, translation } = r
      items.push({ id: `v-${id}`, type: 'vocabulary', content: { term, meaning, pronunciation, partOfSpeech, example, translation, collocations: list(r.collocations), synonyms: list(r.synonyms) } })
    } else if (r.concept) {
      if (!r.definition) return skip(`"${r.concept}" thiếu định nghĩa.`)
      const { concept, definition, code, language, application } = r
      if (code || application) items.push({ id: `k-${id}`, type: 'programming', content: { concept, definition, code, language, explanation, application } })
      else items.push({ id: `k-${id}`, type: 'theory', content: { concept, definition, points: r.points?.split('\n').map((p) => p.trim()).filter(Boolean), explanation } })
    } else skip('thiếu từ hoặc câu hỏi.')
  })
  return { items, warnings, skipped }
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
    let sheet
    try {
      sheet = await readXlsx(bytes)
    } catch {
      throw new Error('Không mở được file Excel này. File có thể bị hỏng hoặc được đặt mật khẩu.')
    }
    const res = rowsToItems(sheet.rows)
    if (sheet.dates.length) res.warnings.unshift(`Excel đã đổi ô ${sheet.dates.slice(0, 8).join(', ')}${sheet.dates.length > 8 ? '…' : ''} thành ngày tháng, nên chữ có thể khác lúc bạn gõ. Hãy kiểm tra lại các ô này.`)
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
