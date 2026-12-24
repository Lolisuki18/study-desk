import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useDueListening } from '../services/english/listeningReview'
import { useDueReading } from '../services/english/readingReview'
import { ArrowLeft, BookOpen, CalendarClock, Headphones, CheckCircle2, Layers, ListChecks, Sparkles, XCircle, PartyPopper, Lightbulb, Timer } from 'lucide-react'
import type { Entry } from '../types'
import { allEntries, liveProgress, uploadedFirst } from '../data'
import NewFromSelect from '../components/dashboard/NewFromSelect'
import { useExamRows } from '../components/dashboard/useExamRows'
import { useProgress } from '../features/learning/ProgressContext'
import { buildToday, REVIEW_CAP } from '../services/review/today'
import { dailyActivity, dueForecast, fmtMinutes } from '../services/stats'
import { loadSettings } from '../services/storage/settings'
import { availableKinds, buildQuiz, type Question } from '../services/quiz/generate'
import FlashcardSession from '../components/flashcards/FlashcardSession'
import QuizRunner from '../components/quiz/QuizRunner'
import { Button, Card, PageHeader, ProgressBar } from '../components/ui'
import { cx, dayKey } from '../utils'

/** Rough time per card or question, used only for the estimate on this page. */
const SECONDS_PER_ITEM = 25
/** The quick session: the most urgent cards that fit in 5 minutes. */
const QUICK = (5 * 60) / SECONDS_PER_ITEM

type Run = { kind: 'cards'; entries: Entry[] } | { kind: 'quiz'; qs: Question[]; n: number }

/** One-button daily session: due cards, then cards answered wrong, then new cards up to the daily goal. */
export default function TodayPage() {
  const { loaded, progress, activity, get, summary } = useProgress()
  const quick = !!(useLocation().state as { quick?: boolean } | null)?.quick
  const [run, setRun] = useState<Run | null>(null)
  const [, reload] = useState(0) // settings are read from localStorage at every render
  const settings = loadSettings()
  const skillReviews = [
    { tab: 'listening', icon: Headphones, n: useDueListening(), what: 'câu nghe', action: 'Nghe lại' },
    { tab: 'reading', icon: BookOpen, n: useDueReading(), what: 'câu đọc hiểu', action: 'Đọc lại' },
  ].filter((r) => r.n > 0)
  const doneToday = useMemo(() => dailyActivity(activity).get(dayKey(new Date()))?.items.size ?? 0, [activity])
  const goalLeft = Math.max(0, settings.dailyGoal - doneToday)

  const plan = useMemo(
    () => buildToday({ entries: allEntries(uploadedFirst()), progress: get, goalLeft, examDates: settings.examDates, newFrom: settings.newFrom }),
    // `progress` is the invalidation key; `get` reads it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [progress, goalLeft, settings.newFrom],
  )
  const examRows = useExamRows(settings.examDates).filter((r) => r.daysLeft >= 0)
  // cards that fall due tomorrow or the day after: a short revision now keeps them from lapsing
  const soon = useMemo(() => dueForecast(liveProgress(progress), 3), [progress])
  const total = plan.due.length + plan.wrong.length + plan.fresh.length
  const todayEntries = useMemo(() => [...plan.due, ...plan.wrong, ...plan.fresh], [plan])

  const startQuick = () => setRun({ kind: 'cards', entries: todayEntries.slice(0, QUICK) })
  useEffect(() => {
    if (loaded && quick && todayEntries.length) startQuick()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the saved progress is there
  }, [loaded])

  const startTodayQuiz = () => {
    const qs = buildQuiz(todayEntries, {
      count: todayEntries.length,
      kinds: availableKinds(todayEntries).filter((k) => k !== 'match'),
      randomize: true,
      distractorPool: allEntries(),
    })
    if (qs.length) setRun({ kind: 'quiz', qs, n: 0 })
  }

  if (run)
    return (
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => setRun(null)}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} /> Quay lại kế hoạch học hôm nay
        </button>
        {run.kind === 'cards' ? (
          <FlashcardSession entries={run.entries} mode="review" />
        ) : (
          <QuizRunner
            key={run.n}
            questions={run.qs}
            mode="practice"
            exitLabel="Về kế hoạch hôm nay"
            onExit={() => setRun(null)}
            onRetry={(qs) => setRun({ kind: 'quiz', qs: qs.map((q) => ({ ...q, id: `${q.id}r` })), n: run.n + 1 })}
          />
        )}
      </div>
    )

  const rows = [
    {
      icon: CalendarClock,
      iconColor: 'bg-[#ffdea5] text-[#5d4200] dark:bg-[#5d4200] dark:text-[#ffdea5]',
      label: 'Thẻ đến hạn ôn tập SRS',
      hint: 'Đã hết khoảng nghỉ của hộp Leitner (1, 3, 7, 14, 30 ngày)',
      n: plan.due.length,
    },
    {
      icon: XCircle,
      iconColor: 'bg-[#ffdad6] text-[#93000b] dark:bg-[#93000b] dark:text-[#ffdad6]',
      label: 'Câu từng trả lời sai / đã đánh dấu',
      hint: 'Lần gần nhất làm sai hoặc bạn chủ động gắn cờ ôn lại',
      n: plan.wrong.length,
    },
    {
      icon: Sparkles,
      iconColor: 'bg-primary/10 text-primary',
      label: 'Thẻ kiến thức mới',
      hint: 'Bù cho đủ mục tiêu ngày. Học từ mới của bộ này trước, hết thì sang các bộ khác:',
      n: plan.fresh.length,
      extra: <NewFromSelect onChange={() => reload((n) => n + 1)} />,
    },
  ]
  // every answer is saved at once, so a session left half way continues here: what was rated is no longer in the plan
  const resuming = doneToday > 0 && total > 0
  const backlog = summary.needReview - plan.due.length - plan.wrong.length

  return (
    <div className="mx-auto max-w-[1040px] space-y-8">
      <PageHeader
        title="Kế hoạch học hôm nay"
        subtitle="Hệ thống tự động ghép phiên tối ưu: thẻ đến hạn trước, câu sai, rồi thẻ mới cho đủ mục tiêu ngày"
      />

      <div className="grid items-stretch gap-5 lg:grid-cols-12">
      {/* Progress towards Daily Goal Card */}
      <Card className={cx("p-5 sm:p-6", examRows.length > 0 ? "lg:col-span-5" : "lg:col-span-12")}>
        <div className="flex items-center justify-between text-sm mb-3">
          <span className="text-lg font-semibold text-ink">Tiến độ mục tiêu ngày</span>
          <span className="text-base font-semibold text-primary tabular-nums">
            {doneToday} / {settings.dailyGoal} câu ({Math.min(100, Math.round((doneToday / settings.dailyGoal) * 100))}%)
          </span>
        </div>
        <ProgressBar value={(doneToday / settings.dailyGoal) * 100} className="h-3" />
        <div className="mt-2 text-xs text-muted flex justify-between items-center">
          <span>
            {goalLeft > 0 ? (
              <>Cần học thêm <b className="text-ink">{goalLeft}</b> câu để đạt chỉ tiêu hôm nay.</>
            ) : (
              <span className="text-ok font-semibold">Đã hoàn thành mục tiêu ngày hôm nay <PartyPopper size={15} className="ml-1 inline" /></span>
            )}
          </span>
          <Link to="/settings" className="font-semibold text-primary hover:underline">
            Chỉnh mục tiêu
          </Link>
        </div>
      </Card>

      {examRows.length > 0 && (
        <Card className="p-5 sm:p-6 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-lg font-semibold text-ink">Hạn mức theo ngày thi</span>
            <Link to="/" className="text-xs font-semibold text-primary hover:underline">
              Đổi ngày thi
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {examRows.map((r) => (
              <li key={r.subject} className="rounded-xl border border-line bg-surface-low p-3 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate font-semibold text-ink">{r.subject}</span>
                  <span className={cx('shrink-0 font-semibold tabular-nums', r.daysLeft <= 3 ? 'text-amber-700 dark:text-amber-400' : 'text-primary')}>
                    {r.daysLeft === 0 ? 'Thi hôm nay' : `Còn ${r.daysLeft} ngày`}
                  </span>
                </div>
                <div className="mt-1 text-muted">
                  {r.left > 0 ? (
                    <>Cần học thêm <b className="text-ink">{r.left}</b> câu hôm nay (chỉ tiêu {r.perDay}/ngày, chưa thuộc {r.notMastered}/{r.total}).</>
                  ) : (
                    <span className="font-semibold text-ok">Đã đủ chỉ tiêu hôm nay.</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      </div>

      {/* Ordered queue: due → wrong → new */}
      <section aria-label="Thứ tự học được đề xuất" className="space-y-3">
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Thứ tự học được đề xuất</h2>
        {rows.map(({ icon: Icon, iconColor, label, hint, n, extra }, i) => {
          const current = n > 0 && rows.findIndex((r) => r.n > 0) === i
          return (
            <div
              key={label}
              className={cx(
                'flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card p-4 sm:p-5 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none',
                current ? 'border-2 border-primary' : 'border-line',
                n === 0 && 'opacity-60',
              )}
            >
              <span
                className={cx(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-semibold tabular-nums',
                  current ? 'bg-primary text-white dark:text-indigo-950' : 'bg-surface-hover text-ink',
                )}
              >
                {i + 1}
              </span>
              <div className={cx('hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:flex', iconColor)}>
                <Icon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-ink">{label}</div>
                <div className="mt-0.5 text-sm leading-relaxed text-muted">{hint}</div>
              </div>
              <div className="text-2xl font-bold tabular-nums text-ink">{n}</div>
              {extra && <div className="basis-full">{extra}</div>}
            </div>
          )
        })}
      </section>

      {skillReviews.map(({ tab, icon: Icon, n, what, action }) => (
        <Link
          key={tab}
          to={`/english?tab=${tab}`}
          state={{ review: true }}
          className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 text-sm text-ink hover:border-primary/60"
        >
          <Icon size={20} className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <b>{n} {what} từng làm sai</b> đã đến hạn ôn
          </span>
          <span className="shrink-0 font-semibold text-primary">{action}</span>
        </Link>
      ))}

      {soon[1] + soon[2] > 0 && (
        <p className="text-xs text-muted">
          <CalendarClock size={13} className="mr-1 inline text-amber-500" />
          Sắp đến hạn: <b className="text-ink">{soon[1]}</b> thẻ vào ngày mai và <b className="text-ink">{soon[2]}</b> thẻ vào ngày kia. Học hôm nay xong sớm thì không bị dồn lại.
        </p>
      )}

      {backlog > 0 && (
        <p className="text-xs text-muted italic">
          <Lightbulb size={13} className="mr-1 inline text-amber-500" /> Còn {backlog} thẻ cần ôn nữa được giữ lại cho phiên tiếp theo (mỗi phiên giới hạn tối đa {REVIEW_CAP} thẻ ôn để tránh quá tải não bộ).
        </p>
      )}

      {resuming && (
        <p className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-sm text-ink">
          Bạn đã học <b>{doneToday}</b> câu hôm nay. Thẻ đã chấm không lặp lại: phiên này tiếp tục từ phần còn lại, nên bạn có thể thoát giữa chừng và quay lại bất cứ lúc nào.
        </p>
      )}

      {total > 0 && (
        <p className="text-xs text-muted">
          Ước tính khoảng <b className="text-ink">{fmtMinutes(Math.max(1, Math.round((total * SECONDS_PER_ITEM) / 60)))}</b> cho {total} mục (giả định {SECONDS_PER_ITEM} giây mỗi mục, chỉ để tham khảo).
        </p>
      )}

      {/* Start Button Area: Dual Mode */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button
          variant="primary"
          disabled={!total}
          className="px-6 py-3 text-sm sm:text-base font-semibold cursor-pointer"
          onClick={() => setRun({ kind: 'cards', entries: todayEntries })}
        >
          <Layers size={18} />
          <span>{resuming ? 'Tiếp tục ôn bằng Thẻ' : 'Ôn bằng Thẻ'} ({total})</span>
        </Button>

        <Button
          disabled={!total}
          className="px-6 py-3 text-sm sm:text-base font-semibold text-primary hover:bg-primary/5 cursor-pointer"
          onClick={startTodayQuiz}
        >
          <ListChecks size={18} />
          <span>{resuming ? 'Tiếp tục bằng Trắc nghiệm' : 'Làm Trắc nghiệm'} ({total})</span>
        </Button>

        {total > QUICK && (
          <Button className="px-6 py-3 text-sm sm:text-base font-semibold cursor-pointer" onClick={startQuick}>
            <Timer size={18} />
            <span>Chỉ 5 phút ({QUICK})</span>
          </Button>
        )}

        {!total && (
          <div className="flex items-center gap-2 text-sm font-semibold text-ok">
            <CheckCircle2 size={18} />
            <span>Bạn đã hoàn thành sạch sẽ mọi thẻ cần ôn hôm nay!</span>
          </div>
        )}
      </div>
    </div>
  )
}
