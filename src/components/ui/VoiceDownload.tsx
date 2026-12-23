import { useEffect, useState } from 'react'
import { AudioLines, Download, Play, Trash2 } from 'lucide-react'
import { downloadKokoro, kokoroSupported, removeKokoro, useKokoro, warmUpKokoro } from '../../services/tts/kokoro'
import { MODEL_BYTES } from '../../services/tts/protocol'
import { formatBytes } from '../../services/storage/persistence'
import { speakEnglish } from '../../utils/speech'
import { Button, Card, ConfirmDialog, ProgressBar, useToast } from '.'

const DISMISSED = 'psh.kokoro.dismissed'
const SAMPLE = 'Hello! This is how I will read your English lessons.'
const wasDismissed = () => {
  try {
    return localStorage.getItem(DISMISSED) === '1'
  } catch {
    return false
  }
}

/** Offers the Kokoro voice. As a `suggestion` it disappears once installed, dismissed or impossible; in Settings it always shows. */
export function VoiceDownload({ suggestion = false }: { suggestion?: boolean }) {
  const { status, pct, error } = useKokoro()
  const { toast } = useToast()
  const [supported, setSupported] = useState<boolean>()
  const [dismissed, setDismissed] = useState(wasDismissed)
  const [preparing, setPreparing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  useEffect(() => {
    void kokoroSupported().then(setSupported)
    void warmUpKokoro()
  }, [])

  if (suggestion && (status === 'installed' || !supported || (dismissed && status === 'none'))) return null

  const download = async () => {
    if (await downloadKokoro()) toast.success('Đã tải xong giọng đọc AI. Từ giờ tiếng Anh sẽ được đọc bằng giọng này.')
  }
  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED, '1')
    } catch {
      /* ignore */
    }
    setDismissed(true)
  }
  const preview = async (accent: 'US' | 'UK') => {
    setPreparing(true)
    await warmUpKokoro()
    setPreparing(false)
    speakEnglish(SAMPLE, { accent, rate: 1 })
  }

  return (
    <Card className="flex flex-wrap items-center gap-4 p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <AudioLines size={20} />
      </div>
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <h2 className="text-sm font-semibold text-ink">{status === 'installed' ? 'Giọng đọc AI Kokoro đang bật' : 'Muốn giọng đọc tiếng Anh tự nhiên hơn?'}</h2>
        <p className="text-xs leading-relaxed text-muted">
          {status === 'installed'
            ? 'Tiếng Anh được đọc bằng giọng Kokoro (Mỹ và Anh). Tiếng Việt vẫn dùng giọng của trình duyệt.'
            : supported === false
              ? 'Trình duyệt hoặc máy này không có WebGPU nên chưa dùng được giọng Kokoro. Hãy thử Chrome hoặc Edge bản mới trên máy tính.'
              : `Tải giọng AI Kokoro (khoảng ${formatBytes(MODEL_BYTES)}, chỉ một lần, nên dùng Wi-Fi). Giọng chạy ngay trên máy bạn, văn bản không gửi đi đâu.`}
        </p>
        {status === 'downloading' && (
          <div role="progressbar" aria-label="Tiến độ tải giọng đọc" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="space-y-1 pt-1">
            <ProgressBar value={pct} />
            <p className="text-xs text-muted">{pct < 100 ? `Đang tải ${pct}%. Bạn cứ học tiếp, đừng đóng trang.` : 'Đang chuẩn bị giọng đọc…'}</p>
          </div>
        )}
        {error && <p className="text-xs text-err">Chưa tải được: {error}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {status === 'none' && supported && (
          <Button variant="primary" onClick={() => void download()}>
            <Download size={15} /> {error ? 'Thử lại' : 'Tải giọng đọc'}
          </Button>
        )}
        {status === 'none' && suggestion && (
          <Button variant="ghost" onClick={dismiss}>
            Để sau
          </Button>
        )}
        {status === 'downloading' && <Button onClick={() => void removeKokoro()}>Huỷ tải</Button>}
        {status === 'installed' && (
          <>
            <Button disabled={preparing} onClick={() => void preview('US')}>
              <Play size={15} /> Giọng Mỹ
            </Button>
            <Button disabled={preparing} onClick={() => void preview('UK')}>
              <Play size={15} /> Giọng Anh
            </Button>
            <Button variant="ghost" onClick={() => setConfirmRemove(true)}>
              <Trash2 size={15} /> Xoá
            </Button>
          </>
        )}
      </div>
      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => void removeKokoro()}
        title="Xoá giọng đọc AI?"
        description={`App sẽ quay về giọng của trình duyệt. Muốn dùng lại, bạn phải tải lại khoảng ${formatBytes(MODEL_BYTES)}.`}
        confirmText="Xoá"
        cancelText="Giữ lại"
        tone="danger"
      />
    </Card>
  )
}
