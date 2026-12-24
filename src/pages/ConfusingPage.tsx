import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Shuffle } from 'lucide-react'
import type { Entry } from '../types'
import { allEntries } from '../data'
import { useProgress } from '../features/learning/ProgressContext'
import { findConfusablePairs, interleavePairs } from '../services/confusables'
import FlashcardSession from '../components/flashcards/FlashcardSession'
import { Button, Card, Empty, PageHeader } from '../components/ui'

const PAGE = 10

const stem = (e: Entry) => (e.item.type === 'multiple-choice' ? e.item.content.question : e.item.type === 'true-false' ? e.item.content.statement : '')
const answer = (e: Entry) => {
  const it = e.item
  if (it.type === 'multiple-choice') return [...it.content.answer].map((k) => it.content.options.find((o) => o.key === k)?.text ?? k).join('; ')
  if (it.type === 'true-false') return it.content.answer ? 'Đúng' : 'Sai'
  return ''
}

/** Questions worded almost alike with different answers, shown side by side and revisable one after the other. */
export default function ConfusingPage() {
  const { get } = useProgress()
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [limit, setLimit] = useState(PAGE)
  const [run, setRun] = useState<Entry[] | null>(null)
  const pairs = useMemo(() => findConfusablePairs(allEntries()), [])

  const open = (e: Entry) => {
    const p = get(e.collection.id, e.item.id)
    return !p || p.status !== 'known' || p.lastResult === 'incorrect'
  }
  const shown = useMemo(() => (onlyOpen ? pairs.filter((p) => open(p.a) || open(p.b)) : pairs), [pairs, onlyOpen, get]) // eslint-disable-line react-hooks/exhaustive-deps

  if (run)
    return (
      <div className="mx-auto max-w-3xl">
        <button onClick={() => setRun(null)} className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-muted hover:text-ink">
          <ArrowLeft size={14} /> Quay lại danh sách cặp dễ nhầm
        </button>
        <FlashcardSession entries={run} mode="review" />
      </div>
    )

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Câu dễ nhầm"
        subtitle="Những cặp câu hỏi có lời văn gần giống nhau nhưng đáp án khác nhau. Học cạnh nhau sẽ dễ phân biệt hơn."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
          <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} className="accent-indigo-600" />
          Chỉ cặp có câu chưa thuộc hoặc vừa làm sai
        </label>
        <Button variant="primary" disabled={!shown.length} onClick={() => setRun(interleavePairs(shown))}>
          <Shuffle size={15} /> Ôn liên tiếp ({shown.length} cặp)
        </Button>
      </div>
      <p className="text-xs text-muted">
        Chỉ so sánh lời văn, không phán đoán đáp án nào đúng. Nếu hai câu thật ra giống nhau mà đáp án khác, đó có thể là lỗi nguồn: bạn sẽ thấy cả hai và tự đối chiếu.
      </p>

      {shown.length === 0 ? (
        <Empty>{pairs.length ? 'Không còn cặp nào cần ôn. Bỏ chọn bộ lọc để xem tất cả.' : 'Chưa tìm thấy cặp câu hỏi nào giống nhau.'}</Empty>
      ) : (
        <ul className="space-y-3">
          {shown.slice(0, limit).map((p) => (
            <li key={`${p.a.collection.id}::${p.a.item.id}|${p.b.collection.id}::${p.b.item.id}`}>
              <Card className="p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {[p.a, p.b].map((e) => (
                    <div key={`${e.collection.id}::${e.item.id}`} className="rounded-xl border border-line p-3 text-xs">
                      <div className="font-semibold text-ink">{stem(e)}</div>
                      <div className="mt-2 text-emerald-700 dark:text-emerald-400">
                        <b>Đáp án:</b> {answer(e)}
                      </div>
                      <div className="mt-1.5 truncate text-[11px] text-muted">{e.collection.title}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-right text-[11px] text-muted">Giống nhau {Math.round(p.similarity * 100)}%</div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {shown.length > limit && (
        <div className="text-center">
          <Button onClick={() => setLimit(limit + PAGE)}>
            Hiện thêm {Math.min(PAGE, shown.length - limit)} cặp (còn {shown.length - limit})
          </Button>
        </div>
      )}
      <Link to="/mistakes" className="inline-block text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400">
        Xem Sổ câu sai
      </Link>
    </div>
  )
}
