import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Coffee, Flame, Medal, PartyPopper } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { useBadges } from '../../features/learning/useBadges'
import { dailyActivity, REST_EVERY, streaks } from '../../services/stats'
import { loadSettings, saveSettings } from '../../services/storage/settings'
import { cx, dayKey } from '../../utils'
import { Card } from '../ui'
import { suggestDailyGoal } from '../../services/examPlan'
import { useExamRows } from './useExamRows'

const RING_R = 42
const RING_C = 2 * Math.PI * RING_R

/** Today's progress towards the daily goal (distinct items studied) as a ring, with the goal editable inline. */
export default function DailyGoal() {
  const { activity, summary } = useProgress()
  const [goal, setGoal] = useState(() => loadSettings().dailyGoal)
  const days = useMemo(() => dailyActivity(activity), [activity])
  const done = days.get(dayKey(new Date()))?.items.size ?? 0
  const left = Math.max(0, goal - done)
  const ratio = Math.min(1, done / goal)
  const suggested = suggestDailyGoal(useExamRows())

  const change = (v: number) => {
    const g = Math.max(1, Math.min(999, v || 1))
    setGoal(g)
    saveSettings({ ...loadSettings(), dailyGoal: g })
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-4 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink">Mục tiêu hôm nay</h2>
        <span className="text-sm font-medium text-primary tabular-nums">{Math.round(ratio * 100)}%</span>
      </div>

      <div className="flex items-center justify-center">
        <div className="relative flex h-[108px] w-[108px] items-center justify-center">
          <svg
            className="h-[108px] w-[108px] -rotate-90"
            viewBox="0 0 100 100"
            role="img"
            aria-label={`Tiến độ mục tiêu ngày ${done} trên ${goal} câu`}
          >
            <circle cx="50" cy="50" r={RING_R} fill="none" strokeWidth="9" className="stroke-surface-hover" />
            <circle
              cx="50"
              cy="50"
              r={RING_R}
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C * (1 - ratio)}
              className="stroke-primary transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[22px] font-semibold leading-tight text-ink tabular-nums">
              {done}/{goal}
            </span>
            <span className="text-xs text-muted">câu</span>
          </div>
        </div>
      </div>

      <div className="space-y-2 text-center">
        <p className="text-sm text-muted tabular-nums">
          {left > 0 ? (
            <>Còn <b className="font-semibold text-ink">{left}</b> câu để đạt mục tiêu</>
          ) : (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              Đã đạt mục tiêu <PartyPopper size={15} className="ml-1 inline" />
            </span>
          )}
        </p>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
          Chỉ tiêu
          <input
            type="number"
            min={1}
            max={999}
            value={goal}
            onChange={(e) => change(Number(e.target.value))}
            className="w-16 rounded-lg border border-line bg-card px-2 py-1 text-right text-xs font-semibold text-ink outline-none focus:border-primary"
            aria-label="Số câu cần học mỗi ngày"
          />
          câu/ngày
        </label>
        {suggested !== null && suggested !== goal && (
          <button
            type="button"
            onClick={() => change(suggested)}
            title={`Theo ngày thi đã đặt, nên học khoảng ${suggested} câu/ngày`}
            className="mx-auto block cursor-pointer rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
          >
            Theo ngày thi: dùng {suggested}
          </button>
        )}
        <Link to="/today" className="block text-xs font-semibold text-primary hover:underline">
          {summary.needReview > 0 ? `${summary.needReview} thẻ cần ôn` : 'Xem kế hoạch hôm nay'}
        </Link>
      </div>
    </Card>
  )
}

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

/** Current streak, the personal best and the last seven days as a strip of ticks. */
export function StreakCard() {
  const { activity } = useProgress()
  const days = useMemo(() => dailyActivity(activity), [activity])
  const { current, longest, rests, restDays } = streaks(days.keys())
  const badges = useBadges()
  const strip = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i))
      return { key: dayKey(d), label: WEEKDAY[d.getDay()], today: i === 6 }
    })
  }, [])

  return (
    <Card className="flex h-full flex-col justify-between gap-4 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink">Chuỗi ngày học</h2>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
          <Flame size={17} className={current ? 'fill-current' : ''} />
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-4xl font-bold leading-none tracking-tight text-ink tabular-nums">{current}</span>
          <span className="text-base text-muted">ngày học</span>
        </div>
        <p className="text-sm text-muted tabular-nums">Kỷ lục cá nhân: {longest} ngày</p>
        <p className="text-xs leading-relaxed text-muted" title={`Mỗi ${REST_EVERY} ngày học được 1 ngày nghỉ. Lỡ một ngày thì ngày nghỉ tự được dùng và chuỗi không mất.`}>
          {rests > 0 ? `Còn ${rests} ngày nghỉ: lỡ một ngày vẫn giữ chuỗi` : `Học thêm ${REST_EVERY - (current % REST_EVERY)} ngày để có 1 ngày nghỉ giữ chuỗi`}
        </p>
      </div>

      <div className="grid grid-cols-7 gap-1" aria-label="7 ngày gần nhất">
        {strip.map((d) => {
          const studied = days.has(d.key)
          const rested = restDays.has(d.key)
          return (
            <div key={d.key} className="flex flex-col items-center gap-1">
              <span
                className={cx(
                  'flex h-6 w-6 items-center justify-center rounded-full',
                  studied
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                    : rested
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                      : d.today
                      ? 'border-2 border-primary'
                      : 'bg-surface-hover',
                )}
                title={studied ? 'Đã học' : rested ? 'Ngày nghỉ, chuỗi được giữ' : d.today ? 'Hôm nay chưa học' : 'Chưa học'}
              >
                {studied && <Check size={13} strokeWidth={3} />}
                {rested && <Coffee size={13} aria-hidden="true" />}
              </span>
              <span className={cx('text-xs', d.today ? 'font-semibold text-primary' : 'text-muted')}>{d.label}</span>
            </div>
          )
        })}
      </div>
      <Link to="/statistics?muc=huy-hieu" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
        <Medal size={14} /> Huy hiệu: {badges.filter((b) => b.tier > 0).length}/{badges.length}
      </Link>
    </Card>
  )
}
