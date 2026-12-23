import { useEffect, useState } from 'react'
import { AudioLines, Download, Play, Trash2 } from 'lucide-react'
import { checkPartial, chooseVoice, chosenVoice, downloadKokoro, kokoroSupported, pauseKokoro, removeKokoro, useKokoro, warmUpKokoro } from '../../services/tts/kokoro'
import { MODEL_BYTES, VOICES, type VoiceId } from '../../services/tts/protocol'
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
  const [voices, setVoices] = useState(() => ({ US: chosenVoice('US'), UK: chosenVoice('UK') }))
  const partial = status === 'none' && pct > 0

  useEffect(() => {
    void kokoroSupported().then(setSupported)
    void warmUpKokoro()
    void checkPartial()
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

  const pick = (accent: 'US' | 'UK', id: VoiceId) => {
    chooseVoice(accent, id)
    setVoices((v) => ({ ...v, [accent]: id }))
    void preview(accent)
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
            ? 'Tiếng Anh được đọc bằng giọng Kokoro dưới đây; đổi giọng là nghe thử ngay. Tiếng Việt vẫn dùng giọng của trình duyệt.'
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
        {partial && <p className="text-xs text-muted">Đã có sẵn {pct}% từ lần tải trước.</p>}
        {error && <p className="text-xs text-err">Chưa tải được: {error}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {status === 'none' && supported && (
          <Button variant="primary" onClick={() => void download()}>
            <Download size={15} /> {partial ? 'Tải tiếp' : error ? 'Thử lại' : 'Tải giọng đọc'}
          </Button>
        )}
        {partial && (
          <Button variant="ghost" onClick={() => void removeKokoro()}>
            Xoá phần đã tải
          </Button>
        )}
        {status === 'none' && suggestion && (
          <Button variant="ghost" onClick={dismiss}>
            Để sau
          </Button>
        )}
        {status === 'downloading' && <Button onClick={() => void pauseKokoro()}>Tạm dừng</Button>}
        {status === 'installed' && (
          <>
            {(['US', 'UK'] as const).map((accent) => (
              <span key={accent} className="flex items-center gap-1.5">
                <select
                  aria-label={accent === 'US' ? 'Giọng Mỹ' : 'Giọng Anh'}
                  value={voices[accent]}
                  onChange={(e) => pick(accent, e.target.value as VoiceId)}
                  className="cursor-pointer rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-primary"
                >
                  {VOICES.filter((v) => v.accent === accent).map((v) => (
                    <option key={v.id} value={v.id}>
                      {accent === 'US' ? 'Mỹ' : 'Anh'}: {v.name} ({v.gender})
                    </option>
                  ))}
                </select>
                <Button disabled={preparing} aria-label={accent === 'US' ? 'Nghe thử giọng Mỹ' : 'Nghe thử giọng Anh'} onClick={() => void preview(accent)}>
                  <Play size={15} />
                </Button>
              </span>
            ))}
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
