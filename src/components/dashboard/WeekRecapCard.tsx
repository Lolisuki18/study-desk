import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { liveProgress } from '../../data'
import { useProgress } from '../../features/learning/ProgressContext'
import { weekRecap } from '../../services/weekRecap'
import { Card } from '../ui'

const SKILL = { listening: 'Nghe', reading: 'Đọc', speaking: 'Nói', writing: 'Viết' }

export default function WeekRecapCard() {
  const { activity, progress, summary } = useProgress()
  const r = useMemo(() => weekRecap(activity, [...liveProgress(progress)], summary.needReview), [activity, progress, summary.needReview])
  const skill = r.weakSkill && SKILL[r.weakSkill]
  const next = {
    start: { text: '7 ngày qua bạn chưa học. Bắt đầu lại bằng một phiên ngắn.', label: 'Học 5 phút', to: '/today', quick: true },
    review: { text: `Có ${summary.needReview} thẻ đang chờ ôn. Ôn bớt trước khi học thẻ mới.`, label: 'Ôn ngay', to: '/today', quick: false },
    days: { text: `Học đều quan trọng hơn học nhiều: tuần tới thử học ${r.days + 1} ngày, ngày bận thì 5 phút.`, label: 'Học 5 phút', to: '/today', quick: true },
    skill: { text: `Kỹ năng ${skill} đang ít luyện nhất. Tuần tới làm một bài ${skill}.`, label: `Luyện ${skill}`, to: `/english?tab=${r.weakSkill}`, quick: false },
    keep: { text: 'Bạn đang học đều. Giữ nhịp này trong tuần tới.', label: 'Học hôm nay', to: '/today', quick: false },
  }[r.next]
  const change = r.days - r.daysBefore
  return (
    <section>
      <h2 className="mb-3 mt-10 text-[22px] font-semibold leading-[30px] text-ink">Tổng kết 7 ngày qua</h2>
      <Card className="space-y-4 p-5">
        <ul className="space-y-1.5 text-sm text-ink">
          <li>
            Bạn học <b>{r.days}/7 ngày</b>
            {r.daysBefore > 0 && <span className="text-muted">, {change === 0 ? 'bằng' : change > 0 ? `nhiều hơn ${change} ngày so với` : `ít hơn ${-change} ngày so với`} 7 ngày trước đó</span>}.
          </li>
          <li>
            Học <b>{r.fresh} thẻ mới</b>
            {r.fresh > 0 && <>, trong đó <b>{r.mastered} thẻ</b> đã thuộc</>}.
          </li>
          {skill && <li>Kỹ năng tiếng Anh ít luyện nhất: <b>{skill}</b>.</li>}
        </ul>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-low p-3">
          <p className="min-w-0 flex-1 basis-56 text-sm text-ink"><b>Việc nên làm tiếp:</b> {next.text}</p>
          <Link to={next.to} state={next.quick ? { quick: true } : undefined} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:opacity-90 dark:text-indigo-950">
            {next.label} <ArrowRight size={15} />
          </Link>
        </div>
      </Card>
    </section>
  )
}
