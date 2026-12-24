import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Download,
  
  
  Layers,
  ListChecks,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Upload,
  
  X,
} from 'lucide-react'
import { getCollection, itemTitle, refreshDataCollections } from '../data'
import { collectionStats, useProgress } from '../features/learning/ProgressContext'
import { isMastered, reviewReasons } from '../services/review/srs'
import { Button, Card, ConfirmDialog, Empty, Stat, useToast } from '../components/ui'
import CramView from '../components/ui/CramView'
import { ItemEditDialog } from '../components/ui/ItemEditDialog'
import { canEditDeck, useCustomCollections } from '../services/storage/customCollections'
import { DeckEditDialog } from '../components/ui/DeckEditDialog'
import { DeckPrint } from '../components/ui/DeckPrint'
import { DeckDownload } from '../components/ui/DeckDownload'
import type { Item } from '../types'
import { cx, pct } from '../utils'
import { matcher } from '../utils/search'
import { getContentTypeBadge, getSubjectColor } from '../components/dashboard/CollectionCard'

/** rows shown at first and added by each "Hiện thêm" */
const PAGE = 100

type StatusFilter = 'all' | 'need' | 'mastered' | 'unknown' | 'new'

export default function CollectionDetail() {
  const { id = '' } = useParams()
  const c = getCollection(id)
  const { progress, get, forgetProgress } = useProgress()
  const { toast } = useToast()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [showCram, setShowCram] = useState(false)
  const [editing, setEditing] = useState<Item | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Item | null>(null)
  const [exporting, setExporting] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  // another deck, search or filter starts from the top of its list again
  useEffect(() => setLimit(PAGE), [id, q, filter])
  const [resetting, setResetting] = useState(false)
  const { add } = useCustomCollections()
  const editable = canEditDeck(id)

  // Every hook stays above the early returns below: returning early between hooks changes their number from one
  // render to the next, and React then throws and blanks the whole app (that is what the Cram button used to do).
  const filteredItems = useMemo(() => {
    if (!c) return []
    const match = q.trim() ? matcher(q) : null
    return c.items.map((it, n) => ({ it, originalIdx: n })).filter(({ it }) => {
      const p = get(c.id, it.id)
      const reasons = reviewReasons(p)
      if (match && !match(it.type === 'vocabulary' ? `${it.content.term}\n${it.content.meaning}` : itemTitle(it))) return false

      if (filter === 'need') return reasons.length > 0
      if (filter === 'mastered') return isMastered(p)
      if (filter === 'unknown') return p?.status === 'unknown'
      if (filter === 'new') return !p || p.status === 'new'
      return true
    })
    // `progress` forces a recompute when answers change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, q, filter, get, progress])

  if (!c) return <Empty>Không tìm thấy bộ học "{id}".</Empty>

  if (showCram) {
    const entries = c.items.map((item) => ({ collection: c, item }))
    return <CramView entries={entries} title={`Lướt nhanh: ${c.title}`} onClose={() => setShowCram(false)} />
  }

  const deleteItem = (item: Item) => {
    const res = add({ ...c, items: c.items.filter((i) => i.id !== item.id) })
    if (!res.ok) return toast.error(res.errors[0])
    refreshDataCollections()
    forgetProgress(c.id, item.id)
    toast.success('Đã xóa câu này.')
  }

  const st = collectionStats(c.id, c.items.map((i) => i.id), progress)
  const percent = pct(st.mastered, st.total)
  const badge = getContentTypeBadge(c.contentType)
  const BadgeIcon = badge.icon
  const subjectStyle = getSubjectColor(c.subject)

  return (
    <>
    <div className="print:hidden">
      <Link
        to="/collections"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft size={14} /> Quay lại danh sách bộ học
      </Link>

      {/* Collection Header */}
      <div className="mb-6 rounded-2xl border border-line bg-card p-6 md:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span
            className={cx(
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider',
              subjectStyle,
            )}
          >
            {c.subject}
          </span>
          <span
            className={cx(
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
              badge.color,
            )}
          >
            <BadgeIcon size={12} />
            <span>{badge.label}</span>
          </span>
          <span className="text-xs text-muted font-medium">· {c.items.length} mục kiến thức</span>
        </div>

        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-ink">{c.title}</h1>
        {c.description && (
          <p className="mt-2 text-sm text-muted leading-relaxed max-w-3xl">{c.description}</p>
        )}
        {c.source?.document && (
          <p className="mt-3 text-xs text-muted italic">Nguồn tài liệu: {c.source.document}</p>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link
            to={`/flashcards/${c.id}`}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-card min-h-[44px] px-4 py-2.5 text-sm font-semibold text-ink hover:border-primary/60 hover:bg-surface-low active:scale-[0.98] transition-all"
          >
            <Layers size={15} className="text-primary" />
            <span>Học thẻ ghi nhớ</span>
          </Link>
          <Link
            to={`/review?c=${c.id}`}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-700 dark:hover:text-amber-300 active:scale-[0.98] transition-all"
          >
            <RefreshCw size={15} className="text-amber-600 dark:text-amber-400" />
            <span>Ôn tập ({st.need})</span>
          </Link>
          <Link
            to={`/quiz/${c.id}`}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white dark:text-indigo-950 hover:opacity-90 active:scale-[0.98] transition-all"
          >
            <ListChecks size={15} />
            <span>Làm trắc nghiệm</span>
          </Link>
          <button
            onClick={() => setShowCram(true)}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-low hover:border-primary/60 active:scale-[0.98] transition-all cursor-pointer"
          >
            <BookOpen size={15} className="text-primary" />
            <span>Lướt nhanh (Cram)</span>
          </button>
          <button
            onClick={() => setResetting(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-muted hover:border-rose-300 dark:hover:border-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300 active:scale-[0.98] transition-all cursor-pointer"
            title="Xoá tiến độ của riêng bộ này để học lại"
          >
            <RotateCcw size={15} />
            <span>Học lại từ đầu</span>
          </button>
          <Button onClick={() => setExporting(true)}>
            <Download size={15} /> Tải file về
          </Button>
          <Button onClick={() => setPrinting(true)}>
            <Printer size={15} /> In
          </Button>
          {editable && (
            <Button onClick={() => setRenaming(true)}>
              <Pencil size={15} /> Sửa tên, môn
            </Button>
          )}
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat
          label="Đã thành thạo"
          value={`${st.mastered}/${st.total}`}
          tone="ok"
          hint={`${percent}% tổng nội dung`}
        />
        <Stat label="Đã học qua" value={st.studied} hint={`/ ${st.total} mục`} />
        <Stat
          label="Cần ôn lại"
          value={st.need}
          tone={st.need ? 'err' : undefined}
          hint={st.need > 0 ? 'Ưu tiên ôn tập' : 'Đang nắm tốt'}
        />
      </div>

      {/* Items List Section */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilter('all')}
            className={cx(
              'min-h-[36px] rounded-full px-4 py-1 text-xs font-semibold transition-colors',
              filter === 'all' ? 'bg-primary text-white dark:text-indigo-950' : 'border border-line bg-card text-muted hover:text-ink',
            )}
          >
            Tất cả ({c.items.length})
          </button>
          {st.need > 0 && (
            <button
              onClick={() => setFilter('need')}
              className={cx(
                'min-h-[36px] rounded-full px-4 py-1 text-xs font-semibold transition-colors',
                filter === 'need' ? 'bg-rose-600 text-white' : 'border border-line bg-card text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40',
              )}
            >
              Cần ôn ({st.need})
            </button>
          )}
          <button
            onClick={() => setFilter('mastered')}
            className={cx(
              'min-h-[36px] rounded-full px-4 py-1 text-xs font-semibold transition-colors',
              filter === 'mastered' ? 'bg-emerald-600 text-white' : 'border border-line bg-card text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50',
            )}
          >
            Đã thuộc ({st.mastered})
          </button>
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm trong bộ này…"
            aria-label="Tìm trong bộ học này"
            className="w-52 rounded-lg border border-line bg-card pl-8 pr-7 py-1.5 text-xs outline-none focus:border-primary"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="Xoá từ khoá" className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {editable && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Button onClick={() => setEditing('new')}>
            <Plus size={15} /> Thêm câu
          </Button>
          <Link to="/import" state={{ into: c.id }} className="inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-primary hover:underline">
            <Upload size={15} /> Thêm từ file Excel, CSV
          </Link>
        </div>
      )}

      {/* Items Card List */}
      <Card className="divide-y divide-line/70 overflow-hidden">
        {filteredItems.length > 0 ? (
          filteredItems.slice(0, limit).map(({ it, originalIdx }) => {
            const p = get(c.id, it.id)
            const reasons = reviewReasons(p)

            return (
              <div
                key={it.id}
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-surface-low transition-colors"
              >
                <span className="w-6 shrink-0 font-mono sm:w-8 text-xs font-semibold text-muted">
                  {originalIdx + 1}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-medium text-ink sm:line-clamp-1">{itemTitle(it)}</span>
                  {it.type === 'vocabulary' && <span className="mt-0.5 block text-[13px] text-muted">{it.content.meaning}</span>}
                </span>

                {p?.review && (
                  <span className="shrink-0 rounded bg-amber-50 p-1 text-amber-600" title="Đã đánh dấu ôn tập">
                    <Bookmark size={13} className="fill-amber-600" />
                  </span>
                )}

                {reasons.length > 0 && (
                  <span className="shrink-0 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                    {{ unknown: 'chưa biết', incorrect: 'làm sai', marked: 'đã đánh dấu', due: 'đến hạn' }[reasons[0]]}
                  </span>
                )}

                <span
                  className={cx(
                    'shrink-0 text-right text-xs font-semibold sm:w-20',
                    p?.status === 'known' ? 'text-emerald-700 dark:text-emerald-400' : p?.status === 'unknown' ? 'text-rose-700 dark:text-rose-400' : 'text-muted',
                  )}
                >
                  {p?.status === 'known' ? 'Đã biết' : p?.status === 'unknown' ? 'Chưa biết' : 'Mới'}
                </span>

                {editable && (
                  <button
                    type="button"
                    onClick={() => setEditing(it)}
                    aria-label={`Sửa câu ${originalIdx + 1}`}
                    title="Sửa câu này"
                    className="-mr-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-surface-hover hover:text-ink"
                  >
                    <Pencil size={15} />
                  </button>
                )}
              </div>
            )
          })
        ) : (
          <div className="p-8 text-center text-sm text-muted">
            Không tìm thấy câu hỏi nào phù hợp với bộ lọc.
          </div>
        )}
      </Card>
      {filteredItems.length > limit && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>
            Hiện thêm {Math.min(PAGE, filteredItems.length - limit)} câu (còn {filteredItems.length - limit})
          </Button>
        </div>
      )}

      {editing && (
        <ItemEditDialog
          collection={c}
          item={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onDelete={editing !== 'new' && c.items.length > 1 ? () => setDeleting(editing) : undefined}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title="Xóa câu này?"
        description={`"${deleting ? itemTitle(deleting) : ''}"\n\nCâu này và tiến độ của nó sẽ bị xóa khỏi bộ học. Không thể hoàn tác.`}
        confirmText="Xóa câu"
        tone="danger"
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteItem(deleting)}
      />
      {renaming && <DeckEditDialog deck={c} onClose={() => setRenaming(false)} />}
      <DeckDownload deck={exporting ? c : null} onClose={() => setExporting(false)} />
      <ConfirmDialog
        open={resetting}
        title="Học lại bộ này từ đầu?"
        description={`"${c.title}"\n\nMọi câu trong bộ trở về "Mới": hộp ôn, lịch ôn, số lần đúng/sai và dấu cần ôn bị xoá. Không thể hoàn tác.\n\nChuỗi ngày học, nhật ký học, lịch sử thi thử, ghi chú và các bộ khác giữ nguyên.`}
        confirmText="Học lại từ đầu"
        tone="danger"
        onClose={() => setResetting(false)}
        onConfirm={() => {
          forgetProgress(c.id)
          toast.success('Đã đưa cả bộ về trạng thái mới.')
        }}
      />
    </div>
      <DeckPrint open={printing} title={c.title} items={filteredItems.map((r) => r.it)} onClose={() => setPrinting(false)} />
    </>
  )
}
