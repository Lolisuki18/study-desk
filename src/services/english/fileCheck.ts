import { GAP, optionLetter, type ReadingQuestion, type TFNGChoice } from './readingLab'

type Obj = Record<string, unknown>
export const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const CHOICES: TFNGChoice[] = ['TRUE', 'FALSE', 'NOT GIVEN']

/** `options` makes it multiple choice, `answers` a gap to fill; neither: True / False / Not Given */
export interface UploadedQuestion {
  statement: string
  correct?: string
  options?: string[]
  answers?: string[]
  explanation?: string
  quote?: string
}

/** Reads the fields of an uploaded file. Every problem goes into `errors` with its place; nothing is guessed or filled in. */
export function fieldReader(errors: string[]) {
  const text = (o: Obj, field: string, where = ''): string => {
    const v = o[field]
    if (typeof v === 'string' && v.trim()) return v.trim()
    errors.push(`${where}thiếu "${field}" (phải là chữ, đặt trong dấu ngoặc kép).`)
    return ''
  }
  const optional = (o: Obj, field: string, where = ''): string | undefined => {
    const v = o[field]
    if (v === undefined || v === null || v === '') return undefined
    if (typeof v !== 'string') errors.push(`${where}"${field}" phải là chữ.`)
    return typeof v === 'string' ? v.trim() || undefined : undefined
  }
  const words = (o: Obj, field: string, where = ''): string[] => {
    const v = o[field] ?? []
    if (Array.isArray(v) && v.every((x) => typeof x === 'string')) return v.map((x: string) => x.trim()).filter(Boolean)
    errors.push(`${where}"${field}" phải là danh sách các chuỗi chữ.`)
    return []
  }
  const rows = <T,>(o: Obj, field: string, label: string, read: (row: Obj, where: string) => T): T[] => {
    const v = o[field] ?? []
    if (!Array.isArray(v)) {
      errors.push(`"${field}" phải là một danh sách.`)
      return []
    }
    return v.flatMap((row: unknown, i) => {
      if (isObj(row)) return [read(row, `${label} ${i + 1}: `)]
      errors.push(`${label} ${i + 1}: phải là một object.`)
      return []
    })
  }
  /** `tfng`: without "options" or "answers" it is True / False / Not Given; a recording has no such questions */
  const question = (q: Obj, where: string, tfng = true): UploadedQuestion => {
    const rest = () => ({ statement: text(q, 'statement', where), explanation: optional(q, 'explanation', where), quote: optional(q, 'quote', where) })
    if (q.options !== undefined && q.answers !== undefined) errors.push(`${where}chỉ dùng một trong hai: "options" (trắc nghiệm) hoặc "answers" (điền từ).`)
    if (q.answers !== undefined) {
      const answers = words(q, 'answers', where)
      if (!answers.length) errors.push(`${where}"answers" cần ít nhất một đáp án.`)
      if (typeof q.statement === 'string' && !q.statement.includes(GAP)) errors.push(`${where}câu điền từ phải có chỗ trống "${GAP}" trong "statement".`)
      return { ...rest(), answers }
    }
    const correct = String(q.correct ?? '').trim().toUpperCase()
    if (q.options !== undefined) {
      const options = words(q, 'options', where)
      const letters = options.map((_, i) => optionLetter(i))
      if (options.length < 2 || options.length > 8) errors.push(`${where}"options" cần từ 2 đến 8 lựa chọn.`)
      else if (!letters.includes(correct)) errors.push(`${where}"correct" phải là chữ cái của một lựa chọn: ${letters.join(', ')}.`)
      return { ...rest(), options, correct }
    }
    if (!tfng) errors.push(`${where}cần "options" (trắc nghiệm) hoặc "answers" (điền từ).`)
    else if (!CHOICES.includes(correct as TFNGChoice)) errors.push(`${where}"correct" chỉ nhận "TRUE", "FALSE" hoặc "NOT GIVEN".`)
    return { ...rest(), correct }
  }
  return { text, optional, words, rows, question }
}

/** The shape the rooms draw. */
export const toQuestions = (id: string, questions: UploadedQuestion[]): ReadingQuestion[] =>
  questions.map((q, i) => ({
    id: `${id}#${i}`,
    statement: q.statement,
    correct: q.correct ?? q.answers?.[0] ?? '',
    options: q.options,
    answers: q.answers,
    explanation: q.explanation ?? '',
    referenceQuote: q.quote ?? '',
  }))
