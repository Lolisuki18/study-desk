import { FileCode, Layers, Sparkles, Upload } from 'lucide-react'
import { ConfirmDialog, PageHeader } from '../components/ui'
import { cx } from '../utils'
import { useImportState, type ImportState, type ImportTab } from './import/useImportState'
import RawTab from './import/RawTab'
import UploadTab from './import/UploadTab'
import TemplatesTab from './import/TemplatesTab'
import ManageTab from './import/ManageTab'

const TABS: { id: ImportTab; label: (s: ImportState) => string; icon: typeof Sparkles }[] = [
  { id: 'raw', label: () => 'Nhập văn bản thô / AI', icon: Sparkles },
  { id: 'upload', label: () => 'Tải lên file', icon: Upload },
  { id: 'templates', label: () => 'Thư viện JSON mẫu', icon: FileCode },
  { id: 'manage', label: (s) => `Bộ tự tải lên (${s.customCollections.length + s.lessons.length + s.tasks.length})`, icon: Layers },
]

export default function ImportPage() {
  const s = useImportState()
  const { activeTab, setActiveTab, deleteTarget, setDeleteTarget, handleDelete, deleteLessonTarget, setDeleteLessonTarget, handleDeleteLesson, deleteTaskTarget, setDeleteTaskTarget, handleDeleteTask } = s

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tải lên bộ học & File mẫu"
        subtitle="Tự do nạp ngân hàng câu hỏi, bài tập tiếng Anh của bạn bằng file Excel, CSV, JSON hoặc văn bản dán vào"
      />

      {/* Main Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cx(
              'flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer',
              activeTab === id
                ? 'bg-primary text-white dark:text-indigo-950'
                : 'border border-line bg-card text-muted hover:text-ink hover:border-primary/50',
            )}
          >
            <Icon size={16} />
            <span>{label(s)}</span>
          </button>
        ))}
      </div>

      {activeTab === 'raw' && <RawTab s={s} />}
      {activeTab === 'upload' && <UploadTab s={s} />}
      {activeTab === 'templates' && <TemplatesTab s={s} />}
      {activeTab === 'manage' && <ManageTab s={s} />}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Xóa bộ học đã tải lên"
        description={`Bạn có chắc chắn muốn xóa bộ học "${deleteTarget?.title}"? Mọi câu hỏi và tiến độ của bộ này sẽ bị xóa khỏi trình duyệt.\n\nChuỗi ngày học, lịch sử thi và ghi chú riêng của bạn được giữ lại.`}
        confirmText="Xóa vĩnh viễn"
        tone="danger"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDelete(deleteTarget.id)
        }}
      />
      <ConfirmDialog
        open={!!deleteTaskTarget}
        title="Xóa đề đã tải lên"
        description={`"${deleteTaskTarget?.title}" sẽ bị xóa khỏi trình duyệt. Muốn dùng lại, bạn phải tải file JSON lên lần nữa.`}
        confirmText="Xóa vĩnh viễn"
        tone="danger"
        onClose={() => setDeleteTaskTarget(null)}
        onConfirm={() => {
          if (deleteTaskTarget) handleDeleteTask(deleteTaskTarget)
        }}
      />
      <ConfirmDialog
        open={!!deleteLessonTarget}
        title="Xóa bài nghe đã tải lên"
        description={`Bài nghe "${deleteLessonTarget?.title}" sẽ bị xóa khỏi trình duyệt. Muốn dùng lại, bạn phải tải file JSON lên lần nữa.`}
        confirmText="Xóa vĩnh viễn"
        tone="danger"
        onClose={() => setDeleteLessonTarget(null)}
        onConfirm={() => {
          if (deleteLessonTarget) handleDeleteLesson(deleteLessonTarget.id)
        }}
      />
    </div>
  )
}
