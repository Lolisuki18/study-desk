import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Mic, Volume2 } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { toCueCard, toPart1, toPart3, useTasks, type SpeakingTask } from '../../services/english/englishTasks'
import { SPEAKING_PART1_TOPICS, SPEAKING_PART2_CUE_CARDS } from '../../services/english/speakingLab'
import { SPEAKING_PART3_TOPICS } from '../../services/english/speakingMore'
import { buildSpeakingTest, PREP_SECONDS } from '../../services/english/speakingTest'
import { badgeStore } from '../../services/badges'
import { speakEnglish, stopSpeaking } from '../../utils/speech'
import { useCountdown } from '../../utils/useCountdown'
import { useWakeLock } from '../../utils/useWakeLock'
import { fmtTime } from '../quiz/quizParts'
import { Button, Card, ConfirmDialog } from '../ui'
import DaySummary from '../ui/DaySummary'
import { AskAiReview } from './AskAiReview'
import { Transcript } from './Transcript'

interface Clip {
  url: string
  blob: Blob
  seconds: number
}
type Phase = 'intro' | 'asking' | 'prep' | 'answering' | 'done'

const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

/** The three speaking parts in a row: the voice asks, the clock runs, every answer is recorded. Nothing is marked. */
export function IeltsSpeakingTest({ onExit }: { onExit: () => void }) {
  const { record, activity } = useProgress()
  const tasks = useTasks()
  const [questions] = useState(() => {
    const own = tasks.filter((t): t is SpeakingTask => t.skill === 'speaking')
    return buildSpeakingTest(
      [...SPEAKING_PART1_TOPICS, ...own.filter((t) => t.part1.length).map(toPart1)],
      [...SPEAKING_PART2_CUE_CARDS, ...own.filter((t): t is SpeakingTask & { part2: object } => !!t.part2).map(toCueCard)],
      [...SPEAKING_PART3_TOPICS, ...own.filter((t) => t.part3.length).map(toPart3)],
      activity,
    )
  })
  const [phase, setPhase] = useState<Phase>('intro')
  const [idx, setIdx] = useState(0)
  const [shown, setShown] = useState(false)
  const [notes, setNotes] = useState('')
  const [clips, setClips] = useState<Record<number, Clip>>({})
  const [answered, setAnswered] = useState<number[]>([])
  const [heard, setHeard] = useState<Record<number, string>>({})
  const [open, setOpen] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [badgesBefore] = useState(badgeStore.get)

  const stream = useRef<MediaStream | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const startedAt = useRef(0)
  const gone = useRef(false)
  /** grows with every step: a voice that was cut off must not start the answer of the next question */
  const step = useRef(0)
  const urls = useRef<string[]>([])
  const release = () => stream.current?.getTracks().forEach((t) => t.stop())

  useEffect(() => {
    gone.current = false
    const made = urls.current
    return () => {
      gone.current = true
      stopSpeaking()
      release()
      made.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  const running = phase === 'asking' || phase === 'prep' || phase === 'answering'
  useWakeLock(running)
  const q = questions[idx]
  const clock = useCountdown(0, () => (phase === 'prep' ? answer(idx) : next()))

  const answer = (i: number) => {
    step.current++
    stopSpeaking()
    setPhase('answering')
    clock.start(questions[i].limit)
    startedAt.current = Date.now()
    if (!stream.current) return
    const rec = new MediaRecorder(stream.current)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      if (gone.current) return
      const blob = new Blob(chunks, { type: rec.mimeType })
      const url = URL.createObjectURL(blob)
      urls.current.push(url)
      const seconds = (Date.now() - startedAtOf) / 1000
      setClips((c) => ({ ...c, [i]: { url, blob, seconds } }))
    }
    const startedAtOf = startedAt.current
    recorder.current = rec
    rec.start()
  }

  const ask = (i: number) => {
    const mine = ++step.current
    setIdx(i)
    setShown(false)
    setPhase('asking')
    clock.reset(0)
    const { part, text } = questions[i]
    const said = part === 2 ? 'Now I am going to give you a topic. You have one minute to prepare, and then up to two minutes to talk about it.' : text
    const then = () => {
      if (gone.current || step.current !== mine) return
      if (part !== 2) return answer(i)
      setPhase('prep')
      clock.start(PREP_SECONDS)
    }
    const timer = setTimeout(then, 30_000) // a voice that never reports its end must not stop the test
    speakEnglish(said, {
      accent: 'UK',
      rate: 0.95,
      onEnd: () => {
        clearTimeout(timer)
        then()
      },
    })
  }

  const next = () => {
    if (Date.now() - startedAt.current >= 2000) setAnswered((a) => [...a, idx])
    if (recorder.current?.state === 'recording') recorder.current.stop()
    if (idx + 1 < questions.length) return ask(idx + 1)
    step.current++
    clock.stop()
    setPhase('done')
  }

  const begin = async (withMic: boolean) => {
    setError('')
    if (withMic) {
      setAsking(true)
      try {
        const got = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.current = got
        if (gone.current) return release() // left while the browser was asking
      } catch {
        setError('Chưa dùng được micro. Hãy cho phép trang này dùng micro rồi thử lại, hoặc thi không ghi âm.')
        return
      } finally {
        setAsking(false)
      }
    }
    ask(0)
  }

  // one log entry per question really answered; the microphone goes off after the last recording was closed
  useEffect(() => {
    if (phase !== 'done') return
    if (answered.length) record(answered.map((i) => ({ collectionId: 'noi', itemId: questions[i].log, correct: true })), 'speaking')
    const t = setTimeout(release, 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, at the end
  }, [phase])

  const back = (
    <button
      type="button"
      onClick={() => (running || (phase === 'done' && Object.keys(clips).length) ? setLeaving(true) : onExit())}
      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
    >
      <ArrowLeft size={15} /> Về trang Thi thử
    </button>
  )
  const leave = (
    <ConfirmDialog
      open={leaving}
      onClose={() => setLeaving(false)}
      onConfirm={onExit}
      title={running ? 'Thoát bài thi Nói?' : 'Rời trang kết quả?'}
      description="Các bản ghi âm chỉ nằm trong trang này và sẽ mất khi bạn thoát."
      confirmText="Thoát"
      tone="danger"
    />
  )
  const card = (
    <div className="space-y-2 rounded-2xl border border-line bg-surface-low p-4 text-sm text-ink" lang="en">
      <p className="font-semibold">{q.text}</p>
      <ul className="list-disc space-y-1 pl-5">{q.bullets?.map((b) => <li key={b}>{b}</li>)}</ul>
    </div>
  )

  if (phase === 'intro')
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {back}
        <Card className="space-y-4 p-5 sm:p-7">
          <h1 className="text-[22px] font-semibold leading-[30px] text-ink">Thi Nói trọn bài</h1>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
            <li>Part 1: {questions.filter((x) => x.part === 1).length} câu hỏi ngắn, mỗi câu tối đa 30 giây.</li>
            <li>Part 2: 1 phút chuẩn bị, nói tối đa 2 phút.</li>
            <li>Part 3: {questions.filter((x) => x.part === 3).length} câu thảo luận, mỗi câu tối đa 1 phút.</li>
          </ul>
          <p className="text-sm text-muted">
            Giọng đọc hỏi, hết câu hỏi là đồng hồ chạy và bắt đầu ghi âm. Nói xong sớm thì bấm sang câu tiếp. Cuối bài bạn nghe lại từng câu. App không chấm điểm, và bản ghi chỉ nằm trên máy bạn.
          </p>
          {error && <p role="alert" className="text-sm text-err">{error}</p>}
          <div className="flex flex-wrap gap-3">
            {canRecord() && (
              <Button variant="primary" disabled={asking} onClick={() => void begin(true)}>
                <Mic size={16} /> {asking ? 'Đang chờ bạn cho phép micro…' : 'Bắt đầu và ghi âm'}
              </Button>
            )}
            <Button disabled={asking} onClick={() => void begin(false)}>Thi không ghi âm</Button>
          </div>
        </Card>
      </div>
    )

  if (phase === 'done')
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {back}
        <Card className="space-y-2 p-5 sm:p-7">
          <h1 className="text-[22px] font-semibold leading-[30px] text-ink">Đã xong bài thi Nói</h1>
          <p className="text-sm text-muted">Bạn trả lời {answered.length}/{questions.length} câu. {Object.keys(clips).length > 0 && 'Nghe lại từng câu, rồi so với bài mẫu. Bản ghi mất khi bạn rời trang này; muốn giữ câu nào thì tải về từ thanh nghe.'}</p>
        </Card>
        <DaySummary badgesBefore={badgesBefore} />
        <ol className="space-y-3">
          {questions.map((x, i) => (
            <li key={i}>
              <Card className="space-y-3 p-4">
                <div className="text-xs font-semibold text-muted">Part {x.part}</div>
                <p lang="en" className="text-sm font-semibold text-ink">{x.text}</p>
                {clips[i] ? <audio controls src={clips[i].url} aria-label={`Câu trả lời ${i + 1} của bạn`} className="h-10 w-full" /> : <p className="text-xs text-muted">Không có bản ghi cho câu này.</p>}
                {open === i ? (
                  <>
                    {clips[i] && <Transcript recording={clips[i].blob} seconds={clips[i].seconds} onText={(text) => setHeard((h) => ({ ...h, [i]: text }))} />}
                    <AskAiReview kind={`Speaking Part ${x.part}`} task={[x.text, ...(x.bullets ?? []).map((b) => `- ${b}`)].join('\n')} heard={heard[i]} />
                    {x.modelAnswer && (
                      <div className="space-y-1 rounded-xl border border-line bg-surface-low p-3 text-sm text-ink">
                        <div className="text-xs font-semibold text-muted">Bài mẫu</div>
                        <p lang="en" className="leading-relaxed">{x.modelAnswer}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <Button onClick={() => setOpen(i)}>Bài mẫu, chép lời và nhận xét</Button>
                )}
              </Card>
            </li>
          ))}
        </ol>
        {leave}
      </div>
    )

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {back}
      <Card className="space-y-5 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-ink">Part {q.part}</h1>
          <span className="text-sm text-muted">Câu {idx + 1}/{questions.length}</span>
        </div>
        <div className="space-y-1 py-4 text-center" role="status">
          <div className="text-sm font-semibold text-muted">
            {phase === 'asking' ? 'Giám khảo đang hỏi, hãy nghe' : phase === 'prep' ? 'Chuẩn bị' : stream.current ? 'Đang ghi âm, bạn trả lời đi' : 'Bạn trả lời đi'}
          </div>
          {phase === 'asking' ? <Volume2 size={44} className="mx-auto text-primary" /> : <div aria-hidden className="font-mono text-5xl font-semibold tabular-nums text-ink">{fmtTime(clock.left)}</div>}
        </div>
        {q.part === 2 && phase !== 'asking' && card}
        {q.part === 2 && phase !== 'asking' && (
          <label className="block text-sm text-ink">
            Ghi chú của bạn
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
          </label>
        )}
        {q.part !== 2 && shown && <p lang="en" className="rounded-xl border border-line bg-surface-low p-3 text-sm text-ink">{q.text}</p>}
        <div className="flex flex-wrap justify-center gap-3">
          {phase === 'answering' ? (
            <Button variant="primary" onClick={next}>{idx + 1 < questions.length ? 'Xong, câu tiếp' : 'Xong, kết thúc'}</Button>
          ) : phase === 'prep' ? (
            <Button variant="primary" onClick={() => answer(idx)}>Nói luôn</Button>
          ) : null}
          {q.part !== 2 && !shown && <Button onClick={() => setShown(true)}>Hiện chữ câu hỏi</Button>}
        </div>
      </Card>
      {leave}
    </div>
  )
}
