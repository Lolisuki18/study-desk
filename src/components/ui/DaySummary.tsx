import { useMemo } from 'react'
import { Medal } from 'lucide-react'
import { useBadges } from '../../features/learning/useBadges'
import { useProgress } from '../../features/learning/ProgressContext'
import { newlyReached, TIERS } from '../../services/badges'
import { dailyActivity, streaks } from '../../services/stats'
import { loadSettings } from '../../services/storage/settings'
import { cx, dayKey } from '../../utils'

/** Where today stands after a session or quiz: the daily goal, the streak and the badges earned since `badgesBefore`. */
export default function DaySummary({ tiles = [], badgesBefore }: { tiles?: { label: string; value: number }[]; badgesBefore: Record<string, number> | null }) {
  const { activity } = useProgress()
  const days = useMemo(() => dailyActivity(activity), [activity])
  const today = days.get(dayKey(new Date()))?.items.size ?? 0
  const goal = loadSettings().dailyGoal
  const fresh = newlyReached(useBadges(), badgesBefore)
  const all = [...tiles, { label: 'Mục tiêu hôm nay', value: `${today}/${goal}` }, { label: 'Chuỗi ngày học', value: streaks(days.keys()).current }]
  return (
    <>
      <dl className={cx('mt-5 grid grid-cols-2 gap-2', tiles.length ? 'sm:grid-cols-4' : 'mx-auto max-w-sm')}>
        {all.map((t) => (
          <div key={t.label} className="flex flex-col-reverse rounded-xl bg-surface-low px-2 py-3">
            <dt className="text-xs text-muted">{t.label}</dt>
            <dd className="text-xl font-bold tabular-nums text-ink">{t.value}</dd>
          </div>
        ))}
      </dl>
      {today >= goal && <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">Bạn đã đạt mục tiêu hôm nay.</p>}
      {fresh.map((b) => (
        <p key={b.id} className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
          <Medal size={16} /> Huy hiệu mới: {b.title} ({TIERS[b.tier]})
        </p>
      ))}
    </>
  )
}
