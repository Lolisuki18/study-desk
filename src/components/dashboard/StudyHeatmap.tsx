import { useMemo } from 'react'
import { useProgress } from '../../features/learning/ProgressContext'
import { addDays, dailyActivity } from '../../services/stats'
import { cx, dayKey } from '../../utils'
import { Card } from '../ui'

const WEEKS = 12
const LEVEL_CLASS = [
  'bg-surface-hover border border-line/40',
  'bg-primary/25',
  'bg-primary/55',
  'bg-primary',
]

/** Answers per day over the last 12 weeks (Mon → Sun columns, current week last). */
export default function StudyHeatmap() {
  const { activity } = useProgress()
  const { cells, week, perDay } = useMemo(() => {
    const byDay = dailyActivity(activity)
    const today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())
    const monday = addDays(today, -((today.getDay() + 6) % 7) - (WEEKS - 1) * 7)
    const all = Array.from({ length: WEEKS * 7 }, (_, i) => {
      const d = addDays(monday, i)
      return { key: dayKey(d), n: byDay.get(dayKey(d))?.answers ?? 0, future: d.getTime() > today.getTime(), d }
    })
    const max = Math.max(1, ...all.map((c) => c.n))
    const last7 = all.filter((c) => !c.future).slice(-7).reduce((s, c) => s + c.n, 0)
    const past = all.filter((c) => !c.future)
    const total = past.reduce((s, c) => s + c.n, 0)
    return {
      cells: all.map((c) => ({ ...c, level: c.n === 0 ? 0 : Math.min(3, Math.ceil((3 * c.n) / max)) })),
      week: last7,
      perDay: past.length ? Math.round(total / past.length) : 0,
    }
  }, [activity])

  return (
    <section aria-labelledby="heatmap-heading">
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 id="heatmap-heading" className="text-[22px] font-semibold leading-[30px] text-ink">
              Nhịp độ ôn tập 12 tuần qua
            </h2>
            <p className="text-[13px] font-medium text-muted tabular-nums">
              {week} câu trong 7 ngày gần nhất • Trung bình {perDay} câu/ngày
            </p>
          </div>
          <div className="flex items-center gap-1.5" aria-label="Chú thích mức độ học">
            <span className="text-xs text-muted">Ít</span>
            {LEVEL_CLASS.map((c, i) => (
              <span key={i} className={cx('h-4 w-4 rounded-sm', c)} />
            ))}
            <span className="text-xs text-muted">Nhiều</span>
          </div>
        </div>
        <div className="overflow-x-auto pb-1">
          <div
            className="grid grid-flow-col justify-start gap-1"
            style={{ gridAutoColumns: '32px', gridTemplateRows: 'repeat(7, 24px)' }}
            role="img"
            aria-label="Biểu đồ nhiệt tần suất học tập 12 tuần"
          >
            {cells.map((c) => (
              <span
                key={c.key}
                title={c.future ? undefined : `${c.d.toLocaleDateString('vi-VN')}: ${c.n} câu`}
                className={cx('h-full w-full rounded-sm', c.future ? 'opacity-0' : LEVEL_CLASS[c.level])}
              />
            ))}
          </div>
        </div>
      </Card>
    </section>
  )
}
