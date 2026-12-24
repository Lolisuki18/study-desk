import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { Collection, Item, ItemType, McOption } from '../../types'
import { getCollection, refreshDataCollections } from '../../data'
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

const TYPE_NAME: Record<ItemType, string> = { 'multiple-choice': 'Trắc nghiệm', 'true-false': 'Đúng / Sai', theory: 'Lý thuyết', programming: 'Lập trình', vocabulary: 'Từ vựng' }

const EDIT_EVENT = 'edit-item'
/** Open the editor from inside a card or a quiz. It is drawn by `ItemEditHost`, outside the card: a card turns, moves and reacts to clicks. */
export const openItemEditor = (itemKey: string) => window.dispatchEvent(new CustomEvent(EDIT_EVENT, { detail: itemKey }))

export function ItemEditHost() {
  const [open, setOpen] = useState<{ collection: Collection; item: Item } | null>(null)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const [collectionId, itemId] = (e as CustomEvent<string>).detail.split('::')
      const collection = getCollection(collectionId)
      const item = collection?.items.find((i) => i.id === itemId)
      if (collection && item) setOpen({ collection, item })
    }
    window.addEventListener(EDIT_EVENT, onOpen)
    return () => window.removeEventListener(EDIT_EVENT, onOpen)
  }, [])
  return open && <ItemEditDialog {...open} onClose={() => setOpen(null)} />
}

interface Props {
  collection: Collection
  /** left out: write a new question */
  item?: Item
  onClose: () => void
  onDelete?: () => void
}

/** Edit one item of an uploaded deck, or add one. An edited item keeps its id, and with it the learner's progress, notes and stars. */
export function ItemEditDialog({ collection, item, onClose, onDelete }: Props) {
  const [type, setType] = useState<ItemType>(item?.type ?? (collection.contentType === 'mixed' ? 'multiple-choice' : collection.contentType))
  return (
    <Modal open onClose={onClose} title={item ? 'Sửa câu' : 'Thêm câu'} className="max-h-[90vh] overflow-y-auto">
      {!item && collection.contentType === 'mixed' && (
        <label className="mb-4 block text-sm font-semibold text-ink">
          Loại câu
          <select value={type} onChange={(e) => setType(e.target.value as ItemType)} className="mt-1 w-full rounded-xl border border-line bg-card px-3 py-2 font-normal">
            {(Object.keys(TYPE_NAME) as ItemType[]).map((t) => (
              <option key={t} value={t}>{TYPE_NAME[t]}</option>
            ))}
          </select>
        </label>
      )}
      <ItemForm key={type} collectionId={collection.id} type={type} item={item} onClose={onClose} onDelete={onDelete} />
    </Modal>
  )
}

const BLANK_OPTIONS: McOption[] = ['A', 'B', 'C', 'D'].map((key) => ({ key, text: '' }))

function ItemForm({ collectionId, type, item, onClose, onDelete }: Omit<Props, 'collection'> & { collectionId: string; type: ItemType }) {
  const { toast } = useToast()
  const fields = FIELDS[type]
  const old = (item?.content ?? {}) as Record<string, unknown>
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, f.list ? ((old[f.key] as string[] | undefined) ?? []).join('\n') : String(old[f.key] ?? '')])))
  const [options, setOptions] = useState<McOption[]>(item?.type === 'multiple-choice' ? item.content.options : type === 'multiple-choice' ? BLANK_OPTIONS : [])
  const [right, setRight] = useState(item?.type === 'multiple-choice' ? item.content.answer : '')
  const [truth, setTruth] = useState(item?.type === 'true-false' ? item.content.answer : undefined)
  const [errors, setErrors] = useState<string[]>([])
  const lastKey = options.at(-1)?.key ?? ''
  const box = 'w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary'

  const save = () => {
    const content: Record<string, unknown> = { ...old }
    for (const f of fields) {
      const value = f.list ? text[f.key].split('\n').map((x) => x.trim()).filter(Boolean) : f.mono ? text[f.key] : text[f.key].trim()
      if (value.length) content[f.key] = value
      else delete content[f.key]
    }
    if (type === 'multiple-choice') {
      const kept = options.map((o) => ({ ...o, text: o.text.trim() })).filter((o) => o.text)
      content.options = kept
      content.answer = kept.map((o) => o.key).filter((k) => right.includes(k)).join('')
    }
    if (type === 'true-false') {
      if (truth === undefined) return setErrors(['Hãy chọn đáp án Đúng hoặc Sai.'])
      content.answer = truth
    }
    // read again: another tab may have changed the deck meanwhile
    const deck = getCustomCollections().find((c) => c.id === collectionId)
    if (!deck || (item && !deck.items.some((i) => i.id === item.id))) return setErrors(['Câu này không còn trong bộ học. Có thể bộ đã được thay hoặc xóa ở tab khác.'])
    const items = item
      ? deck.items.map((i) => (i.id === item.id ? ({ ...i, content } as unknown as Item) : i))
      : [...deck.items, { id: `them-${Date.now().toString(36)}`, type, content } as unknown as Item]
    const res = addCustomCollection({ ...deck, items })
    if (!res.ok) return setErrors(res.errors)
    refreshDataCollections()
    toast.success(item ? 'Đã sửa câu này. Tiến độ học được giữ nguyên.' : 'Đã thêm câu vào cuối bộ học.')
    onClose()
  }

  return (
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
                  <p className="text-xs font-normal text-muted">Phương án để trống sẽ được bỏ đi khi lưu.</p>
                  {/^[A-Y]$/.test(lastKey) && (
                    <Button type="button" onClick={() => setOptions([...options, { key: String.fromCharCode(lastKey.charCodeAt(0) + 1), text: '' }])} className="text-xs">
                      <Plus size={14} /> Thêm phương án
                    </Button>
                  )}
                </fieldset>
              )}
              {n === 0 && type === 'true-false' && (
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="submit" variant="primary">
            {item ? 'Lưu thay đổi' : 'Thêm vào bộ'}
          </Button>
          {onDelete && (
            <Button
              type="button"
              onClick={() => {
                onClose()
                onDelete()
              }}
              className="text-err"
            >
              <Trash2 size={15} /> Xóa câu
            </Button>
          )}
        </div>
      </form>
  )
}
