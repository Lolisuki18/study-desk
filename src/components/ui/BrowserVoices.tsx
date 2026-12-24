import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import { useKokoro } from '../../services/tts/kokoro'
import { browserVoices, chooseBrowserVoice, currentBrowserVoice, speakEnglish } from '../../utils/speech'
import { Button, Card } from '.'

const shortName = (name: string) => name.replace(/^(Microsoft|Google) /, '').replace(/ Online \(Natural\)/, '').replace(/ - English.*$/, '')

/** Which voice of the browser reads English. Hidden while Kokoro reads instead, or when the browser has no English voice. */
export function BrowserVoices() {
  const { status } = useKokoro()
  const [, refresh] = useState(0)
  useEffect(() => {
    // the list may arrive after the page
    const synth = window.speechSynthesis
    const onChange = () => refresh((n) => n + 1)
    synth?.addEventListener?.('voiceschanged', onChange)
    return () => synth?.removeEventListener?.('voiceschanged', onChange)
  }, [])

  const accents = (['US', 'UK'] as const).map((accent) => ({ accent, voices: browserVoices(accent) })).filter((a) => a.voices.length)
  if (status === 'installed' || !accents.length) return null
  return (
    <Card className="mb-3 flex flex-wrap items-center gap-4 p-5">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <h3 className="text-sm font-semibold text-ink">Giọng của trình duyệt</h3>
        <p className="text-xs leading-relaxed text-muted">Đổi giọng là nghe thử ngay. Giọng ghi "cần mạng" gửi câu cần đọc tới hãng làm trình duyệt; lúc mất mạng, app đọc bằng giọng có sẵn trong máy.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {accents.map(({ accent, voices }) => {
          const label = accent === 'US' ? 'Mỹ' : 'Anh'
          const preview = () => speakEnglish('Hello! This is how I will read your English lessons.', { accent, rate: 1 })
          return (
            <span key={accent} className="flex items-center gap-1.5">
              <select
                aria-label={`Giọng ${label} của trình duyệt`}
                value={currentBrowserVoice(accent)}
                onChange={(e) => {
                  chooseBrowserVoice(accent, e.target.value)
                  refresh((n) => n + 1)
                  preview()
                }}
                className="min-h-10 max-w-64 cursor-pointer rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-primary"
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.name}>
                    {label}: {shortName(v.name)}
                    {v.localService ? '' : ' (cần mạng)'}
                  </option>
                ))}
              </select>
              <Button aria-label={`Nghe thử giọng ${label} của trình duyệt`} onClick={preview}>
                <Play size={15} />
              </Button>
            </span>
          )
        })}
      </div>
    </Card>
  )
}
