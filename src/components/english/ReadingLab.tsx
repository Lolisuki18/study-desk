import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Clock,
  ArrowRight,
  RotateCcw,
  Check,
  Gauge,
  Bookmark,
} from 'lucide-react'
import { cx } from '../../utils'
import { playSound } from '../../utils/sound'
import { playMechSound } from '../../utils/mechSound'
import { haptic } from '../../utils/haptic'
import { fireConfetti } from '../../utils/confetti'
import {
  SPEED_READING_ARTICLES,
  computeReadingWpm,
  countWords,
  evaluateWpm,
  isReadingCorrect,
  type ReadingDrillPassage,
  type ReadingQuestion,
  type SpeedReadingArticle,
} from '../../services/english/readingLab'
import { useTasks } from '../../services/english/englishTasks'
import { allPassages, BUNDLED_PASSAGES, duePassages, saveReadingScore, useDueReading, useReadingScores } from '../../services/english/readingReview'
import { getReadingDraft, saveReadingDraft } from '../../services/english/readingDrafts'
import { readingMinutes } from '../../services/english/miniTest'
import { fmtTime } from '../quiz/quizParts'
import { useProgress } from '../../features/learning/ProgressContext'
import { reportStorageError } from '../../services/storage/errors'
import { Button, useToast } from '../ui'
import { ReadingQuestionCard } from './ReadingQuestionCard'
import { RoomTabs } from './RoomTabs'
import { TaskBar } from './TaskBar'
import { useCountdown } from '../../utils/useCountdown'
import { useRecordReading } from './useRecordReading'
import { useReportOpen, type OnOpen } from './useReportOpen'

/** Optional clock at the pace of the real test. It only warns: handing in stays with the learner. */
function PassageClock({ minutes }: { minutes: number }) {
  const { toast } = useToast()
  const { left, running, toggle } = useCountdown(minutes * 60, () => {
    playSound('fanfare')
    toast.info('Hết giờ. Nộp bài khi bạn sẵn sàng.')
  })
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      <Clock size={16} />
      <span className={cx('font-mono font-bold tabular-nums', left <= 60 ? 'text-err' : 'text-ink')}>{fmtTime(left)}</span>
      {left > 0 ? <Button onClick={toggle}>{running ? 'Tạm dừng' : 'Bấm giờ'}</Button> : <span>Hết giờ</span>}
    </div>
  )
}

/** `taskId`: the uploaded passage to open first; `review`: start with the questions answered wrong that are due. */
export function ReadingLab({ taskId, review, onOpen }: { taskId?: string; review?: boolean; onOpen?: OnOpen }) {
  const { record, activity } = useProgress()
  const recordReading = useRecordReading()
  const { toast } = useToast()
  const [subMode, setSubMode] = useState<'tfng' | 'speed'>('tfng')

  // Reading Typography Customization (IELTS Accessibility Toolbar)
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base')
  const [fontFamily, setFontFamily] = useState<'serif' | 'sans'>('serif')

  // -----------------------------------------------------------------------------------------------
  // TFNG LAB STATE
  // -----------------------------------------------------------------------------------------------
  const tasks = useTasks()
  const everyPassage = useMemo(() => allPassages(tasks), [tasks])
  // a review round: only the questions that were due when it began, so none disappears while it is being answered
  const [round, setRound] = useState<ReadingDrillPassage[] | null>(() => {
    const due = review ? duePassages(everyPassage) : []
    return due.length ? due : null
  })
  const passages = round ?? everyPassage
  const dueCount = useDueReading()
  const scores = useReadingScores()
  const [passageId, setPassageId] = useState(taskId)
  const passageIndex = Math.max(0, passages.findIndex((p) => p.id === passageId))
  const curPassage = passages[passageIndex]
  useReportOpen(round ? undefined : curPassage.id, onOpen)
  // answers not handed in yet are kept, except in a review round (a few questions of a passage)
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>(() => (round ? {} : getReadingDraft(curPassage.id)))
  const [submitted, setSubmitted] = useState(false)
  const keepDraft = (id: string, answers: Record<string, string>) => {
    if (!saveReadingDraft(id, answers)) reportStorageError(new Error('Không lưu được bài đọc đang làm'))
  }
  const openPassage = (id?: string, inRound = !!round) => {
    setPassageId(id)
    setUserAnswers(inRound ? {} : getReadingDraft(id ?? everyPassage[0].id))
    setSubmitted(false)
  }

  const startReview = () => {
    const due = duePassages(everyPassage)
    setRound(due.length ? due : null)
    openPassage(due[0]?.id, due.length > 0)
    return due.length > 0
  }
  const leaveReview = () => {
    setRound(null)
    openPassage(undefined, false)
  }

  const handleAnswer = (q: ReadingQuestion, value: string) => {
    if (submitted) return
    if (!q.answers) playMechSound('keydown')
    const next = { ...userAnswers, [q.id]: value }
    setUserAnswers(next)
    if (!round) keepDraft(curPassage.id, next)
  }

  const handleCheckTfng = () => {
    setSubmitted(true)
    // a question left empty was not tried: it is neither counted nor scheduled
    const answered = curPassage.questions.filter((q) => userAnswers[q.id]?.trim())
    const results = answered.map((question) => ({ question, correct: isReadingCorrect(question, userAnswers[question.id]) }))
    const correctCount = results.filter((r) => r.correct).length
    recordReading(curPassage, results)
    if (!round) {
      keepDraft(curPassage.id, {})
      if (results.length && !saveReadingScore(curPassage.id, correctCount, curPassage.questions.length)) reportStorageError(new Error('Không lưu được kết quả bài đọc'))
    }
    if (correctCount === curPassage.questions.length) {
      playSound('fanfare')
      fireConfetti()
      haptic('success')
    } else {
      playSound('correct')
      haptic('select')
    }
  }

  const handleNextPassage = () => {
    if (!round || passageIndex < passages.length - 1) return openPassage(passages[(passageIndex + 1) % passages.length].id)
    // the end of a review round: what is still wrong comes again
    if (!startReview()) toast.success('Đã ôn hết câu đọc đến hạn hôm nay.')
  }

  // -----------------------------------------------------------------------------------------------
  // SPEED READING WPM STATE
  // -----------------------------------------------------------------------------------------------
  // an article read before is remembered, so its speed says little: one not done yet comes first
  const [speedPicked, setSpeedPicked] = useState<SpeedReadingArticle>()
  const speedArticle = speedPicked ?? SPEED_READING_ARTICLES.find((s) => !activity.some((r) => r.collectionId === `doc:${s.title}`)) ?? SPEED_READING_ARTICLES[0]
  const speedWords = countWords(speedArticle.passage)
  const [speedState, setSpeedState] = useState<'idle' | 'reading' | 'finished'>('idle')
  const [speedElapsed, setSpeedElapsed] = useState(0)
  const [wpm, setWpm] = useState(0)
  const speedStart = useRef(0)

  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({})

  const startSpeedReading = () => {
    setSpeedState('reading')
    setSpeedElapsed(0)
    setWpm(0)
    setQuizAnswers({})
    setSpeedPicked(speedArticle)
    speedStart.current = Date.now()
  }

  const finishSpeedReading = () => {
    const seconds = Math.max(1, Math.round((Date.now() - speedStart.current) / 1000))
    setSpeedElapsed(seconds)
    setSpeedState('finished')
    setWpm(computeReadingWpm(speedWords, seconds))
    playSound('fanfare')
    fireConfetti()
    haptic('success')
  }

  useEffect(() => {
    if (speedState !== 'reading') return
    const t = setInterval(() => setSpeedElapsed(Math.floor((Date.now() - speedStart.current) / 1000)), 500)
    return () => clearInterval(t)
  }, [speedState])

  const wpmEval = evaluateWpm(wpm)

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Phòng Đọc IELTS</h2>
        <p className="text-sm text-muted">Đọc hiểu có lịch ôn câu sai & Đo tốc độ đọc WPM</p>
      </header>
      {/* Top Segmented Sub Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-2 rounded-2xl border border-line">
        <RoomTabs
          active={subMode}
          onChange={setSubMode}
          tabs={[
            { id: 'tfng', label: 'Đọc hiểu', icon: Bookmark },
            { id: 'speed', label: 'Đo tốc độ đọc', icon: Gauge },
          ]}
        />

        {/* Reading Typography Controls */}
        <div className="flex items-center gap-2 px-2">
          {/* Font Family */}
          <div className="flex items-center rounded-lg border border-line bg-surface-low p-0.5 text-xs font-bold">
            <button
              onClick={() => setFontFamily('serif')}
              className={cx(
                'px-2 py-0.5 rounded font-serif transition-colors cursor-pointer',
                fontFamily === 'serif' ? 'bg-card text-primary' : 'text-muted'
              )}
              title="Font Serif học thuật (Dễ đọc văn bản dài)"
            >
              Serif
            </button>
            <button
              onClick={() => setFontFamily('sans')}
              className={cx(
                'px-2 py-0.5 rounded font-sans transition-colors cursor-pointer',
                fontFamily === 'sans' ? 'bg-card text-primary' : 'text-muted'
              )}
              title="Font Sans hiện đại"
            >
              Sans
            </button>
          </div>

          {/* Font Size */}
          <div className="flex items-center rounded-lg border border-line bg-surface-low p-0.5 text-xs font-bold font-mono">
            {(['sm', 'base', 'lg'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFontSize(s)}
                className={cx(
                  'px-2 py-0.5 rounded transition-colors cursor-pointer uppercase',
                  fontSize === s ? 'bg-card text-primary' : 'text-muted'
                )}
                title={`Cỡ chữ: ${s}`}
              >
                {s === 'sm' ? 'A-' : s === 'base' ? 'A' : 'A+'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TFNG DUAL-PANE COMPUTER-DELIVERED IELTS VIEW */}
      {/* ------------------------------------------------------------- */}
      {subMode === 'tfng' && (
        <div className="space-y-4">
          {round ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-primary/10 px-4 py-3 text-sm text-ink">
              <span className="min-w-0 flex-1 basis-60">Đang ôn {round.reduce((n, p) => n + p.questions.length, 0)} câu từng làm sai. Làm đúng thì câu đó hẹn lại sau 3, 7, 14 rồi 30 ngày.</span>
              <Button onClick={leaveReview}>Về các bài đọc</Button>
            </div>
          ) : (
            <TaskBar skill="reading" selectedId={curPassage.id} onAdd={(t) => {
                keepDraft(t.id, {}) // uploaded again: its questions may have changed
                openPassage(t.id)
              }} onDelete={() => openPassage()} />
          )}
          {!round && dueCount > 0 && (
            <Button onClick={startReview}>
              <RotateCcw size={15} /> Ôn {dueCount} câu đọc sai đến hạn
            </Button>
          )}
          {/* Passage Switcher */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {passages.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => openPassage(p.id)}
                className={cx(
                  'min-h-[44px] rounded-lg px-3 sm:px-4 text-sm font-semibold transition-all cursor-pointer',
                  passageIndex === idx
                    ? 'bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                    : 'border border-line bg-card text-muted hover:border-primary/60'
                )}
              >
                Passage {idx + 1}: {BUNDLED_PASSAGES.some((d) => d.id === p.id) ? p.academicField.split('&')[0] : p.title}
                {!round && scores[p.id] && ` · ${scores[p.id].correct}/${scores[p.id].total}`}
              </button>
            ))}
          </div>

          {!round && !submitted && <PassageClock key={curPassage.id} minutes={readingMinutes(curPassage.questions.length)} />}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Pane: Passage Reading (Sticky & Scrollable) */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none space-y-4 sticky top-6 max-h-[82vh] overflow-y-auto">
                <div className="border-b border-line pb-3">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary">
                    READING PASSAGE {passageIndex + 1}{curPassage.academicField && ` · ${curPassage.academicField}`}
                  </div>
                  <h3 className="text-xl font-bold text-ink mt-1 leading-snug">
                    {curPassage.title}
                  </h3>
                </div>

                <div
                  className={cx(
                    'leading-relaxed space-y-4 text-ink selection:bg-amber-200 dark:selection:bg-amber-900/60 selection:text-amber-950 dark:selection:text-amber-100',
                    fontFamily === 'serif' ? 'font-serif' : 'font-sans',
                    fontSize === 'sm' && 'text-xs',
                    fontSize === 'base' && 'text-sm',
                    fontSize === 'lg' && 'text-base'
                  )}
                >
                  {curPassage.passage.split(/\n+/).map((paragraph, i) => (
                    <p key={i} className="text-justify indent-4">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Pane: Questions & Answer Cards */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  {curPassage.questions.length} câu hỏi
                </span>
                {submitted && (
                  <button
                    type="button"
                    onClick={handleNextPassage}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Bài tiếp</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>

              {curPassage.questions.map((q, idx) => (
                <ReadingQuestionCard key={q.id} q={q} idx={idx} value={userAnswers[q.id]} onChange={(v) => handleAnswer(q, v)} revealed={submitted} />
              ))}

              {!submitted && (
                <button
                  type="button"
                  onClick={handleCheckTfng}
                  className="w-full rounded-2xl bg-primary hover:opacity-90 active:scale-95 py-3.5 text-sm font-bold text-white transition-all cursor-pointer"
                >
                  Nộp bài & Xem đối chiếu chi tiết
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SPEED READING WPM LAB */}
      {/* ------------------------------------------------------------- */}
      {subMode === 'speed' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <select
            aria-label="Chọn bài đo tốc độ"
            value={speedArticle.id}
            onChange={(e) => {
              setSpeedPicked(SPEED_READING_ARTICLES.find((a) => a.id === e.target.value))
              setSpeedState('idle')
              setSpeedElapsed(0)
              setQuizAnswers({})
            }}
            className="min-h-11 w-full cursor-pointer rounded-xl border border-line bg-card px-3 text-sm font-semibold text-ink outline-none focus:border-primary"
          >
            {SPEED_READING_ARTICLES.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>
          <div className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                  Đo tốc độ đọc · {speedWords} từ
                </span>
                <h3 className="text-xl font-bold text-ink mt-0.5">
                  {speedArticle.title}
                </h3>
                {speedArticle.madeUp && <p className="text-xs text-muted">Bài tự soạn, nhân vật và địa danh không có thật.</p>}
              </div>

              {/* Timer HUD */}
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold text-muted">Thời gian đọc</div>
                  <div className="font-mono text-2xl font-bold text-primary">
                    {Math.floor(speedElapsed / 60).toString().padStart(2, '0')}:{(speedElapsed % 60).toString().padStart(2, '0')}
                  </div>
                </div>

                {speedState === 'idle' && (
                  <button
                    type="button"
                    onClick={startSpeedReading}
                    className="flex items-center gap-1.5 rounded-2xl bg-primary hover:opacity-90 px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer"
                  >
                    <Clock size={15} />
                    <span>Bắt đầu đọc</span>
                  </button>
                )}

                {speedState === 'reading' && (
                  <button
                    type="button"
                    onClick={finishSpeedReading}
                    className="flex items-center gap-1.5 rounded-2xl bg-[#1b6d24] hover:opacity-90 px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer animate-pulse"
                  >
                    <Check size={15} />
                    <span>Đã đọc xong!</span>
                  </button>
                )}

                {speedState === 'finished' && (
                  <button
                    type="button"
                    onClick={startSpeedReading}
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-surface-hover text-muted transition-colors cursor-pointer"
                    title="Đọc lại" aria-label="Đọc lại"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* WPM Gauge Dashboard */}
            {speedState === 'finished' && (
              <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1b6d24] dark:text-[#7edc83]">
                    Tốc độ đọc đo được:
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#1b6d24] dark:text-[#7edc83]">
                    {wpm} <span className="text-sm font-bold text-muted font-sans">từ / phút (WPM)</span>
                  </div>
                </div>

                <div className={cx('text-sm font-bold', wpmEval.color)}>
                  {wpmEval.rating}
                </div>
                <p className="text-xs text-ink leading-relaxed font-medium">
                  {wpmEval.description}
                </p>
              </div>
            )}

            {/* Article Passage with Blurring during idle */}
            <div
              className={cx(
                'rounded-2xl border border-line p-6 text-sm leading-relaxed text-ink transition-all font-serif',
                speedState === 'idle' && 'blur-xs select-none opacity-40'
              )}
            >
              {speedArticle.passage.split('\n\n').map((para, i) => (
                <p key={i} className="mb-3.5 last:mb-0 text-justify">
                  {para}
                </p>
              ))}
            </div>

            {/* Comprehension Quiz */}
            {speedState === 'finished' && (
              <div className="space-y-4 border-t border-line pt-4 animate-in fade-in">
                <h4 className="text-sm font-bold text-ink">
                  Kiểm tra độ hiểu bài sau khi đọc:
                </h4>

                {speedArticle.comprehensionQuiz.map((quiz, qIdx) => (
                  <div key={qIdx} className="rounded-2xl border border-line bg-surface-low p-4 space-y-2.5">
                    <p className="text-xs sm:text-sm font-bold text-ink">
                      {qIdx + 1}. {quiz.question}
                    </p>

                    <div className="space-y-1.5">
                      {quiz.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          onClick={() => {
                            // the first try shows the answer: only that one says something
                            if (quizAnswers[qIdx] !== undefined) return
                            record([{ collectionId: `doc:${speedArticle.title}`, itemId: quiz.question, correct: oIdx === quiz.correctIndex }], 'reading')
                            setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }}
                          className={cx(
                            'w-full text-left rounded-xl p-3 text-xs font-medium transition-all border cursor-pointer',
                            quizAnswers[qIdx] !== undefined && oIdx === quiz.correctIndex
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-bold'
                              : quizAnswers[qIdx] === oIdx
                                ? 'border-err bg-err/10 text-err font-bold'
                                : 'border-line bg-card hover:border-primary/60 text-ink'
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    {quizAnswers[qIdx] !== undefined && (
                      <div className="text-[11px] text-muted border-t border-line/60 pt-2 font-serif italic">
                        {quiz.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
