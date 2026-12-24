import { useEffect, useState, type ReactNode } from 'react'
import { AudioLines, Download } from 'lucide-react'
import { checkPartial, declineKokoro, downloadKokoro, kokoroDeclined, kokoroReady, kokoroStatus, kokoroSupported, pauseKokoro, useKokoro, warmUpKokoro } from '../../services/tts/kokoro'
import { MODEL_BYTES, NOT_OPENED } from '../../services/tts/protocol'
import { formatBytes } from '../../services/storage/persistence'
import { Button, Card, ProgressBar } from '../ui'

/**
 * Loads the Kokoro voice before showing `children`, so the first recording already uses it. When it is not on this device it
 * asks before downloading, once: a learner who says no goes straight in from then on, as does a device that cannot run it.
 */
export function VoiceGate({ children }: { children: ReactNode }) {
  const { status, pct, error } = useKokoro()
  const [open, setOpen] = useState(kokoroReady)
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    const prepare = async () => {
      if (kokoroReady()) return
      if (!(await kokoroSupported())) return setOpen(true)
      await warmUpKokoro()
      // still 'installed' but not ready: the model cannot start here, so do not keep the learner waiting
      if (kokoroReady() || kokoroStatus() === 'installed') return setOpen(true)
      if (kokoroStatus() === 'none' && kokoroDeclined()) return setOpen(true)
      await checkPartial()
      setAsking(true)
    }
    void prepare()
  }, [])
  // also covers a download that was started somewhere else
  useEffect(() => {
    if (status === 'installed' && kokoroReady()) setOpen(true)
  }, [status])

  if (open) return children

  const downloading = status === 'downloading'
  const stopped = status === 'none' && (pct > 0 || !!error)
  const complete = stopped && pct === 100
  const question = asking && status === 'none' && !stopped
  return (
    <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <AudioLines size={28} className={stopped || question ? '' : 'animate-pulse'} />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-semibold text-ink">{question ? 'Tải giọng đọc AI cho phòng Nghe?' : complete ? 'Chưa mở được giọng đọc AI' : stopped ? 'Chưa tải xong giọng đọc AI' : downloading ? 'Đang tải tài nguyên cho phòng Nghe' : 'Đang mở giọng đọc AI…'}</h2>
        <p className="text-sm leading-relaxed text-muted">
          {question
            ? `Giọng AI Kokoro đọc tự nhiên và không cần mạng khi học. Cần tải một lần khoảng ${formatBytes(MODEL_BYTES)}, nên dùng Wi-Fi; sau đó giọng chạy ngay trên máy bạn. Không tải thì bạn vẫn học bình thường bằng giọng trình duyệt, đổi ý lúc nào thì tải ở Cài đặt.`
            : status === 'installed'
            ? 'Giọng đọc đã có trên máy, chỉ mất vài giây.'
            : complete
              ? NOT_OPENED
              : `Lần đầu cần tải giọng AI Kokoro khoảng ${formatBytes(MODEL_BYTES)}. Những lần sau vào học ngay, không phải tải lại.`}
        </p>
      </div>
      {(downloading || stopped) && !complete && (
        <div className="w-full space-y-1.5">
          <div role="progressbar" aria-label="Tiến độ tải giọng đọc" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <ProgressBar value={pct} />
          </div>
          <p className="text-xs text-muted">{stopped ? `Đã giữ lại ${pct}%.` : pct < 100 ? `Đã tải ${pct}%` : 'Đang chuẩn bị giọng đọc…'}</p>
        </div>
      )}
      {error && !complete && (
        <p role="status" className="text-xs text-err">
          Chưa tải được: {error}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {question && (
          <Button variant="primary" onClick={() => void downloadKokoro()}>
            <Download size={15} /> Đồng ý, tải về
          </Button>
        )}
        {stopped && (
          <Button variant="primary" onClick={() => void downloadKokoro()}>
            <Download size={15} /> {complete ? 'Mở lại' : pct > 0 ? 'Tải tiếp' : 'Thử lại'}
          </Button>
        )}
        {downloading && pct < 100 && <Button onClick={() => void pauseKokoro()}>Tạm dừng</Button>}
        <Button
          variant="ghost"
          onClick={() => {
            if (question) declineKokoro()
            setOpen(true)
          }}
        >
          {question ? 'Không, dùng giọng trình duyệt' : 'Vào học bằng giọng trình duyệt'}
        </Button>
      </div>
    </Card>
  )
}
