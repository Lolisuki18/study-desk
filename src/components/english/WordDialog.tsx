import { useState } from 'react'
import { lookupWord } from '../../services/english/dictionary'
import { deleteWord, getMyWords, saveWord, wordId } from '../../services/english/myWords'
import { Button, Modal, useToast } from '../ui'

export interface WordDraft {
  term: string
  example?: string
  /** the saved word being edited */
  editId?: string
}

/** Add or edit a word of the learner's word book. The meaning is theirs to write; the dictionary (built-in entries and the English decks) fills it in when it knows the word. */
export function WordDialog({ draft, onClose }: { draft: WordDraft; onClose: () => void }) {
  const { toast } = useToast()
  const [entry] = useState(() => (draft.editId ? null : lookupWord(draft.term)))
  const [saved] = useState(() => {
    const words = getMyWords()
    const byId = (id: string) => words.find((w) => w.id === id)?.content
    return byId(draft.editId ?? wordId(draft.term)) ?? (entry ? byId(wordId(entry.word)) : undefined)
  })
  const known = saved ? null : entry
  const [term, setTerm] = useState(saved?.term ?? known?.word ?? draft.term)
  const [meaning, setMeaning] = useState(saved?.meaning ?? known?.meaningVi ?? '')
  const [example, setExample] = useState(saved?.example || draft.example || known?.examples[0] || '')
  const [error, setError] = useState('')
  const field = 'mt-1 w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary'

  const save = () => {
    // the dictionary's details belong to the word it found, not to another one typed over it
    const details = known && wordId(known.word) === wordId(term) ? { pronunciation: known.ipa || undefined, partOfSpeech: known.pos || undefined, collocations: known.collocations, synonyms: known.synonyms } : {}
    const { ok, replaced } = saveWord({ ...saved, ...details, term: term.trim(), meaning: meaning.trim(), example: example.trim() || undefined })
    if (!ok) return setError('Bộ nhớ của trình duyệt đã đầy hoặc đang bị chặn nên không lưu được từ này.')
    if (draft.editId && draft.editId !== wordId(term)) deleteWord(draft.editId)
    toast.success(`${replaced || draft.editId ? 'Đã cập nhật' : 'Đã lưu'} "${term.trim()}" trong sổ từ.`)
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={saved ? 'Sửa từ trong sổ' : 'Lưu vào sổ từ'} className="max-h-[90vh] overflow-y-auto">
      <form
        className="space-y-4 text-sm font-semibold text-ink"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label className="block">
          Từ hoặc cụm từ
          <input value={term} onChange={(e) => setTerm(e.target.value)} autoFocus={!draft.term} className={field} />
          {draft.term && !draft.editId && wordId(term) !== wordId(draft.term) && <span className="mt-1 block text-xs font-normal text-muted">Đây là từ gốc của "{draft.term}". Bạn có thể sửa lại nếu muốn lưu nguyên dạng.</span>}
        </label>
        <label className="block">
          Nghĩa
          <input value={meaning} onChange={(e) => setMeaning(e.target.value)} autoFocus={!!draft.term} placeholder="Nghĩa tiếng Việt trong câu này" className={field} />
        </label>
        <label className="block">
          Câu ví dụ (không bắt buộc)
          <textarea value={example} onChange={(e) => setExample(e.target.value)} rows={3} className={field} />
        </label>
        {error && <p role="alert" className="text-xs font-normal text-err">{error}</p>}
        <Button type="submit" variant="primary" disabled={!wordId(term) || !meaning.trim()}>
          Lưu từ
        </Button>
      </form>
    </Modal>
  )
}
