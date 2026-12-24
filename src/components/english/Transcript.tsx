import { useEffect, useRef, useState } from 'react'
import { Captions } from 'lucide-react'
import { CANCELLED, cancelWhisper, downloadWhisper, transcribe, useWhisper, whisperHere, whisperSupported } from '../../services/stt/whisper'
import { DOWNLOAD_TEXT } from '../../services/stt/protocol'
import { Button, ConfirmDialog, ProgressBar } from '../ui'

/**
 * Writes down a recording with the optional Whisper model. Always asks before the first download.
 * It is a transcript, not a mark: the model mishears, and it tends to "repair" words that were said wrong.
 */
export function Transcript({ recording, seconds, onText }: { recording: Blob; seconds: number; onText?: (text: string) => void }) {
  const { status, pct } = useWhisper()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState<string>()
  const [error, setError] = useState('')
  const gone = useRef(false)
  const working = useRef(false)

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      if (working.current) cancelWhisper() // nobody is waiting for the text any more
    }
  }, [])

  if (!whisperSupported()) return null

  const run = async (agreed: boolean) => {
    if (working.current) return
    working.current = true
    setBusy(true)
    setError('')
    try {
      if (!(await whisperHere())) {
        if (!agreed) return setAsking(true)
        await downloadWhisper()
      }
      const said = await transcribe(recording)
      if (gone.current) return
      setText(said)
      if (said) onText?.(said)
    } catch (e) {
      const message = (e as Error).message
      if (!gone.current && message !== CANCELLED) setError(message)
    } finally {
      working.current = false
      if (!gone.current) setBusy(false)
    }
  }

  const words = text?.split(/\s+/).filter(Boolean).length ?? 0
  const downloading = busy && status === 'downloading'
  return (
    <div className="space-y-2">
      {text === undefined && (
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy} onClick={() => void run(false)}>
            <Captions size={15} /> {!busy ? 'Chép lời bằng AI' : !downloading ? 'Đang chép lời…' : pct < 100 ? `Đang tải AI: ${pct}%` : 'Đang chuẩn bị AI…'}
          </Button>
          {busy && <Button variant="ghost" onClick={cancelWhisper}>Dừng</Button>}
        </div>
      )}
      {downloading && (
        <div role="progressbar" aria-label="Tiến độ tải AI chép lời" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <ProgressBar value={pct} />
        </div>
      )}
      {busy && !downloading && <p className="text-xs text-muted">Bài dài hoặc máy yếu có thể mất vài phút.</p>}
      {error && <p role="alert" className="text-xs text-err">Chưa chép được lời: {error}</p>}
      {text === '' && <p role="status" className="text-xs text-muted">Không nghe thấy tiếng nói trong bản ghi. Hãy kiểm tra micro rồi ghi âm lại.</p>}
      {text && (
        <div role="status" className="space-y-1.5 rounded-xl border border-line bg-surface-low p-3">
          <p className="text-xs font-semibold text-muted">
            AI nghe được · {words} từ{seconds >= 5 && ` · khoảng ${Math.round((words / seconds) * 60)} từ/phút`}
          </p>
          <p lang="en" className="text-sm leading-relaxed text-ink">{text}</p>
          <p className="text-xs text-muted">Đây chỉ là bản chép lời, không phải điểm. AI có thể nghe sai và tự sửa từ bạn phát âm chưa đúng.</p>
        </div>
      )}
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={() => void run(true)}
        title="Dùng AI để chép lời bạn nói?"
        description={`Bạn cần tải AI Whisper một lần (${DOWNLOAD_TEXT}, nên dùng Wi-Fi). Sau đó AI chạy ngay trên máy bạn, bản ghi âm không gửi đi đâu.\n\nAI chỉ chép lại tiếng Anh bạn nói, có thể nghe sai và không chấm điểm. Không tải thì bạn vẫn ghi âm và nghe lại như bình thường.`}
        confirmText="Đồng ý, tải và dùng"
        cancelText="Không, để sau"
      />
    </div>
  )
}
