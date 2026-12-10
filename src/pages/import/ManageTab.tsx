import { BookOpen, Layers, ListChecks, Trash2, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, Empty } from '../../components/ui'
import { getContentTypeBadge, getSubjectColor } from '../../components/dashboard/CollectionCard'
import { cx } from '../../utils'
import type { ImportState } from './useImportState'

export default function ManageTab({ s }: { s: ImportState }) {
  const { setDeleteTarget, customCollections, setActiveTab } = s
  return (
      <div className="space-y-4">
        {customCollections.length === 0 ? (
          <Empty icon={<BookOpen size={36} />}>
            <div className="font-bold text-ink text-base mb-1">Chưa có bộ học tự tải lên nào</div>
            <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed mb-4">
              Bạn có thể nạp file JSON bài học của riêng mình để học Flashcard, Trắc nghiệm và Thi thử hoàn toàn offline.
            </p>
            <Button variant="primary" onClick={() => setActiveTab('upload')} className="py-2 px-4 text-xs font-bold">
              <Upload size={14} /> Tải lên bộ học đầu tiên
            </Button>
          </Empty>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {customCollections.map((c) => {
              const badge = getContentTypeBadge(c.contentType)
              const BadgeIcon = badge.icon
              const subjectColor = getSubjectColor(c.subject)
              return (
                <Card key={c.id} className="p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={cx('rounded-full px-2.5 py-0.5 text-[11px] font-bold border', subjectColor)}>
                        {c.subject}
                      </span>
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                        Tự tải lên
                      </span>
                    </div>
                    <h4 className="font-bold text-base text-ink">{c.title}</h4>
                    <p className="text-xs text-muted line-clamp-2 mt-1">{c.description}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted font-medium">
                      <span className="flex items-center gap-1">
                        <BadgeIcon size={13} /> {badge.label}
                      </span>
                      <span>·</span>
                      <span>{c.items.length} câu hỏi</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-line">
                    <div className="flex items-center gap-1.5">
                      <Link to={`/flashcards/${c.id}`}>
                        <Button className="py-1.5 px-2.5 text-xs font-semibold">
                          <Layers size={13} /> Thẻ
                        </Button>
                      </Link>
                      <Link to={`/quiz/${c.id}`}>
                        <Button className="py-1.5 px-2.5 text-xs font-semibold">
                          <ListChecks size={13} /> Quiz
                        </Button>
                      </Link>
                    </div>

                    <button
                      onClick={() => setDeleteTarget(c)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Xóa bộ học này"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
  )
}
