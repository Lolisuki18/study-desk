import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Pencil, Plus, Trash2, Volume2 } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { deleteWord, getMyWords, type MyWord } from '../../services/english/myWords'
import { isMastered } from '../../services/review/srs'
import { MY_WORDS_ID, useCustomCollections } from '../../services/storage/customCollections'
import { speakEnglish } from '../../utils/speech'
import { Button, Card, ConfirmDialog, useToast } from '../ui'
import type { WordDraft } from './WordDialog'

/** The learner's word book: list, edit, delete, and the way to its flashcards. */
export function MyWords({ onEdit }: { onEdit: (d: WordDraft) => void }) {
  const { get } = useProgress()
  const { toast } = useToast()
  const { customCollections } = useCustomCollections()
  const words = useMemo(getMyWords, [customCollections])
  const [toDelete, setToDelete] = useState<MyWord | null>(null)
  const icon = 'flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 basis-60 text-sm text-muted">Bôi đen một từ trong bài đọc, bài mẫu hay đề nói rồi bấm "Lưu từ". Từ đã lưu có lịch ôn như mọi thẻ khác.</p>
        <Button onClick={() => onEdit({ term: '' })}>
          <Plus size={15} /> Thêm từ
        </Button>
        {words.length > 0 && (
          <Link to={`/flashcards/${MY_WORDS_ID}`} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white dark:text-indigo-950">
            <Layers size={15} /> Học {words.length} từ
          </Link>
        )}
      </div>
      {words.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted">Sổ từ còn trống.</Card>
      ) : (
        <Card className="divide-y divide-line">
          {words.map((w) => (
            <div key={w.id} className="flex items-center gap-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-ink">
                  {w.content.term}
                  {isMastered(get(MY_WORDS_ID, w.id)) && <span className="ml-2 text-xs font-semibold text-ok">Đã thuộc</span>}
                </div>
                <div className="text-sm text-ink">{w.content.meaning}</div>
                {w.content.example && <div className="mt-0.5 text-xs italic text-muted">{w.content.example}</div>}
              </div>
              <button type="button" className={icon} aria-label={`Nghe ${w.content.term}`} onClick={() => speakEnglish(w.content.term, { accent: 'UK' })}>
                <Volume2 size={16} />
              </button>
              <button type="button" className={icon} aria-label={`Sửa ${w.content.term}`} onClick={() => onEdit({ term: w.content.term, editId: w.id })}>
                <Pencil size={16} />
              </button>
              <button type="button" className={icon} aria-label={`Xoá ${w.content.term}`} onClick={() => setToDelete(w)}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </Card>
      )}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete && !deleteWord(toDelete.id)) toast.error('Trình duyệt không cho lưu thay đổi nên chưa xoá được.')
        }}
        title="Xoá từ này?"
        description={`"${toDelete?.content.term}" sẽ bị xoá khỏi sổ từ và không còn trong lịch ôn.`}
        confirmText="Xoá"
        cancelText="Giữ lại"
        tone="danger"
      />
    </div>
  )
}
