import { useState } from 'react'
import { collections, refreshDataCollections } from '../../data'
import { addCustomCollection, getCustomCollections } from '../../services/storage/customCollections'
import { loadSettings, saveSettings } from '../../services/storage/settings'
import type { Collection } from '../../types'
import { subjectsOf } from '../../utils'
import { Button, Modal, useToast } from '.'

/** Rename an uploaded deck or move it to another subject. Its id stays, so the progress stays. */
export function DeckEditDialog({ deck, onClose }: { deck: Collection; onClose: () => void }) {
  const { toast } = useToast()
  const [title, setTitle] = useState(deck.title)
  const [subject, setSubject] = useState(deck.subject)
  const [errors, setErrors] = useState<string[]>([])
  const box = 'mt-1 w-full min-h-11 rounded-xl border border-line bg-card px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary'

  const save = () => {
    const next = { title: title.trim(), subject: subject.trim() }
    if (!next.title || !next.subject) return setErrors(['Hãy điền cả tên bộ và môn học.'])
    // read again: another tab may have changed the deck meanwhile
    const now = getCustomCollections().find((c) => c.id === deck.id)
    if (!now) return setErrors(['Bộ này không còn nữa. Có thể bộ đã bị xóa ở tab khác.'])
    const res = addCustomCollection({ ...now, ...next })
    if (!res.ok) return setErrors(res.errors)
    refreshDataCollections()
    // the exam date belongs to the subject: it moves along when this was the only deck of the old one
    const settings = loadSettings()
    const { [now.subject]: date, ...dates } = settings.examDates
    if (date && !dates[next.subject] && !collections.some((c) => c.subject === now.subject)) saveSettings({ ...settings, examDates: { ...dates, [next.subject]: date } })
    toast.success('Đã lưu. Tiến độ học được giữ nguyên.')
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Sửa tên và môn của bộ">
      <form
        className="space-y-4 text-sm font-semibold text-ink"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label className="block">
          Tên bộ
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={box} />
        </label>
        <label className="block">
          Môn học
          <input value={subject} onChange={(e) => setSubject(e.target.value)} list="deck-subjects" className={box} />
        </label>
        <datalist id="deck-subjects">
          {subjectsOf(collections).map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <p className="text-xs font-normal text-muted">Các bộ ghi cùng tên môn được xếp chung một nhóm và thi thử chung.</p>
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
