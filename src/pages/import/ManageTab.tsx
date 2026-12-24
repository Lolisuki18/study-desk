import { useState } from 'react'
import { BookOpen, Download, Headphones, Layers, ListChecks, Trash2, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, Empty } from '../../components/ui'
import { getContentTypeBadge, getSubjectColor } from '../../components/dashboard/CollectionCard'
import { lessonSize } from '../../services/english/listeningLessons'
import { taskSummary } from '../../services/english/englishTasks'
import { KIND_NAME } from '../../services/english/englishFiles'
import { DeckDownload } from '../../components/ui/DeckDownload'
import type { Collection } from '../../types'
import { cx } from '../../utils'
import type { ImportState } from './useImportState'

export default function ManageTab({ s }: { s: ImportState }) {
  const { setDeleteTarget, customCollections, setActiveTab, lessons, setDeleteLessonTarget, tasks, setDeleteTaskTarget } = s
  const [downloading, setDownloading] = useState<Collection | null>(null)
  return (
      <div className="space-y-4">
        <DeckDownload deck={downloading} onClose={() => setDownloading(null)} />
        {customCollections.length + lessons.length + tasks.length === 0 ? (
          <Empty icon={<BookOpen size={36} />}>
            <div className="font-semibold text-ink text-base mb-1">Chưa có bộ học hay bài tiếng Anh tự tải lên nào</div>
            <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed mb-4">
              Điền từ vựng hoặc câu hỏi vào file Excel mẫu, dán văn bản, hoặc nạp file JSON để học bằng thẻ, trắc nghiệm và thi thử, không cần mạng.
            </p>
            <Button variant="primary" onClick={() => setActiveTab('upload')} className="py-2 px-4 text-xs font-semibold">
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
                      <span className={cx('rounded-full px-2.5 py-0.5 text-[11px] font-semibold border', subjectColor)}>
                        {c.subject}
                      </span>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        Tự tải lên
                      </span>
                    </div>
                    <h4 className="font-semibold text-base text-ink">{c.title}</h4>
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

                    <div className="flex items-center">
                      <button
                        onClick={() => setDownloading(c)}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-surface-hover hover:text-ink dark:text-slate-400"
                        title="Tải bộ này về máy (Excel, CSV, JSON)"
                        aria-label={`Tải về bộ ${c.title}`}
                      >
                        <Download size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(c)}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40"
                        title="Xóa bộ học này"
                        aria-label={`Xóa bộ ${c.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </Card>
              )
            })}
            {lessons.map((l) => (
              <Card key={`nghe-${l.id}`} className="flex flex-col justify-between space-y-4 p-5">
                <div>
                  <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    <Headphones size={12} /> Bài nghe tiếng Anh
                  </span>
                  <h4 className="text-base font-semibold text-ink">{l.title}</h4>
                  <p className="mt-1 text-xs text-muted">
                    {lessonSize(l)} câu · Giọng {l.accent === 'US' ? 'Mỹ' : 'Anh'}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <Link
                    to="/english?tab=listening"
                    state={{ lessonId: l.id }}
                    className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-primary/50"
                  >
                    <Headphones size={13} /> Học ngay
                  </Link>
                  <button
                    onClick={() => setDeleteLessonTarget(l)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40"
                    title="Xóa bài nghe này"
                    aria-label={`Xóa bài nghe ${l.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </Card>
            ))}
            {tasks.map((t) => (
              <Card key={t.id} className="flex flex-col justify-between space-y-4 p-5">
                <div>
                  <span className="mb-2 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    <span className="first-letter:uppercase">{KIND_NAME[t.skill]} tiếng Anh</span>
                  </span>
                  <h4 className="text-base font-semibold text-ink">{t.title}</h4>
                  <p className="mt-1 text-xs text-muted">{taskSummary(t)}</p>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <Link
                    to={`/english?tab=${t.skill}`}
                    state={{ taskId: t.id }}
                    className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-primary/50"
                  >
                    <BookOpen size={13} /> Học ngay
                  </Link>
                  <button
                    onClick={() => setDeleteTaskTarget(t)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40"
                    title={`Xóa ${KIND_NAME[t.skill]} này`}
                    aria-label={`Xóa ${KIND_NAME[t.skill]} ${t.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
  )
}
