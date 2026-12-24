import { useEffect, useMemo } from 'react'
import { useToast } from '../../components/ui/Toast'
import { TIERS, badgeStore, computeBadges, newlyReached } from '../../services/badges'
import { loadSettings } from '../../services/storage/settings'
import { useStarred } from '../../services/storage/starred'
import { useProgress } from './ProgressContext'

export function useBadges() {
  const { progress, activity, exams, summary } = useProgress()
  const starredCount = useStarred().starred.size
  const reached = badgeStore.use()
  const { dailyGoal } = loadSettings()
  return useMemo(
    () => computeBadges({ progress, activity, exams, studiedCount: summary.studied, masteredCount: summary.mastered, starredCount, dailyGoal }, reached),
    [progress, activity, exams, summary.studied, summary.mastered, starredCount, dailyGoal, reached],
  )
}

/** Remembers the badges reached and announces new ones. Renders nothing. */
export function BadgeWatcher() {
  const { loaded } = useProgress()
  const badges = useBadges()
  const { toast } = useToast()
  useEffect(() => {
    if (!loaded) return
    const before = badgeStore.get()
    const fresh = newlyReached(badges, before)
    // the first look only takes stock: badges earned long ago are not news
    if (before && !fresh.length) return
    if (!badgeStore.set({ ...before, ...Object.fromEntries(badges.map((b) => [b.id, b.tier])) })) return // not saved: announcing it would repeat after every answer
    if (fresh.length > 2) toast.success(`Bạn vừa có ${fresh.length} huy hiệu mới. Xem ở trang Thống kê.`)
    else fresh.forEach((b) => toast.success(`Huy hiệu mới: ${b.title} (${TIERS[b.tier]})`))
    // `toast` is a new object on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, badges])
  return null
}
