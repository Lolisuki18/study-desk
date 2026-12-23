import { addLesson, deleteLesson, lessonSize, parseLesson, useLessons, type ListeningLesson } from '../../services/english/listeningLessons'
import { REVIEW_ID, reviewLesson, useDueListening } from '../../services/english/listeningReview'
import { useToast } from '../ui'
import { JsonBar } from './JsonBar'

/** Choose a listening lesson, or add one from a JSON file. `onChange` gets undefined for the built-in lesson. */
export function LessonBar({ lesson, onChange }: { lesson?: ListeningLesson; onChange: (l?: ListeningLesson) => void }) {
  const lessons = useLessons()
  const due = useDueListening()
  const { toast } = useToast()
  const reviewing = lesson?.id === REVIEW_ID

  return (
    <JsonBar
      kind="listening"
      selectedTitle={reviewing ? undefined : lesson?.title}
      onJson={(raw) => {
        const { lesson: added, errors } = parseLesson(raw)
        if (!added) return errors
        const { ok, replaced } = addLesson(added)
        if (!ok) return ['Bộ nhớ của trình duyệt đã đầy hoặc đang bị chặn nên không lưu được bài này.']
        onChange(added)
        toast.success(`${replaced ? 'Đã cập nhật' : 'Đã thêm'} bài nghe "${added.title}" (${lessonSize(added)} câu).`)
        return []
      }}
      onDelete={() => {
        if (lesson && deleteLesson(lesson.id)) onChange(undefined)
      }}
    >
      <label className="flex min-w-0 flex-1 basis-60 items-center gap-2 text-sm font-semibold text-ink">
        <span className="shrink-0">Bài nghe</span>
        <select
          value={lesson?.id ?? ''}
          onChange={(e) => onChange(e.target.value === REVIEW_ID ? reviewLesson() : lessons.find((l) => l.id === e.target.value))}
          className="min-w-0 flex-1 cursor-pointer rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none focus:border-primary"
        >
          <option value="">Bài có sẵn</option>
          {(due > 0 || reviewing) && <option value={REVIEW_ID}>Ôn câu nghe sai ({due} câu đến hạn)</option>}
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </label>
    </JsonBar>
  )
}
