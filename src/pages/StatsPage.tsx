import { useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AppIcon from '../components/ui/AppIcon'
import { ArrowRight, Medal } from 'lucide-react'
import { collections, liveProgress } from '../data'
import { collectionStats, useProgress } from '../features/learning/ProgressContext'
import { accuracyByCollection, addDays, dailyActivity, dueForecast, fmtMinutes, streaks, studyMinutesByDay } from '../services/stats'
import { pomodoroLog } from '../services/pomodoro'
import { loadSettings } from '../services/storage/settings'
import { TIERS } from '../services/badges'
import { useBadges } from '../features/learning/useBadges'
import RecentActivity from '../components/dashboard/RecentActivity'
import SkillCards from '../components/dashboard/SkillCards'
import WeekRecapCard from '../components/dashboard/WeekRecapCard'
import WeaknessCards from '../components/dashboard/WeaknessCards'
import ExamHistory from '../components/quiz/ExamHistory'
import { Card, PageHeader, ProgressBar, Stat } from '../components/ui'
import { cx, dayKey, pct } from '../utils'

const WEEKS = 18
const heat = (n: number) => (n === 0 ? 'bg-surface-hover' : n < 10 ? 'bg-primary/25' : n < 30 ? 'bg-primary/55' : 'bg-primary')

const TIER_CLS = [
  'bg-surface-hover text-slate-500 dark:text-slate-400',
  'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
  'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100',
  'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
]

export default function StatsPage() {
  const { summary, progress, activity, exams } = useProgress()
  const quiz = activity.filter((a) => a.kind === 'quiz')
  const quizOk = quiz.filter((a) => a.result === 'correct').length
  const acc = quiz.length ? `${pct(quizOk, quiz.length)}%` : '—'

  const byDay = useMemo(() => dailyActivity(activity), [activity])
  const streak = useMemo(() => streaks(byDay.keys()), [byDay])
  const accuracy = useMemo(() => accuracyByCollection(activity), [activity])
  const forecast = useMemo(() => dueForecast(liveProgress(progress), 7), [progress])
  const minutes = useMemo(() => studyMinutesByDay(activity, exams), [activity, exams])
  const pomo = pomodoroLog()
  const goal = loadSettings().dailyGoal
  const today = new Date()
  const goalDays = [...byDay.values()].filter((d) => d.items.size >= goal).length

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6)
    return { key: dayKey(d), label: d.toLocaleDateString('vi-VN', { weekday: 'short' }), n: byDay.get(dayKey(d))?.answers ?? 0, min: minutes.get(dayKey(d)) ?? 0 }
  })
  const maxN = Math.max(1, ...days.map((d) => d.n))
  const maxMin = Math.max(1, ...days.map((d) => d.min))
  const todayKey = dayKey(today)
  const weekMin = days.reduce((s, d) => s + d.min, 0)

  // heatmap: whole weeks (Mon → Sun), ending with the current week
  const monday = addDays(today, -((today.getDay() + 6) % 7) - (WEEKS - 1) * 7)
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = addDays(monday, i)
    return { d, key: dayKey(d), n: byDay.get(dayKey(d))?.answers ?? 0, future: d.getTime() > today.getTime() }
  })

  const next = forecast.map((n, i) => {
    const d = addDays(today, i)
    return { n, label: i === 0 ? 'Hôm nay' : d.toLocaleDateString('vi-VN', { weekday: 'short' }) }
  })
  const maxDue = Math.max(1, ...forecast)

  const badges = useBadges()
  const unlockedBadges = badges.filter((b) => b.tier > 0).length
  const toBadges = useSearchParams()[0].get('muc') === 'huy-hieu'
  const badgesRef = useRef<HTMLDivElement>(null)
  // an effect, not a ref callback: the Layout first puts a new page at its top
  useEffect(() => {
    if (toBadges) badgesRef.current?.scrollIntoView()
  }, [toBadges])

  if (!activity.length && !exams.length && !progress.size)
    return (
      <div>
        <PageHeader title="Thống kê" />
        <Card className="space-y-4 p-6">
          <p className="text-sm text-ink">Chưa có gì để thống kê. Trả lời vài câu đầu tiên, trang này sẽ có biểu đồ học tập, điểm yếu và huy hiệu của bạn.</p>
          <Link to="/today" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:opacity-90 dark:text-indigo-950">
            Học ngay <ArrowRight size={16} />
          </Link>
        </Card>
      </div>
    )

  return (
    <div>
      <PageHeader title="Thống kê" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Đã học" value={summary.studied} hint={`/ ${summary.items} mục`} />
        <Stat label="Đã thuộc" value={summary.mastered} tone="ok" />
        <Stat label="Cần ôn" value={summary.needReview} tone={summary.needReview ? 'err' : undefined} />
        <Stat label="Độ chính xác quiz" value={acc} hint={`${quizOk}/${quiz.length} câu đúng`} />
        <Stat label="Chuỗi ngày học" value={streak.current} hint="ngày học" tone={streak.current ? 'ok' : undefined} />
        <Stat label="Chuỗi dài nhất" value={streak.longest} hint="ngày" />
        <Stat label="Số ngày đã học" value={byDay.size} />
        <Stat label="Ngày đạt mục tiêu" value={goalDays} hint={`mục tiêu ${goal} câu/ngày`} />
      </div>

      <WeekRecapCard />
      <SkillCards />

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Hoạt động 7 ngày</h2>
      <Card className="flex h-40 items-end gap-3 p-4">
        {days.map((d) => (
          <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="font-mono text-xs tabular-nums text-ink">{d.n || ''}</span>
            <div className="w-full max-w-10 rounded-t bg-emerald-600/80" style={{ height: `${(d.n / maxN) * 100}%`, minHeight: d.n ? 3 : 0 }} />
            <span className="text-xs text-muted">{d.label}</span>
          </div>
        ))}
      </Card>

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Thời gian học 7 ngày (ước tính)</h2>
      <Card className="flex h-40 items-end gap-3 p-4">
        {days.map((d) => (
          <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="font-mono text-xs tabular-nums text-ink">{d.min ? `${d.min}p` : ''}</span>
            <div className="w-full max-w-10 rounded-t bg-primary" style={{ height: `${(d.min / maxMin) * 100}%`, minHeight: d.min ? 3 : 0 }} />
            <span className="text-xs text-muted">{d.label}</span>
          </div>
        ))}
      </Card>
      <p className="mt-2 text-xs text-muted">
        Hôm nay {fmtMinutes(minutes.get(todayKey) ?? 0)} · 7 ngày {fmtMinutes(weekMin)} · Pomodoro hôm nay: {pomo[todayKey]?.count ?? 0} phiên ({pomo[todayKey]?.minutes ?? 0} phút tập trung). Thời gian
        học được suy ra từ khoảng cách giữa các lần trả lời (nghỉ quá 5 phút không tính) cộng thời gian làm bài thi thử, nên chỉ là ước tính.
      </p>

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Lịch học {WEEKS} tuần gần đây</h2>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
            {cells.map((c) => (
              <div
                key={c.key}
                title={c.future ? '' : `${c.d.toLocaleDateString('vi-VN')}: ${c.n} lượt trả lời`}
                className={cx('h-4 w-4 rounded-[3px]', c.future ? 'bg-transparent' : heat(c.n))}
              />
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <span>Ít</span>
          {[0, 1, 10, 30].map((n) => (
            <span key={n} className={cx('h-3 w-3 rounded-[3px]', heat(n))} />
          ))}
          <span>Nhiều</span>
          <span className="ml-3">Mỗi ô là một ngày, mỗi cột là một tuần (Thứ 2 ở trên cùng). Màu: 1–9, 10–29, từ 30 lượt trả lời.</span>
        </div>
      </Card>

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Số thẻ đến hạn ôn trong 7 ngày tới</h2>
      <Card className="flex h-40 items-end gap-3 p-4">
        {next.map((d, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="font-mono text-xs tabular-nums text-ink">{d.n || ''}</span>
            <div className={cx('w-full max-w-10 rounded-t', i === 0 ? 'bg-amber-500' : 'bg-primary')} style={{ height: `${(d.n / maxDue) * 100}%`, minHeight: d.n ? 3 : 0 }} />
            <span className="text-xs text-muted">{d.label}</span>
          </div>
        ))}
      </Card>
      <p className="mt-2 text-xs text-muted">“Hôm nay” gồm cả thẻ đã quá hạn. Dự báo chỉ tính các thẻ bạn đã học, chưa gồm thẻ mới.</p>

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Điểm yếu của bạn</h2>
      <WeaknessCards />

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Lịch sử thi thử</h2>
      <ExamHistory limit={12} />

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Tiến độ và độ chính xác theo bộ học</h2>
      <Card className="divide-y divide-line">
        {collections.map((c) => {
          const st = collectionStats(c.id, c.items.map((i) => i.id), progress)
          const a = accuracy.get(c.id)
          const rate = a ? pct(a.correct, a.total) : null
          return (
            <div key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1 basis-48 truncate">{c.title}</div>
              <div className="w-32 md:w-48">
                <ProgressBar value={pct(st.mastered, st.total)} />
              </div>
              <div className="w-28 text-right text-xs text-muted">
                {st.mastered}/{st.total} đã thuộc
              </div>
              <div
                className={cx('w-24 text-right text-xs font-semibold', rate === null ? 'text-muted' : rate >= 70 ? 'text-ok' : rate >= 50 ? 'text-amber-700 dark:text-amber-400' : 'text-err')}
                title={a ? `${a.correct}/${a.total} lượt trả lời đúng` : 'Chưa làm câu nào'}
              >
                {rate === null ? '—' : `đúng ${rate}%`}
              </div>
            </div>
          )
        })}
      </Card>

      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Hoạt động gần đây</h2>
      <RecentActivity limit={15} />

      {/* Huy hiệu & Cột mốc */}
      <div ref={badgesRef} className="mb-3 mt-10 flex scroll-mt-20 items-center justify-between">
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink flex items-center gap-2">
          <Medal size={20} className="text-primary" />
          <span>Huy hiệu & Cột mốc học tập</span>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
            {unlockedBadges}/{badges.length} đã mở khóa
          </span>
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {badges.map((b) => (
          <Card
            key={b.id}
            className={cx(
              'p-4 transition-all relative overflow-hidden',
              b.tier > 0 && 'border-primary/40 bg-primary/5',
            )}
          >
            <div className="flex items-start gap-3">
              <span className={cx('shrink-0 rounded-2xl p-2.5', TIER_CLS[b.tier])}>
                <AppIcon name={b.icon} size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={cx('font-semibold text-sm', 'text-ink')}>
                    {b.title}
                  </span>
                  {b.tier > 0 && <span className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', TIER_CLS[b.tier])}>{TIERS[b.tier]}</span>}
                </div>
                <p className="mt-0.5 text-xs text-muted leading-snug">{b.desc}</p>
                <div className="mt-2.5">
                  <div className="flex justify-between text-xs text-muted mb-1 font-semibold">
                    <span>{b.tier === 3 ? 'Đã đủ 3 mốc' : `Mốc ${TIERS[b.tier + 1]}`}</span>
                    <span className="font-mono">{Math.min(b.value, b.target)}/{b.target} {b.unit}</span>
                  </div>
                  <ProgressBar value={b.tier === 3 ? 100 : Math.min(100, Math.floor((b.value / b.target) * 100))} className="h-1.5" />
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
