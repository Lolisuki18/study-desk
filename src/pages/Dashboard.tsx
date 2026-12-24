import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, CheckCircle2, Library, RefreshCw } from 'lucide-react'
import { collections, recentDecks } from '../data'
import { useProgress } from '../features/learning/ProgressContext'
import CollectionCard from '../components/dashboard/CollectionCard'
import ExamPlan from '../components/dashboard/ExamPlan'
import BackupNotice from '../components/dashboard/BackupNotice'
import FirstSteps from '../components/dashboard/FirstSteps'
import Readiness from '../components/dashboard/Readiness'
import WelcomeHero from '../components/dashboard/WelcomeHero'
import { Empty, Stat } from '../components/ui'
import { pct } from '../utils'

export default function Dashboard() {
  const { summary, activity } = useProgress()
  const [goalChanges, setGoalChanges] = useState(0)
  const overall = pct(summary.mastered, summary.items)

  return (
    <div className="space-y-8">
      {/* 1. Hero Welcome & Motivational Card */}
      <FirstSteps onGoal={() => setGoalChanges((n) => n + 1)} />
      {/* the key makes it read the goal chosen above */}
      <WelcomeHero key={goalChanges} />

      <BackupNotice />

      {/* 2. Key Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Stat
          label="Bộ học"
          value={summary.collections}
          hint="Đã nạp vào hệ thống"
          icon={<Library size={18} />}
        />
        <Stat
          label="Tổng câu hỏi"
          value={summary.items}
          hint="Mục kiến thức"
          icon={<BookOpen size={18} />}
        />
        <Stat
          label="Đã thành thạo"
          value={summary.mastered}
          tone="ok"
          hint={`${overall}% tổng nội dung`}
          icon={<CheckCircle2 size={18} className="text-emerald-500" />}
        />
        <Link to="/review" className="block">
          <Stat
            label="Cần ôn tập"
            value={summary.needReview}
            tone={summary.needReview ? 'err' : undefined}
            hint="Đến lịch ôn, từng sai hoặc đã đánh dấu"
            icon={<RefreshCw size={18} className={summary.needReview ? 'text-rose-500' : 'text-muted'} />}
          />
        </Link>
      </div>

      {/* 3. Today: goal, then exam readiness and the plan towards the exam dates */}
      <ExamPlan />
      <Readiness />

      {/* 4. The decks studied last (two on a phone); the full list is the page /collections */}
      <section className="pt-2">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Bộ học gần đây</h2>
            <p className="text-sm text-muted">Học tiếp bằng thẻ hoặc trắc nghiệm</p>
          </div>
          <Link
            to="/collections"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Xem tất cả ({collections.length}) <ArrowRight size={12} className="inline -mt-0.5" />
          </Link>
        </div>
        {collections.length ? (
          <div className="grid grid-cols-1 gap-6 max-md:[&>:nth-child(n+3)]:hidden md:grid-cols-2">
            {recentDecks(activity).map((c) => (
              <CollectionCard key={c.id} c={c} />
            ))}
          </div>
        ) : (
          <Empty>Chưa có bộ học nào.</Empty>
        )}
      </section>
    </div>
  )
}
