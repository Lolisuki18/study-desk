import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Clock, Volume2 } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { useTasks } from '../../services/english/englishTasks'
import { formDialogue, isSection1AnswerCorrect } from '../../services/english/listeningLab'
import { getLessons } from '../../services/english/listeningLessons'
import { trackListening } from '../../services/english/listeningReview'
import { buildMiniTest, clearMiniDraft, loadMiniDraft, MINI_TEST_ID, saveMiniDraft } from '../../services/english/miniTest'
import { isReadingCorrect } from '../../services/english/readingLab'
import { allPassages } from '../../services/english/readingReview'
import { badgeStore } from '../../services/badges'
import { reportStorageError } from '../../services/storage/errors'
import { cx } from '../../utils'
import { speakEnglishParts, stopSpeaking } from '../../utils/speech'
import { fmtTime } from '../quiz/quizParts'
import { Button, Card, ConfirmDialog, useToast } from '../ui'
import DaySummary from '../ui/DaySummary'
import { ReadingQuestionCard } from './ReadingQuestionCard'
import { useCountdown } from '../../utils/useCountdown'
import { useRecordReading } from './useRecordReading'

/** Short timed test: 5 things to hear (once each) and 2 passages. Nothing is marked before the end. An unfinished one is continued. */
export function IeltsMiniTest({ onExit }: { onExit: () => void }) {
  const { record, addExam, activity } = useProgress()
  const recordReading = useRecordReading()
  const { toast } = useToast()
  const tasks = useTasks()
  const [draft] = useState(loadMiniDraft)
  const [test] = useState(() => draft?.test ?? buildMiniTest(getLessons(), allPassages(tasks), activity))
  // the time already used counts, the time away does not
  const [startedAt] = useState(() => Date.now() - (draft ? test.minutes * 60 - draft.left : 0) * 1000)
  /** 0 = listening, then one step per passage */
  const [step, setStep] = useState(draft?.step ?? 0)
  const [heard, setHeard] = useState<number[]>(draft?.heard ?? [])
  const [typed, setTyped] = useState<Record<number, string>>(draft?.typed ?? {})
  const [answers, setAnswers] = useState<Record<string, string>>(draft?.answers ?? {})
  const [done, setDone] = useState(false)
  const [ask, setAsk] = useState<'submit' | 'exit' | null>(null)
  const [saved, setSaved] = useState(true)
  const [badgesBefore] = useState(badgeStore.get)
  /** the question being read out: starting another one would cut it off, and each is heard only once */
  const [playing, setPlaying] = useState<number | null>(null)
  const finished = useRef(false)
  const gone = useRef(false)
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true // before the voice is stopped: that also reports an end
      stopSpeaking()
    }
  }, [])
  useEffect(() => {
    if (playing === null) return
    // a browser voice that never reports its end must not lock the other questions for good
    const t = setTimeout(() => setPlaying(null), 45_000)
    return () => clearTimeout(t)
  }, [playing])

  // the same question id can exist in two passages
  const answerOf = (passageId: string, questionId: string) => answers[`${passageId}|${questionId}`]
  const heardRight = (i: number) => isSection1AnswerCorrect(typed[i] ?? '', test.listening[i].item.answer)
  const listeningScore = test.listening.filter((_, i) => heardRight(i)).length
  const readingQuestions = test.reading.flatMap((p) => p.questions.map((question) => ({ p, question })))
  const readingScore = readingQuestions.filter(({ p, question }) => isReadingCorrect(question, answerOf(p.id, question.id))).length
  const total = test.listening.length + readingQuestions.length
  /** numbers of the unanswered questions of each part */
  const empty = [
    test.listening.flatMap((_, i) => (typed[i]?.trim() ? [] : [i + 1])),
    ...test.reading.map((p) => p.questions.flatMap((q, i) => (answerOf(p.id, q.id)?.trim() ? [] : [i + 1]))),
  ]

  const finish = () => {
    if (finished.current) return
    finished.current = true
    clearMiniDraft()
    stopSpeaking()
    // a question left empty costs its point, but it was not tried: it is not scheduled for review
    const tried = test.listening.flatMap((q, i) => (typed[i]?.trim() ? [{ ...q, correct: heardRight(i) }] : []))
    if (tried.length) record(tried.map((q) => ({ collectionId: `nghe:${q.from}`, itemId: `Bài nghe: ${q.item.label}`, correct: q.correct })), 'listening')
    if (!tried.map((q) => trackListening({ form: q.item }, q.accent, q.correct)).every(Boolean)) reportStorageError(new Error('Không lưu được lịch ôn câu nghe'))
    for (const p of test.reading)
      recordReading(
        p,
        p.questions.flatMap((question) => {
          const a = answerOf(p.id, question.id)
          return a?.trim() ? [{ question, correct: isReadingCorrect(question, a) }] : []
        }),
      )
    const correct = listeningScore + readingScore
    addExam({
      ts: new Date().toISOString(),
      collectionId: MINI_TEST_ID,
      title: 'Bài ngắn Nghe + Đọc',
      total,
      correct,
      score10: Math.round((correct / total) * 100) / 10,
      durationSec: Math.round((Date.now() - startedAt) / 1000),
      limitSec: test.minutes * 60,
    })
    setDone(true)
    setAsk(null)
    window.scrollTo({ top: 0 })
  }
  const { left, toggle } = useCountdown(draft?.left ?? test.minutes * 60, finish, true)
  const save = () => finished.current || saveMiniDraft({ test, typed, answers, heard, step, left })
  // every second too, so the clock goes on from where it was
  useEffect(() => void save())

  const listen = (i: number) => {
    const { item, accent } = test.listening[i]
    let started = false
    setHeard((h) => [...h, i])
    setPlaying(i)
    speakEnglishParts(formDialogue(item), {
      accent,
      rate: 0.9,
      onPart: () => (started = true),
      onEnd: () => {
        setPlaying(null)
        if (started || finished.current || gone.current) return
        // the browser refused to speak: nothing was heard, so the one go is given back
        setHeard((h) => h.filter((x) => x !== i))
        toast.error('Không phát được tiếng. Bạn kiểm tra loa rồi bấm Nghe lại nhé.')
      },
    })
  }
  const go = (s: number) => {
    setStep(s)
    window.scrollTo({ top: 0 })
  }
  const steps = ['Nghe', ...test.reading.map((_, i) => `Đọc ${i + 1}`)]
  const visible = (s: number) => done || step === s

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {done ? (
        <Card className="space-y-3 p-5 sm:p-7">
          <h1 className="text-xl font-bold text-ink">Kết quả bài ngắn Nghe + Đọc</h1>
          {left <= 0 && <p className="text-sm font-semibold text-err">Hết giờ, bài đã được nộp.</p>}
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
            <span>
              Nghe: <b className="text-lg text-ink">{listeningScore}/{test.listening.length}</b>
            </span>
            <span>
              Đọc: <b className="text-lg text-ink">{readingScore}/{readingQuestions.length}</b>
            </span>
          </div>
          <p className="text-sm text-muted">Bài ít câu nên không quy đổi ra band được. Câu trả lời sai đã vào Sổ câu sai và lịch ôn; câu bỏ trống thì không.</p>
          <DaySummary badgesBefore={badgesBefore} />
          <Button variant="primary" onClick={onExit}>
            Về trang Thi thử
          </Button>
        </Card>
      ) : (
        <div className="sticky top-16 z-20 flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-card p-2 shadow-xs md:top-2">
          <button type="button" onClick={() => {
              setSaved(save())
              setAsk('exit')
            }} aria-label="Thoát bài thi" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-muted hover:text-ink">
            <ArrowLeft size={18} />
          </button>
          {steps.map((s, i) => (
            <button
              key={s}
              type="button"
              aria-pressed={step === i}
              onClick={() => go(i)}
              className={cx('min-h-10 cursor-pointer rounded-xl px-3 text-sm font-semibold', step === i ? 'bg-primary text-white dark:text-indigo-950' : 'text-muted hover:text-ink')}
            >
              {s}
            </button>
          ))}
          <span className={cx('ml-auto inline-flex items-center gap-1.5 px-2 font-mono text-sm font-bold tabular-nums', left <= 60 ? 'text-err' : 'text-ink')}>
            <Clock size={15} /> {fmtTime(left)}
          </span>
        </div>
      )}

      {visible(0) && (
        <Card className="space-y-4 p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-ink">Phần Nghe</h2>
          {!done && <p className="text-sm text-muted">Mỗi câu chỉ nghe được một lần, như khi thi thật. Nhớ bật loa trước.</p>}
          <ol className="space-y-4">
            {test.listening.map(({ item }, i) => (
              <li key={i} className="space-y-2 border-t border-line pt-4 first:border-t-0 first:pt-0">
                <label htmlFor={`mini-${i}`} className="block text-sm font-semibold text-ink">
                  {i + 1}. {item.label}
                </label>
                <div className="flex flex-wrap gap-2">
                  {!done && (
                    <Button
                      disabled={playing !== null || heard.includes(i)}
                      onClick={() => listen(i)}
                    >
                      <Volume2 size={16} /> {playing === i ? 'Đang đọc…' : heard.includes(i) ? 'Đã nghe' : 'Nghe'}
                    </Button>
                  )}
                  <input
                    id={`mini-${i}`}
                    value={typed[i] ?? ''}
                    disabled={done}
                    onChange={(e) => setTyped((t) => ({ ...t, [i]: e.target.value }))}
                    placeholder={done ? 'Bỏ trống' : 'Gõ thông tin nghe được'}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className={cx(
                      'min-h-[44px] min-w-0 flex-1 basis-48 rounded-lg border bg-card px-3 text-sm text-ink outline-none focus:border-primary',
                      !done ? 'border-line' : heardRight(i) ? 'border-ok' : 'border-err',
                    )}
                  />
                </div>
                {done && (
                  <p className="text-sm text-muted">
                    <b className={heardRight(i) ? 'text-ok' : 'text-err'}>{heardRight(i) ? 'Đúng' : `Đáp án: ${item.answer}`}</b> · "{item.spokenText}"
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}

      {test.reading.map(
        (p, pi) =>
          visible(pi + 1) && (
            <div key={p.id} className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
              <Card className="space-y-4 p-5 sm:p-7">
                <h2 className="text-lg font-semibold text-ink">{p.title}</h2>
                <div className="space-y-4 font-serif text-sm leading-relaxed text-ink">
                  {p.passage.split(/\n+/).map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              </Card>
              <div className="space-y-4">
                {p.questions.map((q, i) => (
                  <ReadingQuestionCard
                    key={q.id}
                    q={q}
                    idx={i}
                    value={answerOf(p.id, q.id)}
                    revealed={done}
                    onChange={(v) => setAnswers((a) => ({ ...a, [`${p.id}|${q.id}`]: v }))}
                  />
                ))}
              </div>
            </div>
          ),
      )}

      {!done && (
        <div className="flex">{/* left: the scroll-to-top button covers the right corner on a phone */}
          {step < steps.length - 1 ? (
            <Button variant="primary" onClick={() => go(step + 1)}>
              Phần tiếp theo
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setAsk('submit')}>
              Nộp bài
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={ask === 'submit'}
        onClose={() => setAsk(null)}
        onConfirm={() => {
          toggle() // stops the clock
          finish()
        }}
        title="Nộp bài?"
        description={
          empty.some((e) => e.length)
            ? `Bạn còn ${empty.flat().length} câu chưa trả lời.\n\n${steps.flatMap((s, i) => (empty[i].length ? [`${s}: câu ${empty[i].join(', ')}`] : [])).join('\n')}`
            : 'Bạn đã trả lời hết các câu.'
        }
        confirmText="Nộp bài"
        cancelText="Làm tiếp"
      />
      <ConfirmDialog
        open={ask === 'exit'}
        onClose={() => setAsk(null)}
        onConfirm={onExit}
        tone="danger"
        title="Thoát bài thi?"
        description={saved ? 'Bài được lưu lại, đồng hồ dừng cho tới khi bạn làm tiếp.' : 'Trình duyệt không lưu được bài này, thoát ra là mất câu trả lời.'}
        confirmText="Thoát"
        cancelText="Làm tiếp"
      />
    </div>
  )
}
