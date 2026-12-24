import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, ListChecks, Play, Share2, Timer } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { dailyActivity, streaks } from '../../services/stats'
import { loadSettings } from '../../services/storage/settings'
import { dayKey, pct } from '../../utils'
import { Card } from '../ui'
import ShareCard from '../ui/ShareCard'
import DailyGoal, { StreakCard } from './DailyGoal'

/** Page header (greeting + date) and the top row: today's call to action, daily-goal ring and streak. */
export default function WelcomeHero() {
  const { summary, activity } = useProgress()
  const [shareOpen, setShareOpen] = useState(false)
  const settings = loadSettings()
  const days = useMemo(() => dailyActivity(activity), [activity])
  const doneToday = days.get(dayKey(new Date()))?.items.size ?? 0
  const { current: streakDays } = streaks(days.keys())
  const goal = settings.dailyGoal
  const overall = pct(summary.mastered, summary.items)

  const { greeting, sub, dateText } = useMemo(() => {
    const now = new Date()
    const hour = now.getHours()
    let g = 'Cú đêm chăm chỉ'
    let s = 'Đừng quên ngủ đủ giấc để não bộ củng cố trí nhớ dài hạn nhé!'
    if (hour >= 5 && hour < 11) [g, s] = ['Chào buổi sáng', 'Khởi đầu ngày mới với một phiên ôn tập nhẹ nhàng!']
    else if (hour >= 11 && hour < 14) [g, s] = ['Chào buổi trưa', 'Dành vài phút ôn lại thẻ nhớ trước giờ nghỉ trưa nào.']
    else if (hour >= 14 && hour < 18) [g, s] = ['Chào buổi chiều', 'Tiếp tục duy trì nhịp độ học tập để bứt phá điểm số!']
    else if (hour >= 18 && hour < 22) [g, s] = ['Chào buổi tối', 'Thời điểm lý tưởng để củng cố kiến thức và làm bài thi thử.']
    const date = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
    return { greeting: g, sub: s, dateText: date }
  }, [])

  const due = summary.needReview

  return (
    <section aria-label="Tiến độ học hôm nay" className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-[28px] font-bold leading-9 tracking-tight text-ink text-balance lg:text-4xl lg:leading-[44px]">
            {greeting}, hôm nay bạn muốn học gì?
          </h1>
          <p className="text-base text-muted">
            <span className="capitalize">{dateText}</span> • Lịch ôn tập ngắt quãng Leitner (Hộp 1–5)
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-surface-low px-3 py-1 text-[13px] font-medium text-muted sm:self-auto">
          <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
          Lưu trữ cục bộ
        </span>
      </header>

      <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-12">
        <Card className="flex flex-col justify-between gap-6 p-6 md:col-span-12 xl:col-span-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={
                  due > 0
                    ? 'inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium tabular-nums text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                    : 'inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium tabular-nums text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200'
                }
              >
                <Clock size={13} />
                {due > 0 ? `${due} thẻ cần ôn hôm nay` : 'Không có thẻ cần ôn'}
              </span>
              <span className="text-[13px] font-medium text-muted tabular-nums">
                Hôm nay: {doneToday} / {goal} câu
              </span>
            </div>
            <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Phiên ôn tập ưu tiên</h2>
            <p className="text-base text-muted text-pretty">
              {sub} Bạn đã làm chủ <b className="font-semibold text-ink">{summary.mastered}</b> / {summary.items} câu ({overall}%)
              {streakDays > 0 && <> và đang giữ chuỗi {streakDays} ngày.</>}
              {streakDays === 0 && '.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/today"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-semibold text-white transition-colors duration-[120ms] hover:opacity-90 dark:text-indigo-950"
            >
              <Play size={18} fill="currentColor" />
              <span>Học hôm nay ngay{due > 0 ? ` (${due})` : ''}</span>
            </Link>
            <Link
              to="/today"
              state={{ quick: true }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line bg-surface-low px-5 text-[15px] font-semibold text-ink transition-colors duration-[120ms] hover:bg-surface-hover"
            >
              <Timer size={18} className="text-primary" />
              <span>Học nhanh 5 phút</span>
            </Link>
            <Link
              to="/exam"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line bg-surface-low px-5 text-[15px] font-semibold text-ink transition-colors duration-[120ms] hover:bg-surface-hover"
            >
              <ListChecks size={18} className="text-primary" />
              <span>Thi thử theo môn</span>
            </Link>
            <button
              onClick={() => setShareOpen(true)}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-primary transition-colors duration-[120ms] hover:bg-primary/10"
              title="Tạo ảnh chia sẻ tiến độ học tập (Story / Vuông)"
            >
              <Share2 size={17} />
              <span>Chia sẻ thành tích</span>
            </button>
          </div>
        </Card>

        <div className="md:col-span-6 xl:col-span-3">
          <DailyGoal />
        </div>
        <div className="md:col-span-6 xl:col-span-3">
          <StreakCard />
        </div>
      </div>

      <ShareCard
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        stats={{
          mastered: summary.mastered,
          total: summary.items,
          streak: streakDays,
          studiedToday: doneToday,
        }}
      />
    </section>
  )
}
