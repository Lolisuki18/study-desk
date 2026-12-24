import { useRef, useState } from 'react'
import { Copy, FileJson, Sparkles, Trash2, Upload } from 'lucide-react'
import { KIND_NAME, SAMPLES, aiPrompt, parseJsonText, type FileKind } from '../../services/english/englishFiles'
import { getIeltsTargetBand } from '../../services/english/ielts'
import { downloadJsonFile } from '../../services/templates/examples'
import { Button, Card, ConfirmDialog, Modal, useToast } from '../ui'

function Errors({ kind, errors }: { kind: FileKind; errors: string[] }) {
  if (!errors.length) return null
  return (
    <div role="status" className="text-xs leading-relaxed text-err">
      <b>Chưa thêm được {KIND_NAME[kind]}:</b>
      <ul className="list-disc pl-5">
        {errors.slice(0, 8).map((e, i) => (
          <li key={i}>{e}</li>
        ))}
      </ul>
      {errors.length > 8 && <p>Và {errors.length - 8} lỗi khác.</p>}
    </div>
  )
}

/** The bar is at the foot of the room and the exercise at its top. Later, because a closing dialog gives the focus back to the bar. */
const showExercise = () => setTimeout(() => globalThis.window?.scrollTo({ top: 0 })) // no window left when a test ends first

/** Add an exercise from a JSON file or from an AI answer. `onJson` saves it and returns the problems found. */
export function JsonBar({
  kind,
  selectedTitle,
  onJson,
  onDelete,
}: {
  kind: FileKind
  /** title of the uploaded exercise on screen: it can be deleted */
  selectedTitle?: string
  onJson: (raw: unknown) => string[]
  onDelete: () => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const name = KIND_NAME[kind]

  const read = (text: string): string[] => {
    let raw: unknown
    try {
      raw = parseJsonText(text)
    } catch (e) {
      return [`Nội dung không phải JSON hợp lệ: ${(e as Error).message}`]
    }
    const problems = onJson(raw)
    if (!problems.length) showExercise()
    return problems
  }
  const upload = async (f?: File) => {
    if (!f) return
    if (file.current) file.current.value = '' // lets the same file be chosen again after a fix
    setErrors(read(await f.text()))
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 basis-60 text-sm text-muted">Thêm {name} của bạn bằng file JSON, hoặc nhờ AI soạn.</span>
        {selectedTitle && (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} /> Xoá bài
          </Button>
        )}
        <Button variant="ghost" onClick={() => downloadJsonFile(`mau-${kind}.json`, SAMPLES[kind])}>
          <FileJson size={15} /> Tải file mẫu
        </Button>
        <Button onClick={() => setAiOpen(true)}>
          <Sparkles size={15} /> Tạo bằng AI
        </Button>
        <Button variant="primary" onClick={() => file.current?.click()}>
          <Upload size={15} /> Tải lên JSON
        </Button>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label={`File ${name}`} onChange={(e) => void upload(e.target.files?.[0])} />
      </div>
      <Errors kind={kind} errors={errors} />
      {aiOpen && <AiDialog kind={kind} read={read} onClose={() => setAiOpen(false)} />}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          onDelete()
          showExercise()
        }}
        title={`Xoá ${name} này?`}
        description={`"${selectedTitle}" sẽ bị xoá khỏi trình duyệt. Muốn dùng lại, bạn phải tải file JSON lên lần nữa.`}
        confirmText="Xoá"
        cancelText="Giữ lại"
        tone="danger"
      />
    </Card>
  )
}

/** The app itself never talks to an AI service: the learner carries the prompt there and the answer back. */
function AiDialog({ kind, read, onClose }: { kind: FileKind; read: (text: string) => string[]; onClose: () => void }) {
  const { toast } = useToast()
  const band = getIeltsTargetBand()
  const [topic, setTopic] = useState('')
  const [answer, setAnswer] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const field = 'mt-1 w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none focus:border-primary'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(aiPrompt(kind, topic, band))
      toast.success('Đã sao chép. Dán vào ChatGPT, Claude hoặc AI bạn dùng.')
    } catch {
      toast.error('Trình duyệt không cho sao chép tự động.')
    }
  }
  const add = () => {
    const problems = read(answer)
    if (problems.length) setErrors(problems)
    else onClose()
  }

  return (
    <Modal open onClose={onClose} title={`Nhờ AI soạn ${KIND_NAME[kind]}`} className="max-h-[90vh] overflow-y-auto">
      <div className="space-y-5 text-sm text-ink">
        <div>
          <label>
            <b>1.</b> Chủ đề (không bắt buộc)
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ví dụ: du lịch, môi trường" className={field} />
          </label>
          <p className="mt-1 text-xs text-muted">Độ khó theo mục tiêu Band {band} của bạn, đổi được ở đầu trang IELTS & Tiếng Anh.</p>
          <Button variant="primary" className="mt-2" onClick={() => void copy()}>
            <Copy size={15} /> Sao chép prompt
          </Button>
        </div>
        <div>
          <label>
            <b>2.</b> Dán prompt vào ChatGPT hoặc Claude, rồi dán câu trả lời vào đây
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={7} placeholder='{ "title": … }' className={`${field} font-mono text-xs`} />
          </label>
          <Errors kind={kind} errors={errors} />
          <Button variant="primary" className="mt-2" disabled={!answer.trim()} onClick={add}>
            Thêm {KIND_NAME[kind]}
          </Button>
        </div>
        <p className="text-xs text-muted">AI có thể ra sai đáp án. Ứng dụng chỉ kiểm tra cấu trúc, không kiểm tra nội dung đúng hay sai.</p>
      </div>
    </Modal>
  )
}
