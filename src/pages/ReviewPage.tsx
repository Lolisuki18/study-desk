import { useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, CalendarClock, CircleHelp, Skull, XCircle } from 'lucide-react'
import { allEntries, collections, entriesFor } from '../data'
import { useProgress } from '../features/learning/ProgressContext'
import { isLeech, priority, reviewReasons, type ReviewReason } from '../services/review/srs'
import FlashcardSession from '../components/flashcards/FlashcardSession'
import { Card, Empty, PageHeader } from '../components/ui'

const CATS: { id: ReviewReason | 'all' | 'leech'; label: string; hint: string; icon: typeof CircleHelp }[] = [
  { id: 'all', label: 'Tất cả cần ôn', hint: 'Ưu tiên mục khó nhất trước', icon: CalendarClock },
  { id: 'unknown', label: 'Chưa biết', hint: 'Mục bạn đánh dấu chưa biết', icon: CircleHelp },
  { id: 'incorrect', label: 'Làm sai', hint: 'Lần gần nhất trả lời sai', icon: XCircle },
  { id: 'marked', label: 'Đã đánh dấu', hint: 'Mục bạn đã đánh dấu', icon: Bookmark },
  { id: 'due', label: 'Đến hạn', hint: 'Đã đến lịch ôn, không tính câu làm sai', icon: CalendarClock },
  { id: 'leech', label: 'Thẻ ngoan cố', hint: 'Sai từ 4 lần mà vẫn chưa nhớ: hãy học bằng mẹo riêng', icon: Skull },
]

export default function ReviewPage() {
  const { category } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const { progress, get } = useProgress()
  const cid = sp.get('c') ?? ''

  // Queue snapshot for the *whole* page; recomputed when progress changes but only used for counts.
  const scoped = useMemo(() => (cid ? entriesFor(cid) : allEntries()), [cid])
  const withReasons = scoped
    .map((e) => ({ e, p: progress.get(`${e.collection.id}::${e.item.id}`) }))
    .map((x) => ({ ...x, reasons: reviewReasons(x.p) }))
    .filter((x) => x.reasons.length)

  const leechCount = scoped.filter((e) => isLeech(progress.get(`${e.collection.id}::${e.item.id}`))).length
  const counts = Object.fromEntries(
    CATS.map((c) => [c.id, c.id === 'all' ? withReasons.length : c.id === 'leech' ? leechCount : withReasons.filter((x) => x.reasons.includes(c.id as ReviewReason)).length]),
  )

  const queue = useMemo(() => {
    if (!category) return []
    const now = new Date()
    if (category === 'leech')
      return scoped
        .map((e) => ({ e, p: get(e.collection.id, e.item.id) }))
        .filter((x) => isLeech(x.p))
        .sort((a, b) => b.p!.incorrect - a.p!.incorrect)
        .map((x) => x.e)
    return scoped
      .map((e) => ({ e, p: get(e.collection.id, e.item.id) }))
      .filter((x) => x.p && (category === 'all' ? reviewReasons(x.p).length > 0 : reviewReasons(x.p).includes(category as ReviewReason)))
      .sort((a, b) => priority(b.p!, now) - priority(a.p!, now))
      .map((x) => x.e)
    // snapshot when entering a category
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, scoped])

  if (category)
    return (
      <div className="mx-auto max-w-3xl">
        <Link to={`/review${cid ? `?c=${cid}` : ''}`} className="mb-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
          <ArrowLeft size={14} /> Ôn tập
        </Link>
        <PageHeader title={`Ôn tập · ${CATS.find((c) => c.id === category)?.label ?? category}`} subtitle="Đã nhớ → lên hộp Leitner; Quên → về hộp 1" />
        <FlashcardSession key={category + cid} entries={queue} mode="review" />
      </div>
    )

  return (
    <div className="mx-auto max-w-[1040px] space-y-6">
      <PageHeader
        title="Ôn tập ngắt quãng (SRS)"
        subtitle="Chọn chế độ ôn tập phù hợp với mục tiêu hiện tại (Leitner 5 hộp: 1 · 3 · 7 · 14 · 30 ngày)"
        actions={
          <select
            value={cid}
            onChange={(e) => nav(e.target.value ? `/review?c=${e.target.value}` : '/review')}
            aria-label="Lọc theo bộ học"
            className="min-h-[44px] w-full max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink sm:w-auto"
          >
            <option value="">Tất cả bộ học</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        }
      />
      {counts.all === 0 && (
        <div className="mb-4">
          <Empty>Chưa có mục nào cần ôn. Hãy học Flashcards hoặc làm Quiz — các mục sai/chưa biết sẽ xuất hiện ở đây.</Empty>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATS.map(({ id, label, hint, icon: Icon }) => (
          <Link key={id} to={counts[id] ? `/review/${id}${cid ? `?c=${cid}` : ''}` : '#'} className={counts[id] ? '' : 'pointer-events-none opacity-50'}>
            <Card className="flex h-full items-center gap-4 p-5 transition-colors hover:border-primary">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon size={20} />
              </span>
              <div className="flex-1">
                <div className="text-base font-semibold text-ink">{label}</div>
                <div className="text-sm text-muted">{hint}</div>
              </div>
              <div className="text-3xl font-bold tabular-nums text-ink">{counts[id]}</div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
