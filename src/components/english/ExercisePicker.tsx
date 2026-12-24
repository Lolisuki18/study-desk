import { cx } from '../../utils'

/** The exercises of a room, or the subjects of a page: one select on a phone, so the exercise itself starts on the first screen; buttons from `sm` up. */
export function ExercisePicker({ label, items, value, onPick }: { label: string; items: { id: string; label: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onPick(e.target.value)}
        className="min-h-11 w-full cursor-pointer rounded-xl border border-line bg-card px-3 text-sm font-semibold text-ink outline-none focus:border-primary sm:hidden"
      >
        {items.map((i) => (
          <option key={i.id} value={i.id}>{i.label}</option>
        ))}
      </select>
      <div className="hidden flex-wrap items-center gap-2 sm:flex">
        {items.map((i) => (
          <button
            key={i.id}
            type="button"
            aria-pressed={i.id === value}
            onClick={() => onPick(i.id)}
            className={cx(
              'min-h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold transition-all',
              i.id === value ? 'bg-primary text-white dark:text-indigo-950' : 'border border-line bg-card text-muted hover:border-primary/60',
            )}
          >
            {i.label}
          </button>
        ))}
      </div>
    </>
  )
}
