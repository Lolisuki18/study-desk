import type { LucideIcon } from 'lucide-react'
import { cx } from '../../utils'

/** The parts of an English room. Equal columns on a phone, so every part is visible without swiping: keep labels short. */
export function RoomTabs<T extends string>({ tabs, active, onChange }: { tabs: { id: T; label: string; icon: LucideIcon }[]; active: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label="Chọn phần luyện" className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-surface-low p-1 sm:inline-grid">
      {tabs.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={active === id}
          onClick={() => onChange(id)}
          className={cx(
            'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-1 text-xs font-bold transition-all sm:px-4',
            active === id ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none' : 'text-muted hover:text-ink',
          )}
        >
          <Icon size={14} className="hidden shrink-0 sm:block" />
          {label}
        </button>
      ))}
    </div>
  )
}
