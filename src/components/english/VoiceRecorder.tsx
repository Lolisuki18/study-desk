import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { stopSpeaking } from '../../utils/speech'
import { Button } from '../ui'
import { Transcript } from './Transcript'

const MAX_SECONDS = 180

/**
 * Record yourself and listen back. The recording stays in memory and is gone when you record again or leave.
 * Give it a `key` that changes with the question. `onRecorded` is called for a recording long enough to be a real try,
 * `onText` with what the optional speech-to-text model heard.
 */
export function VoiceRecorder({ onRecorded, onText }: { onRecorded: () => void; onText?: (text: string) => void }) {
  const recorder = useRef<MediaRecorder | null>(null)
  const gone = useRef(false)
  const asking = useRef(false)
  const [seconds, setSeconds] = useState<number>()
  const [url, setUrl] = useState('')
  const [taken, setTaken] = useState<{ blob: Blob; seconds: number }>()
  const [error, setError] = useState('')
  const recording = seconds !== undefined
  const supported = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      recorder.current?.stream.getTracks().forEach((t) => t.stop())
    }
  }, [])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  useEffect(() => {
    if (!recording) return
    const from = Date.now() // not a counter: the limit must hold in a background tab too
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - from) / 1000)), 500)
    return () => clearInterval(timer)
  }, [recording])
  const stop = () => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }
  useEffect(() => {
    if ((seconds ?? 0) >= MAX_SECONDS) stop()
  }, [seconds])

  const start = async () => {
    if (asking.current) return // a second click while the browser asks for the microphone
    asking.current = true
    setError('')
    stopSpeaking() // or the sample voice ends up in the recording
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('Chưa dùng được micro. Hãy cho phép trang này dùng micro trong trình duyệt rồi thử lại.')
      return
    } finally {
      asking.current = false
    }
    const release = () => stream.getTracks().forEach((t) => t.stop())
    // the learner moved on while the browser was asking for permission
    if (gone.current) return release()
    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    const startedAt = Date.now()
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      release()
      if (gone.current) return
      setSeconds(undefined)
      const blob = new Blob(chunks, { type: rec.mimeType })
      const ms = Date.now() - startedAt
      setUrl(URL.createObjectURL(blob))
      setTaken({ blob, seconds: ms / 1000 })
      if (ms >= 2000) onRecorded()
    }
    recorder.current = rec
    rec.start()
    setUrl('')
    setSeconds(0)
  }

  if (!supported) return null
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {recording ? (
          <Button variant="primary" onClick={stop}>
            <Square size={15} /> Dừng ({seconds} giây)
          </Button>
        ) : (
          <Button onClick={() => void start()}>
            <Mic size={15} /> {url ? 'Ghi âm lại' : 'Ghi âm để nghe lại'}
          </Button>
        )}
        {url && <audio controls src={url} aria-label="Bản ghi âm của bạn" className="h-10 min-w-0 max-w-full flex-1 basis-56" />}
      </div>
      {error ? <p role="alert" className="text-xs text-err">{error}</p> : <p className="text-xs text-muted">Bản ghi chỉ nằm trên máy bạn và mất khi bạn chuyển câu hoặc rời trang.</p>}
      {url && taken && <Transcript key={url} recording={taken.blob} seconds={taken.seconds} onText={onText} />}
    </div>
  )
}
