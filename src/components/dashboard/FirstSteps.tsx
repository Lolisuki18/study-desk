import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { loadSettings, saveSettings } from '../../services/storage/settings'
import { cx } from '../../utils'
import { Card } from '../ui'
import NewFromSelect from './NewFromSelect'

const DISMISSED = 'psh.first_steps.dismissed'
const wasDismissed = () => {
  try {
    return localStorage.getItem(DISMISSED) === '1'
  } catch {
    return false
  }
}
const GOALS = [
  { n: 10, label: 'Nhẹ nhàng' },
  { n: 30, label: 'Đều đặn' },
  { n: 60, label: 'Tăng tốc' },
]

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">{n}</span>
        {title}
      </h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  )
}

/** Three steps for a learner who has not studied anything yet. Gone for good after the first answer, or when closed. */
export default function FirstSteps({ onGoal }: { onGoal: () => void }) {
  const { loaded, activity, progress } = useProgress()
  const [dismissed, setDismissed] = useState(wasDismissed)
  const [, reload] = useState(0)
  const [goal, setGoal] = useState(() => loadSettings().dailyGoal)
  if (!loaded || dismissed || activity.length > 0 || progress.size > 0) return null

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED, '1')
    } catch {
      /* it comes back next time */
    }
    setDismissed(true)
  }
  const choice = 'inline-flex min-h-[40px] cursor-pointer items-center rounded-xl border px-3 text-sm font-semibold'
  const plain = 'border-line bg-card text-ink hover:border-primary/60'
  const strong = 'border-primary bg-primary text-white dark:text-indigo-950'

  return (
    <Card className="space-y-4 border-primary/40 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Bắt đầu trong 3 bước</h2>
        <button type="button" onClick={dismiss} aria-label="Đóng hướng dẫn" className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center text-muted hover:text-ink">
          <X size={18} />
        </button>
      </div>
      <ol className="grid gap-5 md:grid-cols-3">
        <Step n={1} title="Mỗi ngày bạn muốn học bao nhiêu câu?">
          {GOALS.map((g) => (
            <button
              key={g.n}
              type="button"
              aria-pressed={goal === g.n}
              onClick={() => {
                saveSettings({ ...loadSettings(), dailyGoal: g.n })
                setGoal(g.n)
                onGoal()
              }}
              className={cx(choice, goal === g.n ? strong : plain)}
            >
              {g.n} · {g.label}
            </button>
          ))}
        </Step>
        <Step n={2} title="Học bộ nào?">
          <NewFromSelect onChange={() => reload((n) => n + 1)} />
          <Link to="/import" className={cx(choice, plain)}>Tải bộ của bạn</Link>
        </Step>
        <Step n={3} title="Học những câu đầu tiên">
          <Link to="/today" className={cx(choice, strong)}>Học ngay</Link>
        </Step>
      </ol>
    </Card>
  )
}
