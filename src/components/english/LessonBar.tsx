import { useRef, useState } from 'react'
import { FileJson, Trash2, Upload } from 'lucide-react'
import { SAMPLE_LESSON, addLesson, deleteLesson, lessonSize, parseLesson, useLessons, type ListeningLesson } from '../../services/english/listeningLessons'
import { downloadJsonFile } from '../../services/templates/examples'
import { Button, Card, ConfirmDialog, useToast } from '../ui'

/** Choose a listening lesson, or add one from a JSON file. `onChange` gets undefined for the built-in lesson. */
export function LessonBar({ lesson, onChange }: { lesson?: ListeningLesson; onChange: (l?: ListeningLesson) => void }) {
  const lessons = useLessons()
  const { toast } = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)

  const upload = async (f?: File) => {
    if (!f) return
    if (file.current) file.current.value = '' // lets the same file be chosen again after a fix
    let raw: unknown
    try {
      raw = JSON.parse(await f.text())
    } catch (e) {
      return setErrors([`File không phải JSON hợp lệ: ${(e as Error).message}`])
    }
    const res = parseLesson(raw)
    if (!res.lesson) return setErrors(res.errors)
    const added = res.lesson
    const { ok, replaced } = addLesson(added)
    if (!ok) return setErrors(['Bộ nhớ của trình duyệt đã đầy hoặc đang bị chặn nên không lưu được bài này.'])
    setErrors([])
    onChange(added)
    toast.success(`${replaced ? 'Đã cập nhật' : 'Đã thêm'} bài nghe "${added.title}" (${lessonSize(added)} câu).`)
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 flex-1 basis-60 items-center gap-2 text-sm font-semibold text-ink">
          <span className="shrink-0">Bài nghe</span>
          <select
            value={lesson?.id ?? ''}
            onChange={(e) => onChange(lessons.find((l) => l.id === e.target.value))}
            className="min-w-0 flex-1 cursor-pointer rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none focus:border-primary"
          >
            <option value="">Bài có sẵn</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </label>
        {lesson && (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} /> Xoá bài
          </Button>
        )}
        <Button variant="ghost" onClick={() => downloadJsonFile('mau-bai-nghe.json', SAMPLE_LESSON)}>
          <FileJson size={15} /> Tải file mẫu
        </Button>
        <Button variant="primary" onClick={() => file.current?.click()}>
          <Upload size={15} /> Tải lên JSON
        </Button>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label="File bài nghe" onChange={(e) => void upload(e.target.files?.[0])} />
      </div>
      {errors.length > 0 && (
        <div role="status" className="text-xs leading-relaxed text-err">
          <b>Chưa thêm được bài nghe:</b>
          <ul className="list-disc pl-5">
            {errors.slice(0, 8).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          {errors.length > 8 && <p>Và {errors.length - 8} lỗi khác.</p>}
        </div>
      )}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (lesson && deleteLesson(lesson.id)) onChange(undefined)
        }}
        title="Xoá bài nghe này?"
        description={`Bài "${lesson?.title}" sẽ bị xoá khỏi trình duyệt. Muốn dùng lại, bạn phải tải file JSON lên lần nữa.`}
        confirmText="Xoá"
        cancelText="Giữ lại"
        tone="danger"
      />
    </Card>
  )
}
