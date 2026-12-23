import { useState, useEffect, useRef } from 'react'
import {
  Volume2,
  CheckCircle2,
  AlertCircle,
  Headphones,
  Lightbulb,
  FileText,
  ShieldCheck,
  ListChecks,
} from 'lucide-react'
import { Card, useToast } from '../ui'
import { cx } from '../../utils'
import { prefetchEnglish, speakEnglishParts, splitSentences, stopSpeaking, type SpeechPart } from '../../utils/speech'
import { playSound } from '../../utils/sound'
import { playMechSound } from '../../utils/mechSound'
import { haptic } from '../../utils/haptic'
import {
  SECTION1_DRILLS,
  SENTENCE_DICTATIONS,
  formDialogue,
  isSection1AnswerCorrect,
} from '../../services/english/listeningLab'
import { computeSpellingDiff, type DiffPart } from '../../services/english/diff'
import { getLessons, type ListeningLesson } from '../../services/english/listeningLessons'
import { useProgress } from '../../features/learning/ProgressContext'
import { REVIEW_ID, reviewLesson, trackListening } from '../../services/english/listeningReview'
import { reportStorageError } from '../../services/storage/errors'
import { LessonBar } from './LessonBar'
import { ListeningSections } from './ListeningSections'
import { useReportOpen, type OnOpen } from './useReportOpen'

const BUILT_IN: Pick<ListeningLesson, 'title' | 'accent' | 'form' | 'dictation'> = {
  title: 'Bài có sẵn',
  accent: 'UK',
  form: SECTION1_DRILLS,
  dictation: SENTENCE_DICTATIONS.map((d) => ({ ...d, text: d.targetText })),
}

/** `lessonId`: the uploaded lesson to open first; `review`: start with the questions answered wrong that are due. */
export function ListeningLab({ lessonId, review, onOpen }: { lessonId?: string; review?: boolean; onOpen?: OnOpen }) {
  const { toast } = useToast()
  // `version` restarts the exercise when a lesson is uploaded again under the same id
  const [{ lesson, version }, setChoice] = useState<{ lesson?: ListeningLesson; version: number }>(() => ({
    lesson: review ? reviewLesson() : getLessons().find((l) => l.id === lessonId),
    version: 0,
  }))
  useReportOpen(lesson?.id === REVIEW_ID ? undefined : (lesson?.id ?? ''), onOpen)
  const open = (l?: ListeningLesson) => setChoice((c) => ({ lesson: l, version: c.version + 1 }))
  // the end of a review round: what is still wrong comes again, then back to the normal lesson
  const nextRound = () => {
    const left = reviewLesson()
    if (!left) toast.success('Đã ôn hết câu nghe đến hạn hôm nay.')
    open(left)
  }
  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Phòng Nghe IELTS</h2>
        <p className="text-sm text-muted">Luyện nghe điền biểu mẫu, nghe đoạn dài có câu hỏi & chép chính tả câu học thuật</p>
      </header>
      <LessonBar lesson={lesson} onChange={open} />
      {lesson?.id === REVIEW_ID && (
        <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm text-ink">
          Đang ôn {lesson.form.length + lesson.dictation.length} câu từng nghe sai. Làm đúng thì câu đó hẹn lại sau 3, 7, 14 rồi 30 ngày; làm sai thì câu đó quay lại ngay trong lượt sau.
        </p>
      )}
      <ListeningPractice key={version} lesson={lesson ?? BUILT_IN} onEnd={lesson?.id === REVIEW_ID ? nextRound : undefined} />
    </div>
  )
}

function ListeningPractice({ lesson: { title, accent: lessonAccent, form, dictation }, onEnd }: { lesson: typeof BUILT_IN; onEnd?: () => void }) {
  const [mode, setMode] = useState<'section1' | 'long' | 'sentences'>(form.length ? 'section1' : 'sentences')
  // the long recordings belong to the bundled exercises, not to an uploaded lesson
  const hasLong = form === BUILT_IN.form

  const { record } = useProgress()
  /** the question whose first try was already recorded */
  const recorded = useRef<object | null>(null)
  const recordOnce = (question: Parameters<typeof trackListening>[0], name: string, correct: boolean) => {
    const item = question.form ?? question.dictation!
    if (recorded.current === item) return
    recorded.current = item
    if (!trackListening(question, lessonAccent, correct)) reportStorageError(new Error('Không lưu được lịch ôn câu nghe'))
    record([{ collectionId: `nghe:${title}`, itemId: name, correct }], 'listening')
  }

  // Audio playing visualizer state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const audioRun = useRef(0)

  // -----------------------------------------------------------------------------------------------
  // SECTION 1 EXAM FORM STATE
  // -----------------------------------------------------------------------------------------------
  const [s1Index, setS1Index] = useState(0)
  const [s1Input, setS1Input] = useState('')
  const [s1Status, setS1Status] = useState<'unsubmitted' | 'correct' | 'wrong'>('unsubmitted')
  const [s1Score, setS1Score] = useState(0)
  const [s1ShowTip, setS1ShowTip] = useState(false)
  const [s1PlayCount, setS1PlayCount] = useState(0)
  const [examSimulationMode, setExamSimulationMode] = useState(false)

  const curS1 = form[s1Index]

  const triggerAudioPlay = (parts: SpeechPart[], accent: 'UK' | 'US' = 'UK', rate: number = 0.9) => {
    const run = ++audioRun.current
    setIsPlayingAudio(true)
    // the end of a recording that was replaced must not switch off the new one
    speakEnglishParts(parts, { accent, rate, onEnd: () => audioRun.current === run && setIsPlayingAudio(false) })
  }

  const playS1Audio = () => {
    if (!curS1) return
    if (examSimulationMode && s1PlayCount >= 1) {
      playSound('wrong')
      return
    }
    setS1PlayCount((p) => p + 1)
    triggerAudioPlay(formDialogue(curS1), lessonAccent, 0.9)
  }

  useEffect(() => {
    setS1Input('')
    setS1Status('unsubmitted')
    setS1ShowTip(false)
    setS1PlayCount(0)

    if (mode === 'section1' && curS1) {
      const t = setTimeout(() => {
        setS1PlayCount(1)
        triggerAudioPlay(formDialogue(curS1), lessonAccent, 0.9)
      }, 400)
      return () => clearTimeout(t)
    }
  }, [s1Index, mode, curS1, lessonAccent])

  const handleS1Check = () => {
    if (!curS1 || !s1Input.trim()) return
    const isCorrect = isSection1AnswerCorrect(s1Input, curS1.answer)
    recordOnce({ form: curS1 }, `Bài nghe: ${curS1.label} (câu ${s1Index + 1})`, isCorrect)
    if (isCorrect) {
      setS1Status('correct')
      setS1Score((s) => s + 1)
      playSound('correct')
      playMechSound('enter')
      haptic('success')
    } else {
      setS1Status('wrong')
      playSound('wrong')
      haptic('error')
    }
  }

  const handleS1Next = () => {
    if (s1Index < form.length - 1) {
      setS1Index((i) => i + 1)
    } else if (onEnd) {
      onEnd()
    } else {
      setS1Index(0)
    }
  }

  // -----------------------------------------------------------------------------------------------
  // SENTENCE DICTATION STATE
  // -----------------------------------------------------------------------------------------------
  const [sdIndex, setSdIndex] = useState(0)
  const [sdInput, setSdInput] = useState('')
  const [sdStatus, setSdStatus] = useState<'unsubmitted' | 'checked'>('unsubmitted')
  const [sdDiff, setSdDiff] = useState<DiffPart[]>([])
  const [sdRate, setSdRate] = useState<number>(1.0)
  const [sdAccent, setSdAccent] = useState<'UK' | 'US'>(lessonAccent)

  const curSd = dictation[sdIndex]

  const playSdAudio = (rate = sdRate, accent = sdAccent) => {
    if (!curSd) return
    triggerAudioPlay(splitSentences(curSd.text).map((text) => ({ text })), accent, rate)
    const next = dictation[sdIndex + 1]
    if (next) prefetchEnglish(next.text, { accent, rate })
  }

  useEffect(() => {
    setSdInput('')
    setSdStatus('unsubmitted')
    setSdDiff([])
    if (mode === 'sentences' && curSd) {
      const t = setTimeout(() => {
        playSdAudio()
      }, 400)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdIndex, mode, curSd])

  const handleSdCheck = () => {
    if (!curSd || !sdInput.trim()) return
    const diff = computeSpellingDiff(sdInput.trim(), curSd.text.trim())
    recordOnce({ dictation: curSd }, `Nghe chép: ${curSd.title ?? 'câu'} (câu ${sdIndex + 1})`, diff.similarity >= 0.9)
    setSdDiff(diff.parts)
    setSdStatus('checked')
    if (diff.similarity >= 0.9) {
      playSound('correct')
      haptic('success')
    } else {
      playSound('wrong')
      haptic('error')
    }
  }

  const handleSdNext = () => {
    if (sdIndex < dictation.length - 1) {
      setSdIndex((i) => i + 1)
    } else if (onEnd) {
      onEnd()
    } else {
      setSdIndex(0)
    }
  }

  useEffect(() => {
    return () => {
      stopSpeaking()
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Top Mode Segmented Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-2 rounded-2xl border border-line">
        <div className="flex items-center gap-1.5 overflow-x-auto p-1 bg-surface-low rounded-xl">
          <button
            onClick={() => setMode('section1')}
            hidden={!form.length}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              mode === 'section1'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <FileText size={14} />
            <span>IELTS Section 1 (Form Filling)</span>
          </button>

          <button
            onClick={() => {
              if (mode !== 'long') stopSpeaking()
              setMode('long')
            }}
            hidden={!hasLong}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              mode === 'long' ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none' : 'text-muted hover:text-ink'
            )}
          >
            <ListChecks size={14} />
            <span>Đoạn dài & câu hỏi</span>
          </button>

          <button
            onClick={() => setMode('sentences')}
            hidden={!dictation.length}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              mode === 'sentences'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Headphones size={14} />
            <span>Academic Sentence Dictation</span>
          </button>
        </div>

        {/* Audio Visualizer Status Pill */}
        <div hidden={mode === 'long'} className="flex items-center gap-2 px-3 py-1">
          <div className="flex items-center gap-1 h-4">
            <span
              className={cx(
                'w-1 rounded-full transition-all duration-150',
                isPlayingAudio ? 'bg-indigo-500 animate-[pulse_0.4s_infinite_ease-in-out] h-4' : 'bg-slate-300 dark:bg-slate-700 h-1.5'
              )}
            />
            <span
              className={cx(
                'w-1 rounded-full transition-all duration-150',
                isPlayingAudio ? 'bg-indigo-600 animate-[pulse_0.6s_infinite_ease-in-out] h-5' : 'bg-slate-300 dark:bg-slate-700 h-2'
              )}
            />
            <span
              className={cx(
                'w-1 rounded-full transition-all duration-150',
                isPlayingAudio ? 'bg-sky-500 animate-[pulse_0.3s_infinite_ease-in-out] h-3.5' : 'bg-slate-300 dark:bg-slate-700 h-1.5'
              )}
            />
            <span
              className={cx(
                'w-1 rounded-full transition-all duration-150',
                isPlayingAudio ? 'bg-indigo-500 animate-[pulse_0.5s_infinite_ease-in-out] h-4.5' : 'bg-slate-300 dark:bg-slate-700 h-2'
              )}
            />
          </div>
          <span className="text-[11px] font-bold text-muted font-mono">
            {isPlayingAudio ? 'AUDIO ĐANG PHÁT' : 'SẴN SÀNG'}
          </span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODE 1: IELTS SECTION 1 FORM FILLING */}
      {/* ------------------------------------------------------------- */}
      {mode === 'section1' && (
        <div className="space-y-5">
          {/* Audio player bar */}
          <section className="rounded-2xl border border-line bg-card p-5 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-[240px] flex-1 items-center gap-4">
                <button
                  type="button"
                  onClick={playS1Audio}
                  disabled={examSimulationMode && s1PlayCount >= 1}
                  aria-label="Phát hoặc nghe lại hội thoại"
                  className={cx(
                    'inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-white dark:text-indigo-950 cursor-pointer transition-opacity hover:opacity-90',
                    examSimulationMode && s1PlayCount >= 1 && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  <Volume2 size={26} className={isPlayingAudio ? 'animate-pulse' : ''} />
                </button>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {isPlayingAudio ? `Đang phát hội thoại (Giọng ${lessonAccent})…` : 'Bấm để nghe đoạn hội thoại'}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      Đã nghe: {s1PlayCount} lần {examSimulationMode ? '(Tối đa 1 lần)' : ''}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className={cx('h-full rounded-full bg-primary transition-all duration-700', isPlayingAudio ? 'w-full' : 'w-0')}
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-lg border border-line bg-surface-low px-3 py-2 font-mono text-xs text-muted">
                  Giọng {lessonAccent} · 0.9x
                </span>
                <button
                  type="button"
                  onClick={() => setExamSimulationMode((m) => !m)}
                  aria-pressed={examSimulationMode}
                  className={cx(
                    'inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors cursor-pointer',
                    examSimulationMode
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-line text-muted hover:text-ink'
                  )}
                  title="Bật chế độ giới hạn số lần nghe giống phòng thi thật"
                >
                  <ShieldCheck size={16} />
                  <span>Thi thật (1 lần nghe): {examSimulationMode ? 'BẬT' : 'TẮT'}</span>
                </button>
              </div>
            </div>
            {examSimulationMode && (
              <p className="mt-3 rounded-lg bg-[#ffdea5] px-3 py-2 text-sm text-[#5d4200] dark:bg-[#5d4200] dark:text-[#ffdea5]">
                Chế độ Thi thật đang bật: nút nghe lại sẽ bị khóa sau 1 lần phát.
              </p>
            )}
          </section>

          {/* Authentic Cambridge Exam Form Container */}
          <div className="relative overflow-hidden rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
            {/* Top Exam Header Banner */}
            <div className="border-b-2 border-slate-900/10 dark:border-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary">
                  INTERNATIONAL ENGLISH LANGUAGE TESTING SYSTEM
                </div>
                <h3 className="text-sm font-bold text-ink uppercase tracking-tight mt-0.5">
                  Listening Section 1: Notes Completion
                </h3>
              </div>
              <span className="text-xs font-semibold text-muted">Câu {s1Index + 1} / {form.length} · Đúng: {s1Score}</span>
            </div>

            {/* Instruction Banner */}
            <div className="my-4 rounded-xl bg-surface-low px-4 py-2 text-xs font-semibold text-ink font-serif italic border-l-4 border-primary">
              Complete the notes below. Write <b>NO MORE THAN TWO WORDS AND/OR A NUMBER</b> for each answer.
            </div>

            {/* Simulated Official Form Fields */}
            <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-3.5 font-sans">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted">
                Application & Booking Form
              </div>

              {/* The context usually contains the answer: only after checking */}
              {curS1.context && s1Status !== 'unsubmitted' && (
                <div className="text-sm text-muted italic">
                  "{curS1.context}"
                </div>
              )}

              {/* Target field line */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-line/60">
                <span className="text-sm font-semibold text-ink flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-primary/10 font-mono text-[11px] text-primary font-semibold">
                    {s1Index + 1}
                  </span>
                  <span>{curS1.label}:</span>
                </span>

                {/* Input box inside form */}
                <div className="flex-1 max-w-xs">
                  <input
                    type="text"
                    autoFocus
                    value={s1Input}
                    onChange={(e) => {
                      setS1Input(e.target.value)
                      if (s1Status !== 'unsubmitted') setS1Status('unsubmitted')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (s1Status === 'unsubmitted') handleS1Check()
                        else handleS1Next()
                      }
                    }}
                    placeholder="Gõ đáp án vào đây..."
                    className={cx(
                      'min-h-[44px] w-full rounded-lg border-2 px-3.5 py-2 text-sm font-semibold outline-none transition-all font-mono',
                      s1Status === 'correct' && 'border-[#1b6d24] bg-[#d6f5d6] text-[#00390a] dark:bg-[#00390a] dark:text-[#d6f5d6]',
                      s1Status === 'wrong' && 'border-[#ba1a1a] bg-[#ffdad6] text-[#93000b] dark:bg-[#93000b] dark:text-[#ffdad6]',
                      s1Status === 'unsubmitted' && 'border-line bg-card focus:border-primary text-ink'
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setS1ShowTip((t) => !t)}
                className={curS1.tip ? "inline-flex items-center gap-1 min-h-[44px] text-sm font-semibold text-muted hover:text-primary transition-colors cursor-pointer" : 'invisible'}
              >
                <Lightbulb size={14} className={s1ShowTip ? 'text-amber-500' : ''} />
                <span>{s1ShowTip ? 'Ẩn mẹo' : 'Xem mẹo'}</span>
              </button>

              <button
                type="button"
                onClick={s1Status === 'unsubmitted' ? handleS1Check : handleS1Next}
                className="min-h-[44px] rounded-lg bg-primary hover:opacity-90 px-6 text-sm font-semibold text-white dark:text-indigo-950 transition-opacity cursor-pointer whitespace-nowrap"
              >
                {s1Status === 'unsubmitted' ? 'Kiểm tra đáp án' : 'Câu tiếp theo »'}
              </button>
            </div>

            {/* Feedback alert */}
            {s1Status === 'correct' && (
              <div className="mt-4 rounded-2xl border border-line bg-[#d6f5d6] dark:bg-[#00390a] p-4 text-center animate-in fade-in">
                <div className="text-sm font-bold text-[#1b6d24] dark:text-[#7edc83] flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={18} />
                  <span>Chính xác tuyệt đối!</span>
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-emerald-950 dark:text-emerald-100">
                  Đáp án chuẩn: {curS1.answer}
                </div>
              </div>
            )}

            {s1Status === 'wrong' && (
              <div className="mt-4 rounded-2xl border border-line bg-[#ffdad6] dark:bg-[#93000b] p-4 text-center space-y-1 animate-in fade-in">
                <div className="text-sm font-bold text-[#ba1a1a] dark:text-[#ffb4ab] flex items-center justify-center gap-1.5">
                  <AlertCircle size={18} />
                  <span>Chưa chính xác!</span>
                </div>
                <div className="font-mono text-sm font-bold text-rose-950 dark:text-rose-100">
                  Đáp án chuẩn: {curS1.answer}
                </div>
              </div>
            )}

            {s1ShowTip && curS1.tip && (
              <div className="mt-3 rounded-xl border border-line bg-[#ffdea5]/60 dark:bg-[#5d4200]/50 p-3 text-xs text-[#8a6100] dark:text-[#ffdea5] animate-in fade-in">
                <b>Lưu ý:</b> {curS1.tip}
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'long' && <ListeningSections />}

      {/* ------------------------------------------------------------- */}
      {/* MODE 2: ACADEMIC SENTENCE DICTATION */}
      {/* ------------------------------------------------------------- */}
      {mode === 'sentences' && (
        <div className="max-w-2xl mx-auto space-y-5">
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Bài {sdIndex + 1} / {dictation.length}
                </span>
                <h3 className="text-lg font-bold text-ink">
                  {curSd.title ?? `Câu ${sdIndex + 1}`}
                </h3>
              </div>

              {/* Accent & Speed Presets */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSdAccent((a) => (a === 'UK' ? 'US' : 'UK'))}
                  className="rounded-xl border border-line bg-surface-low px-2.5 py-1 text-xs font-semibold text-ink hover:border-primary/60 transition-colors cursor-pointer"
                >
                  Giọng {sdAccent}
                </button>
                {(['0.8', '1.0'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setSdRate(Number(r))}
                    className={cx(
                      'rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer font-mono',
                      sdRate === Number(r)
                        ? 'border-indigo-400 bg-primary/10 text-primary'
                        : 'border-line bg-surface-low text-ink'
                    )}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>

            {/* Audio Action Button */}
            <div className="py-2 text-center space-y-3">
              <button
                type="button"
                onClick={() => playSdAudio()}
                className={cx(
                  'group inline-flex h-20 w-20 items-center justify-center rounded-2xl text-white shadow-lg transition-all cursor-pointer',
                  isPlayingAudio
                    ? 'bg-primary text-white dark:text-indigo-950 scale-105 shadow-indigo-500/40'
                    : 'bg-primary text-white dark:text-indigo-950 hover:scale-105 active:scale-95 shadow-indigo-500/25'
                )}
                title="Nghe câu học thuật"
              >
                <Volume2 size={32} className={isPlayingAudio ? 'animate-pulse' : ''} />
              </button>
              <div className="text-xs text-muted font-medium">
                Nghe câu văn học thuật và gõ lại đầy đủ chính tả
              </div>
            </div>

            {/* Textarea for Sentence */}
            <div className="space-y-3">
              <textarea
                rows={3}
                value={sdInput}
                onChange={(e) => {
                  setSdInput(e.target.value)
                  if (sdStatus !== 'unsubmitted') setSdStatus('unsubmitted')
                }}
                placeholder="Gõ lại toàn bộ câu bạn nghe được..."
                className="w-full rounded-2xl border border-line bg-card p-4 text-sm font-medium text-ink outline-none focus:border-primary transition-all shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={sdStatus === 'unsubmitted' ? handleSdCheck : handleSdNext}
                  className="rounded-2xl bg-primary hover:opacity-90 active:scale-95 px-6 py-3 text-sm font-bold text-white shadow-md transition-all cursor-pointer"
                >
                  {sdStatus === 'unsubmitted' ? 'So sánh kết quả' : 'Câu tiếp theo »'}
                </button>
              </div>

              {/* Diff Result */}
              {sdStatus === 'checked' && (
                <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-3 animate-in fade-in">
                  <div className="text-xs font-semibold text-primary uppercase tracking-wider">
                    Đối chiếu với câu gốc:
                  </div>
                  {sdDiff.length > 0 && (
                    <div className="flex flex-wrap gap-1 font-mono text-xs p-3 rounded-xl bg-card border border-line">
                      {sdDiff.map((part, i) => (
                        <span
                          key={i}
                          className={cx(
                            'px-1 py-0.5 rounded',
                            part.status === 'correct' && 'text-[#1b6d24] dark:text-[#7edc83] font-bold',
                            part.status === 'missing' && 'text-rose-600 line-through bg-[#ffdad6] dark:bg-[#93000b]',
                            part.status === 'extra' && 'text-amber-600 bg-[#ffdea5]/60 dark:bg-[#5d4200]/50'
                          )}
                        >
                          {part.char}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                    {curSd.text}
                  </div>
                  {curSd.translation && (
                    <div className="text-xs text-muted italic border-t border-line/60 pt-2">
                      Nghĩa tiếng Việt: {curSd.translation}
                    </div>
                  )}
                  {curSd.keyFocus && (
                    <div className="rounded-xl bg-primary/10 p-2.5 text-xs text-primary">
                      <b>Từ vựng trọng tâm:</b> {curSd.keyFocus}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
