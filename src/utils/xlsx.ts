/**
 * The sheets of an Excel file as rows of text, and back. An .xlsx is a zip of XML files, and the browser unpacks both,
 * so no spreadsheet library is needed. Only text is read: no formulas (their last result is used), no formatting.
 */

const text = new TextDecoder()

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const { readable, writable } = new DecompressionStream('deflate-raw')
  const writer = writable.getWriter()
  // a damaged file is reported by the reading side
  writer.write(data as BufferSource).catch(() => {})
  writer.close().catch(() => {})
  return new Uint8Array(await new Response(readable).arrayBuffer())
}

/** Files of a zip by name, unpacked only when asked for. */
function unzip(bytes: Uint8Array): (name: string) => Promise<Document | null> {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('not a zip')
  const files = new Map<string, { at: number; size: number; packed: boolean }>()
  let p = v.getUint32(end + 16, true)
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    const nameLen = v.getUint16(p + 28, true)
    files.set(text.decode(bytes.subarray(p + 46, p + 46 + nameLen)), {
      at: v.getUint32(p + 42, true),
      size: v.getUint32(p + 20, true),
      packed: v.getUint16(p + 10, true) === 8,
    })
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  return async (name) => {
    const f = files.get(name)
    if (!f) return null
    const from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true)
    const raw = bytes.subarray(from, from + f.size)
    return new DOMParser().parseFromString(text.decode(f.packed ? await inflate(raw) : raw), 'application/xml')
  }
}

// by local name: some programs write every tag with a prefix (<x:row>)
const all = (el: Document | Element, tag: string) => [...el.getElementsByTagNameNS('*', tag)]
/** text of a cell or shared string; <rPh> holds reading aids for Japanese, not the text */
const textOf = (el: Element) => all(el, 't').filter((t) => (t.parentNode as Element).localName !== 'rPh').map((t) => t.textContent ?? '').join('')
const column = (ref: string) => [...ref.replace(/\d+/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export interface Sheet {
  name: string
  rows: string[][]
  /** cells Excel had turned into dates, for example "3/2": what the learner typed is lost, so they must check them */
  dates: string[]
}

export async function readXlsx(bytes: Uint8Array): Promise<Sheet[]> {
  const file = unzip(bytes)
  const book = await file('xl/workbook.xml')
  const rels = await file('xl/_rels/workbook.xml.rels')
  if (!book || !rels) throw new Error('no sheet')

  const strings = await file('xl/sharedStrings.xml')
  const shared = strings ? all(strings, 'si').map(textOf) : []
  const styles = await file('xl/styles.xml')
  const custom = new Map(styles ? all(styles, 'numFmt').map((f) => [f.getAttribute('numFmtId'), f.getAttribute('formatCode') ?? '']) : [])
  const xfs = styles && all(styles, 'cellXfs')[0]
  const isDate = (xfs ? all(xfs, 'xf') : []).map((xf) => {
    const id = xf.getAttribute('numFmtId')
    const n = Number(id)
    return (n >= 14 && n <= 22) || (n >= 45 && n <= 47) || /[dmyhs]/i.test((custom.get(id) ?? '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '').replace(/general/i, ''))
  })
  const old1904 = ['1', 'true'].includes(all(book, 'workbookPr')[0]?.getAttribute('date1904') ?? '')

  const sheets: Sheet[] = []
  for (const s of all(book, 'sheet')) {
    if (s.getAttribute('state')?.toLowerCase().includes('hidden')) continue // the learner does not see it either
    const relId = [...s.attributes].find((a) => a.localName === 'id' && a.name !== 'id')?.value
    const target = all(rels, 'Relationship').find((r) => r.getAttribute('Id') === relId)?.getAttribute('Target')
    const xml = target && (await file(target.startsWith('/') ? target.slice(1) : `xl/${target}`))
    if (xml) sheets.push({ name: s.getAttribute('name') ?? '', ...readRows(xml) })
  }
  if (!sheets.length) throw new Error('no sheet')
  return sheets

  function readRows(sheet: Document): Omit<Sheet, 'name'> {
    const dates: string[] = []
    const rows: string[][] = []
    all(sheet, 'row').forEach((row, n) => {
      const out: string[] = []
      all(row, 'c').forEach((c, i) => {
        const ref = c.getAttribute('r')
        const type = c.getAttribute('t')
        const value = all(c, 'v')[0]?.textContent ?? ''
        let s = type === 's' ? (shared[Number(value)] ?? '') : type === 'inlineStr' ? textOf(c) : type === 'b' ? (value === '1' ? 'TRUE' : 'FALSE') : value
        if (value && (!type || type === 'n')) {
          s = String(Number(Number(value).toPrecision(15))) // 0.1 + 0.2 is stored as 0.30000000000000004
          if (isDate[Number(c.getAttribute('s'))]) {
            dates.push(ref ?? '?')
            s = new Date(Date.UTC(old1904 ? 1904 : 1899, old1904 ? 0 : 11, old1904 ? 1 : 30) + Number(value) * 86_400_000).toLocaleDateString('vi-VN', { timeZone: 'UTC' })
          }
        }
        out[ref ? column(ref) : i] = s.trim()
      })
      // empty cells and empty rows are not in the file; the row number is what the learner sees in Excel
      if (out.some(Boolean)) rows[Number(row.getAttribute('r') ?? n + 1) - 1] = Array.from(out, (s) => s ?? '')
    })
    return { rows: Array.from(rows, (r) => r ?? []), dates }
  }
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const crc32 = (d: Uint8Array) => (d.reduce((c, b) => CRC[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0

/** A zip without compression: these files are small. */
function zip(files: [string, string][]): Uint8Array {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const index: Uint8Array[] = []
  let at = 0
  for (const [path, content] of files) {
    const name = enc.encode(path)
    const data = enc.encode(content)
    const head = (central: boolean) => {
      const h = new DataView(new ArrayBuffer(central ? 46 : 30))
      const o = central ? 2 : 0 // the central header has one more field in front
      h.setUint32(0, central ? 0x02014b50 : 0x04034b50, true)
      if (central) h.setUint16(4, 20, true)
      h.setUint16(4 + o, 20, true)
      h.setUint16(6 + o, 0x800, true) // names are UTF-8
      h.setUint16(12 + o, 0x21, true) // 1 January 1980
      h.setUint32(14 + o, crc32(data), true)
      h.setUint32(18 + o, data.length, true)
      h.setUint32(22 + o, data.length, true)
      h.setUint16(26 + o, name.length, true)
      if (central) h.setUint32(42, at, true)
      return new Uint8Array(h.buffer)
    }
    index.push(head(true), name)
    const local = [head(false), name, data]
    parts.push(...local)
    at += local.reduce((n, x) => n + x.length, 0)
  }
  const size = index.reduce((n, x) => n + x.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, at, true)
  const out = new Uint8Array(at + size + 22)
  let pos = 0
  for (const x of [...parts, ...index, new Uint8Array(end.buffer)]) {
    out.set(x, pos)
    pos += x.length
  }
  return out
}

// eslint-disable-next-line no-control-regex -- these characters may not appear in XML at all
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const letters = (n: number): string => (n < 26 ? '' : letters(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + (n % 26))

/** Every column is set to Text, so that Excel does not turn a typed "3/2" into a date. The first row is bold. */
export function writeXlsx(rows: string[][]): Uint8Array {
  const NS = 'http://schemas.openxmlformats.org'
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const width = Math.max(...rows.map((r) => r.length))
  const cells = rows
    .map((r, y) => `<row r="${y + 1}">${r.map((s, x) => (s ? `<c r="${letters(x)}${y + 1}" s="${y ? 1 : 2}" t="inlineStr"><is><t xml:space="preserve">${xml(s)}</t></is></c>` : '')).join('')}</row>`)
    .join('')
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="Study Hub" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${H}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `${H}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${width}" width="26" style="1" customWidth="1"/></cols><sheetData>${cells}</sheetData></worksheet>`],
  ])
}
