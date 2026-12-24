import { useEffect, useRef, useState } from 'react'
import { Copy } from 'lucide-react'
import { reviewPrompt, type ReviewKind } from '../../services/english/englishFiles'
import { getIeltsTargetBand } from '../../services/english/ielts'
import { Button, Modal, useToast } from '../ui'

/**
 * Copies the task and the learner's answer for an AI service the learner uses on their own. The app has no AI and sends nothing,
 * and the wording must keep saying so. Without `answer` (speaking) the learner types what they said;
 * `heard` is what the speech-to-text model made of the recording, and never replaces typed words.
 * Give it a `key` that changes with the question.
 */
export function AskAiReview({ kind, task, answer, heard }: { kind: ReviewKind; task: string; answer?: string; heard?: string }) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [said, setSaid] = useState('')
  const filled = useRef('')
  useEffect(() => {
    if (!heard) return
    const before = filled.current
    filled.current = heard
    setSaid((s) => (!s.trim() || s === before ? heard : s))
  }, [heard])
  const band = getIeltsTargetBand()
  const text = (answer ?? said).trim()
  const prompt = reviewPrompt(kind, task, text, band)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      toast.success('Đã sao chép. Giờ bạn mở ChatGPT, Claude hoặc AI bạn dùng rồi dán vào.')
    } catch {
      toast.error('Trình duyệt không cho sao chép tự động. Hãy mở "Xem nội dung sẽ sao chép" và chép tay.')
    }
  }

  return (
    <div className="space-y-1">
      <Button disabled={answer !== undefined && !text} onClick={() => setOpen(true)}>
        <Copy size={15} /> Sao chép bài để hỏi AI bên ngoài
      </Button>
      <p className="text-xs text-muted">Study Hub không có AI chấm bài. Bạn tự dán bài vào ChatGPT, Claude hoặc AI bạn dùng.</p>
      <Modal open={open} onClose={() => setOpen(false)} title="Sao chép bài để hỏi AI bên ngoài" className="max-h-[90vh] overflow-y-auto">
        <div className="space-y-4 text-sm text-ink">
          <div className="space-y-1 rounded-xl border border-line bg-surface-low p-3 leading-relaxed">
            <p className="font-bold">Study Hub không chấm bài và không gửi bài của bạn đi đâu.</p>
            <p>Nút bên dưới chỉ sao chép đề, bài làm và yêu cầu nhận xét. Bạn cần tài khoản riêng ở dịch vụ AI mình chọn, và nhận xét nằm bên đó, không quay về đây.</p>
          </div>
          {answer === undefined && (
            <label className="block">
              {heard && said === heard ? 'Bản AI chép từ ghi âm của bạn, hãy đọc lại và sửa chỗ nghe sai' : 'Gõ hoặc dán lại những gì bạn đã nói (bằng tiếng Anh)'}
              <textarea
                value={said}
                onChange={(e) => setSaid(e.target.value)}
                rows={6}
                className="mt-1 w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none focus:border-primary"
              />
              <span className="text-xs text-muted">AI chỉ đọc được chữ nên không nhận xét được phát âm. Phần gõ ở đây mất khi bạn chuyển câu hoặc rời trang.</span>
            </label>
          )}
          <ol className="list-decimal space-y-1 pl-5">
            <li>Bấm "Sao chép".</li>
            <li>Mở ChatGPT, Claude hoặc AI bạn dùng.</li>
            <li>Dán vào khung chat rồi gửi.</li>
          </ol>
          <Button variant="primary" disabled={!text} onClick={() => void copy()}>
            <Copy size={15} /> Sao chép
          </Button>
          {text && (
            <details>
              <summary className="cursor-pointer text-primary">Xem nội dung sẽ sao chép</summary>
              <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line p-3 font-sans text-xs">{prompt}</pre>
            </details>
          )}
          <p className="text-xs text-muted">
            Mục tiêu Band {band} được ghi kèm, đổi được ở đầu trang IELTS & Tiếng Anh. AI có thể nhận xét sai, và điểm AI đưa ra không phải điểm IELTS chính thức.
          </p>
        </div>
      </Modal>
    </div>
  )
}
