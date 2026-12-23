import { useState, useEffect, useMemo, useRef } from 'react'
import {
  CheckCircle2,
  AlertCircle,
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
  TFNG_DRILLS,
  SPEED_READING_ARTICLES,
  computeReadingWpm,
  evaluateWpmBand,
  isReadingCorrect,
  optionLetter,
  readingAnswer,
  type ReadingDrillPassage,
  type TFNGChoice,
  type SpeedReadingArticle,
} from '../../services/english/readingLab'
import { useTasks } from '../../services/english/englishTasks'
import { allPassages, duePassages, saveReadingScore, trackReading, useDueReading, useReadingScores } from '../../services/english/readingReview'
import { useProgress } from '../../features/learning/ProgressContext'
import { reportStorageError } from '../../services/storage/errors'
import { Button, useToast } from '../ui'
import { TaskBar } from './TaskBar'
import { useReportOpen, type OnOpen } from './useReportOpen'

/** `taskId`: the uploaded passage to open first; `review`: start with the questions answered wrong that are due. */
export function ReadingLab({ taskId, review, onOpen }: { taskId?: string; review?: boolean; onOpen?: OnOpen }) {
  const { record } = useProgress()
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
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)

  const passageIndex = Math.max(0, passages.findIndex((p) => p.id === passageId))
  const curPassage = passages[passageIndex]
  useReportOpen(round ? undefined : curPassage.id, onOpen)
  const openPassage = (id?: string) => {
    setPassageId(id)
    setUserAnswers({})
    setSubmitted(false)
  }

  const startReview = () => {
    const due = duePassages(everyPassage)
    setRound(due.length ? due : null)
    openPassage(due[0]?.id)
    return due.length > 0
  }
  const leaveReview = () => {
    setRound(null)
    openPassage()
  }

  const handleSelectAnswer = (qId: string, choice: string) => {
    if (submitted) return
    playMechSound('keydown')
    setUserAnswers((prev) => ({ ...prev, [qId]: choice }))
  }

  const handleCheckTfng = () => {
    setSubmitted(true)
    // a question left empty was not tried: it is neither counted nor scheduled
    const answered = curPassage.questions.filter((q) => userAnswers[q.id]?.trim())
    const results = answered.map((question) => ({ question, correct: isReadingCorrect(question, userAnswers[question.id]) }))
    const correctCount = results.filter((r) => r.correct).length
    if (results.length) {
      record(results.map((r) => ({ collectionId: `doc:${curPassage.title}`, itemId: r.question.statement, correct: r.correct })), 'reading')
      const stored = trackReading(curPassage.id, results) && (!!round || saveReadingScore(curPassage.id, correctCount, curPassage.questions.length))
      if (!stored) reportStorageError(new Error('Không lưu được kết quả bài đọc'))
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
  const [speedArticle] = useState<SpeedReadingArticle>(SPEED_READING_ARTICLES[0])
  const [speedState, setSpeedState] = useState<'idle' | 'reading' | 'finished'>('idle')
  const [speedElapsed, setSpeedElapsed] = useState(0)
  const [wpm, setWpm] = useState(0)
  const speedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({})
  const [quizChecked, setQuizChecked] = useState(false)

  const startSpeedReading = () => {
    setSpeedState('reading')
    setSpeedElapsed(0)
    setWpm(0)
    setQuizAnswers({})
    setQuizChecked(false)

    if (speedIntervalRef.current) clearInterval(speedIntervalRef.current)
    speedIntervalRef.current = setInterval(() => {
      setSpeedElapsed((e) => e + 1)
    }, 1000)
  }

  const finishSpeedReading = () => {
    if (speedIntervalRef.current) clearInterval(speedIntervalRef.current)
    setSpeedState('finished')
    const calculatedWpm = computeReadingWpm(speedArticle.wordCount, speedElapsed)
    setWpm(calculatedWpm)
    playSound('fanfare')
    fireConfetti()
    haptic('success')
  }

  useEffect(() => {
    return () => {
      if (speedIntervalRef.current) clearInterval(speedIntervalRef.current)
    }
  }, [])

  const wpmEval = evaluateWpmBand(wpm)

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Phòng Đọc IELTS</h2>
        <p className="text-sm text-muted">Đọc hiểu có lịch ôn câu sai & Đo tốc độ đọc WPM</p>
      </header>
      {/* Top Segmented Sub Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-2 rounded-2xl border border-line">
        <div className="flex items-center gap-1.5 p-1 bg-surface-low rounded-xl">
          <button
            onClick={() => setSubMode('tfng')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
              subMode === 'tfng'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Bookmark size={14} />
            <span>Đọc hiểu</span>
          </button>

          <button
            onClick={() => setSubMode('speed')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
              subMode === 'speed'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Gauge size={14} />
            <span>Đo tốc độ đọc WPM (Speed Reading)</span>
          </button>
        </div>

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
            <TaskBar skill="reading" selectedId={curPassage.id} onAdd={(t) => openPassage(t.id)} onDelete={() => openPassage()} />
          )}
          {!round && dueCount > 0 && (
            <Button onClick={startReview}>
              <RotateCcw size={15} /> Ôn {dueCount} câu đọc sai đến hạn
            </Button>
          )}
          {/* Passage Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {passages.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => openPassage(p.id)}
                className={cx(
                  'min-h-[44px] rounded-lg px-4 text-sm font-semibold transition-all cursor-pointer',
                  passageIndex === idx
                    ? 'bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                    : 'border border-line bg-card text-muted hover:border-primary/60'
                )}
              >
                Passage {idx + 1}: {TFNG_DRILLS.some((d) => d.id === p.id) ? p.academicField.split('&')[0] : p.title}
                {!round && scores[p.id] && ` · ${scores[p.id].correct}/${scores[p.id].total}`}
              </button>
            ))}
          </div>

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

              {curPassage.questions.map((q, idx) => {
                const userChoice = userAnswers[q.id]
                const isCorrect = isReadingCorrect(q, userChoice)

                return (
                  <div
                    key={q.id}
                    className={cx(
                      'rounded-2xl border-2 p-4 sm:p-5 space-y-3.5 transition-all bg-card',
                      submitted && isCorrect && 'border-[#1b6d24] bg-[#d6f5d6]/30 dark:bg-[#00390a]/30',
                      submitted && !isCorrect && 'border-[#ba1a1a] bg-[#ffdad6]/30 dark:bg-[#93000b]/30',
                      !submitted && 'border-line hover:border-primary/50'
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-semibold text-primary">
                        {idx + 1}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-ink leading-snug">
                        {q.statement}
                      </p>
                    </div>

                    {q.answers ? (
                      <input
                        value={userChoice ?? ''}
                        disabled={submitted}
                        onChange={(e) => setUserAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        aria-label={`Từ cần điền, câu ${idx + 1}`}
                        placeholder="Gõ từ cần điền"
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        className="min-h-[44px] w-full rounded-lg border border-line bg-card px-3 text-sm text-ink outline-none focus:border-primary"
                      />
                    ) : (
                    <div className={cx('grid gap-2 pt-1', !q.options && 'grid-cols-3')}>
                      {(q.options ? q.options.map((_, i) => optionLetter(i)) : ['TRUE', 'FALSE', 'NOT GIVEN'] satisfies TFNGChoice[]).map((c, i) => (
                        <button
                          key={c}
                          disabled={submitted}
                          onClick={() => handleSelectAnswer(q.id, c)}
                          className={cx(
                            'min-h-[44px] rounded-lg py-2.5 text-sm font-semibold transition-all cursor-pointer border',
                            q.options ? 'px-3 text-left' : 'text-center',
                            userChoice === c
                              ? 'bg-primary text-white dark:text-indigo-950 border-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                              : 'border-line bg-card text-muted hover:border-primary/60',
                            submitted && q.correct === c && 'bg-[#1b6d24] text-white border-[#1b6d24]',
                            submitted && userChoice === c && q.correct !== c && 'bg-[#ba1a1a] text-white border-[#ba1a1a]'
                          )}
                        >
                          {q.options ? `${c}. ${q.options[i]}` : c}
                        </button>
                      ))}
                    </div>
                    )}

                    {/* Feedback & In-depth Explanation */}
                    {submitted && (
                      <div className="rounded-xl border border-line bg-surface-low p-3.5 space-y-2 text-xs animate-in fade-in">
                        <div className="flex items-center gap-1.5 font-bold">
                          {isCorrect ? (
                            <span className="text-[#1b6d24] dark:text-[#7edc83] flex items-center gap-1">
                              <CheckCircle2 size={15} /> Đúng tuyệt đối
                            </span>
                          ) : (
                            <span className="text-[#ba1a1a] dark:text-[#ffb4ab] flex items-center gap-1">
                              <AlertCircle size={15} /> Đáp án đúng: {readingAnswer(q)}
                            </span>
                          )}
                        </div>
                        <p className="text-ink leading-relaxed font-sans">
                          {q.explanation || 'Đề này không có lời giải thích.'}
                        </p>
                        {q.referenceQuote && (
                          <div className="text-[11px] text-muted italic border-t border-line/60 pt-1.5 font-serif">
                            Trích dẫn văn bản: "{q.referenceQuote}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}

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
          <div className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                  IELTS SPEED READING LAB · {speedArticle.wordCount} TỪ
                </span>
                <h3 className="text-xl font-bold text-ink mt-0.5">
                  {speedArticle.title}
                </h3>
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
                            // the first check shows every answer: only that try says something
                            if (!quizChecked) record([{ collectionId: `doc:${speedArticle.title}`, itemId: quiz.question, correct: oIdx === quiz.correctIndex }], 'reading')
                            setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                            setQuizChecked(true)
                          }}
                          className={cx(
                            'w-full text-left rounded-xl p-3 text-xs font-medium transition-all border cursor-pointer',
                            quizAnswers[qIdx] === oIdx
                              ? 'border-primary bg-primary/10 text-indigo-950 dark:text-indigo-200 font-bold'
                              : 'border-line bg-card hover:border-primary/60 text-ink',
                            quizChecked && oIdx === quiz.correctIndex && 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold'
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    {quizChecked && (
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
