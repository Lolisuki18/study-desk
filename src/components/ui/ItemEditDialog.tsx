import { useState } from 'react'
import type { Item, McOption } from '../../types'
import { refreshDataCollections } from '../../data'
import { addCustomCollection, getCustomCollections } from '../../services/storage/customCollections'
import { Button, Modal, useToast } from './index'

interface Field {
  key: string
  label: string
  rows?: number
  /** one entry per line, stored as a list */
  list?: boolean
  mono?: boolean
}
const EXPLANATION: Field = { key: 'explanation', label: 'Giải thích (không bắt buộc)', rows: 3 }
const FIELDS: Record<Item['type'], Field[]> = {
  'multiple-choice': [{ key: 'question', label: 'Câu hỏi', rows: 3 }, EXPLANATION],
  'true-false': [{ key: 'statement', label: 'Mệnh đề', rows: 3 }, EXPLANATION],
  theory: [
    { key: 'concept', label: 'Khái niệm' },
    { key: 'definition', label: 'Định nghĩa', rows: 4 },
    { key: 'points', label: 'Các ý chính, mỗi dòng một ý (không bắt buộc)', rows: 4, list: true },
    EXPLANATION,
  ],
  programming: [
    { key: 'concept', label: 'Khái niệm' },
    { key: 'definition', label: 'Định nghĩa', rows: 3 },
    { key: 'code', label: 'Code (không bắt buộc)', rows: 6, mono: true },
    { key: 'language', label: 'Ngôn ngữ lập trình (không bắt buộc)' },
    EXPLANATION,
    { key: 'application', label: 'Ứng dụng (không bắt buộc)', rows: 2 },
  ],
  vocabulary: [
    { key: 'term', label: 'Từ hoặc thuật ngữ' },
    { key: 'meaning', label: 'Nghĩa', rows: 2 },
    { key: 'pronunciation', label: 'Phiên âm (không bắt buộc)' },
    { key: 'example', label: 'Câu ví dụ (không bắt buộc)', rows: 2 },
    { key: 'translation', label: 'Bản dịch câu ví dụ (không bắt buộc)', rows: 2 },
  ],
}

/** Edit one item of an uploaded deck. Its id stays, and with it the learner's progress, notes and stars. */
export function ItemEditDialog({ collectionId, item, onClose }: { collectionId: string; item: Item; onClose: () => void }) {
  const { toast } = useToast()
  const fields = FIELDS[item.type]
  const old = item.content as unknown as Record<string, unknown>
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, f.list ? ((old[f.key] as string[] | undefined) ?? []).join('\n') : String(old[f.key] ?? '')])))
  const [options, setOptions] = useState<McOption[]>(item.type === 'multiple-choice' ? item.content.options : [])
  const [right, setRight] = useState(item.type === 'multiple-choice' ? item.content.answer : '')
  const [truth, setTruth] = useState(item.type === 'true-false' && item.content.answer)
  const [errors, setErrors] = useState<string[]>([])
  const box = 'w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary'

  const save = () => {
    const content: Record<string, unknown> = { ...old }
    for (const f of fields) {
      const value = f.list ? text[f.key].split('\n').map((x) => x.trim()).filter(Boolean) : f.mono ? text[f.key] : text[f.key].trim()
      if (value.length) content[f.key] = value
      else delete content[f.key]
    }
    if (item.type === 'multiple-choice') {
      content.options = options.map((o) => ({ ...o, text: o.text.trim() }))
      content.answer = options.map((o) => o.key).filter((k) => right.includes(k)).join('')
    }
    if (item.type === 'true-false') content.answer = truth
    // read again: another tab may have changed the deck meanwhile
    const deck = getCustomCollections().find((c) => c.id === collectionId)
    if (!deck?.items.some((i) => i.id === item.id)) return setErrors(['Câu này không còn trong bộ học. Có thể bộ đã được thay hoặc xóa ở tab khác.'])
    const res = addCustomCollection({ ...deck, items: deck.items.map((i) => (i.id === item.id ? ({ ...i, content } as unknown as Item) : i)) })
    if (!res.ok) return setErrors(res.errors)
    refreshDataCollections()
    toast.success('Đã sửa câu này. Tiến độ học được giữ nguyên.')
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Sửa câu" className="max-h-[90vh] overflow-y-auto">
      <form
        className="space-y-4 text-sm font-semibold text-ink"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {fields.map((f, n) => {
          const props = { value: text[f.key], onChange: (e: { target: { value: string } }) => setText({ ...text, [f.key]: e.target.value }), className: `mt-1 ${box} ${f.mono ? 'font-mono' : ''}` }
          return (
            <div key={f.key} className="space-y-4">
              <label className="block">
                {f.label}
                {f.rows ? <textarea rows={f.rows} {...props} /> : <input {...props} />}
              </label>
              {n === 0 && options.length > 0 && (
                <fieldset className="space-y-2">
                  <legend className="mb-1">Phương án (đánh dấu vào đáp án đúng)</legend>
                  {options.map((o) => (
                    <div key={o.key} className="flex items-center gap-2">
                      <label className="flex min-h-[40px] w-14 shrink-0 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          aria-label={`${o.key} là đáp án đúng`}
                          checked={right.includes(o.key)}
                          onChange={() => setRight(right.includes(o.key) ? right.replace(o.key, '') : right + o.key)}
                          className="h-5 w-5 accent-primary"
                        />
                        {o.key}
                      </label>
                      <textarea
                        rows={1}
                        aria-label={`Phương án ${o.key}`}
                        value={o.text}
                        onChange={(e) => setOptions(options.map((x) => (x.key === o.key ? { ...x, text: e.target.value } : x)))}
                        className={box}
                      />
                    </div>
                  ))}
                </fieldset>
              )}
              {n === 0 && item.type === 'true-false' && (
                <fieldset className="flex gap-6">
                  <legend className="mb-1">Đáp án</legend>
                  {[true, false].map((v) => (
                    <label key={String(v)} className="flex min-h-[40px] cursor-pointer items-center gap-2">
                      <input type="radio" name="truth" checked={truth === v} onChange={() => setTruth(v)} className="h-5 w-5 accent-primary" />
                      {v ? 'Đúng' : 'Sai'}
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
          )
        })}
        {errors.length > 0 && (
          <ul role="alert" className="space-y-1 text-xs font-normal text-err">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <Button type="submit" variant="primary">
          Lưu thay đổi
        </Button>
      </form>
    </Modal>
  )
}
