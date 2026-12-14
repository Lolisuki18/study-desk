import { Link } from 'react-router-dom'
import { CalendarRange, Flame, Languages } from 'lucide-react'
import { cx } from '../../utils'

const LINKS = [
  { to: '/english', icon: Languages, label: 'IELTS & Tiếng Anh', hint: 'Dictation, collocations', tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400' },
  { to: '/survival', icon: Flame, label: 'Sinh tồn 3 mạng', hint: '15 giây/câu', tone: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400' },
  { to: '/timeline', icon: CalendarRange, label: 'Trục thời gian', hint: 'Xếp sự kiện theo năm', tone: 'text-sky-600 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-400' },
]

/** Compact shortcuts to the extra practice modes (one row, no marketing copy). */
export default function FeatureLinks() {
  return (
    <nav aria-label="Chế độ luyện tập khác" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {LINKS.map(({ to, icon: Icon, label, hint, tone }) => (
        <Link
          key={to}
          to={to}
          className="group flex items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-2.5 transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm dark:hover:border-indigo-700"
        >
          <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tone)}>
            <Icon size={18} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-ink">{label}</span>
            <span className="block truncate text-xs text-muted">{hint}</span>
          </span>
        </Link>
      ))}
    </nav>
  )
}
