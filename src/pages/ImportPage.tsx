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
  { id: 'upload', label: () => 'Tải lên file JSON', icon: Upload },
  { id: 'templates', label: () => 'Thư viện JSON mẫu', icon: FileCode },
  { id: 'manage', label: (s) => `Bộ tự tải lên (${s.customCollections.length})`, icon: Layers },
]

export default function ImportPage() {
  const s = useImportState()
  const { activeTab, setActiveTab, deleteTarget, setDeleteTarget, handleDelete } = s

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tải lên bộ học & Mẫu JSON"
        subtitle="Tự do nạp ngân hàng câu hỏi cá nhân vào ứng dụng hoặc tải các khung JSON chuẩn"
      />

      {/* Main Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cx(
              'flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer',
              activeTab === id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-line bg-card text-muted hover:text-ink hover:border-slate-300 dark:hover:border-slate-700',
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
        description={`Bạn có chắc chắn muốn xóa bộ học "${deleteTarget?.title}"? Mọi câu hỏi và tiến độ của bộ này sẽ bị xóa khỏi trình duyệt.`}
        confirmText="Xóa vĩnh viễn"
        tone="danger"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDelete(deleteTarget.id)
        }}
      />
    </div>
  )
}
