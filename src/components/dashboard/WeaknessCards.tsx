import { useMemo } from 'react'
import { collections } from '../../data'
import { useProgress } from '../../features/learning/ProgressContext'
import { accuracyByDayPart, accuracyByItemType, MIN_ANSWERS, type Bucket } from '../../services/weakness'
import { cx } from '../../utils'
import { Card } from '../ui'

function Bars({ rows }: { rows: Bucket[] }) {
  return (
    <ul className="space-y-2.5">
      {rows.map((b) => {
        const pct = Math.round(b.rate * 100)
        return (
          <li key={b.label} className="text-xs">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="font-semibold text-ink">{b.label}</span>
              <span className="text-muted">
                <b className={cx(pct >= 70 ? 'text-ok' : pct >= 50 ? 'text-amber-700 dark:text-amber-400' : 'text-err')}>{pct}%</b> đúng · {b.total} lượt
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="img" aria-label={`${b.label}: ${pct}% đúng`}>
              <div className={cx('h-full rounded-full', pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500')} style={{ width: `${pct}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Where answers go wrong: by kind of question and by time of day. Needs some history to say anything. */
export default function WeaknessCards() {
  const { activity } = useProgress()
  const byType = useMemo(() => accuracyByItemType(activity, collections), [activity])
  const byPart = useMemo(() => accuracyByDayPart(activity), [activity])
  const weakest = byPart.length > 1 ? [...byPart].sort((a, b) => a.rate - b.rate)[0] : null
  const best = byPart.length > 1 ? [...byPart].sort((a, b) => b.rate - a.rate)[0] : null

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-4">
        <h3 className="mb-3 text-sm font-bold text-ink">Theo loại câu hỏi</h3>
        {byType.length ? <Bars rows={byType} /> : <p className="text-xs text-muted">Cần ít nhất {MIN_ANSWERS} lượt trả lời mỗi loại câu để thống kê.</p>}
      </Card>
      <Card className="p-4">
        <h3 className="mb-3 text-sm font-bold text-ink">Theo giờ trong ngày</h3>
        {byPart.length ? (
          <>
            <Bars rows={byPart} />
            {weakest && best && weakest.label !== best.label && (
              <p className="mt-3 text-[11px] text-muted">
                Bạn làm tốt nhất vào <b className="text-ink">{best.label}</b>, kém nhất vào <b className="text-ink">{weakest.label}</b>. Số liệu chỉ mang tính tham khảo.
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-muted">Cần ít nhất {MIN_ANSWERS} lượt trả lời trong một khung giờ để thống kê.</p>
        )}
      </Card>
    </div>
  )
}
