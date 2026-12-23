import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Headphones, Mic, PenTool } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { skillStats, type SkillStat } from '../../services/skillStats'
import { MIN_ANSWERS } from '../../services/weakness'
import { pct } from '../../utils'
import { Card } from '../ui'

const SKILL = {
  listening: { label: 'Nghe', icon: Headphones },
  reading: { label: 'Đọc', icon: BookOpen },
  speaking: { label: 'Nói', icon: Mic },
  writing: { label: 'Viết', icon: PenTool },
}

/** Listening and reading have right answers; speaking and writing only have practice. */
function describe({ kind, week, before }: SkillStat): { value: string; hint: string; change: string } {
  if (kind === 'speaking' || kind === 'writing')
    return {
      value: `${week.days} ngày`,
      hint: kind === 'speaking' ? `${week.answers} lượt luyện` : `${week.answers} bài đủ số từ`,
      change: before.days ? `7 ngày trước đó: ${before.days} ngày` : '',
    }
  const rate = pct(week.correct, week.answers)
  const enough = week.answers >= MIN_ANSWERS && before.answers >= MIN_ANSWERS
  const diff = rate - pct(before.correct, before.answers)
  return {
    value: week.answers ? `${rate}% đúng` : 'Chưa luyện',
    hint: `${week.answers} câu`,
    change: !enough ? '' : diff === 0 ? 'Bằng 7 ngày trước đó' : `${diff > 0 ? 'Tăng' : 'Giảm'} ${Math.abs(diff)} điểm % so với 7 ngày trước đó`,
  }
}

export default function SkillCards() {
  const { activity } = useProgress()
  const stats = useMemo(() => skillStats(activity), [activity])
  if (!stats.length) return null
  return (
    <section>
      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Kỹ năng tiếng Anh, 7 ngày qua</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => {
          const { label, icon: Icon } = SKILL[s.kind]
          const { value, hint, change } = describe(s)
          return (
            <Link key={s.kind} to={`/english?tab=${s.kind}`} className="block">
              <Card className="h-full space-y-1 p-4 hover:border-primary/60">
                <div className="flex items-center gap-2 text-sm font-semibold text-muted">
                  <Icon size={16} className="text-primary" /> {label}
                </div>
                <div className="text-lg font-bold text-ink">{value}</div>
                <div className="text-xs text-muted">{hint}</div>
                {change && <div className="text-xs text-muted">{change}</div>}
              </Card>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
