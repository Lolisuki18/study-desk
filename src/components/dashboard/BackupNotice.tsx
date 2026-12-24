import { Link } from 'react-router-dom'
import { GitMerge, ShieldAlert } from 'lucide-react'
import { useProgress } from '../../features/learning/ProgressContext'
import { finishMerge, grantAutoBackup, mergeWithRemote, overwriteRemote, useAutoBackup } from '../../services/storage/autoBackup'
import { useToast } from '../ui'
import { backupNotice, reloadSoon } from '../../services/storage/backupStatus'

/** Nudges the user when the study data is not being backed up: permission lost, or no backup for a week. */
export default function BackupNotice() {
  const { progress, exportBackup, importBackup } = useProgress()
  const { toast } = useToast()
  const b = useAutoBackup()
  const merge = async () => {
    try {
      const merged = mergeWithRemote(exportBackup())
      if (!merged) return
      await importBackup(merged)
      await finishMerge(merged)
      toast.success('Đã gộp dữ liệu từ file sao lưu và ghi lại file. Đang tải lại ứng dụng…')
      reloadSoon()
    } catch (e) {
      toast.error(`Không gộp được: ${(e as Error).message}`)
    }
  }
  const keepThisDevice = async () => {
    try {
      await overwriteRemote(exportBackup())
      toast.success('Đã ghi đè file sao lưu bằng dữ liệu trên máy này.')
    } catch (e) {
      toast.error(`Không ghi được file: ${(e as Error).message}`)
    }
  }
  if (b.enabled && b.remoteNewerAt)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs text-indigo-950 shadow-2xs dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-200 sm:text-sm">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300">
          <GitMerge size={19} />
        </div>
        <span className="min-w-0 flex-1 leading-relaxed">
          File sao lưu “<b>{b.fileName}</b>” có dữ liệu chưa được gộp vào máy này (lưu lúc {new Date(b.remoteNewerAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}), có thể từ thiết bị khác. Tự động ghi file đang tạm dừng để không mất dữ liệu.
        </span>
        <button onClick={() => void merge()} className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-indigo-700 active:scale-95">
          Gộp hai bản
        </button>
        <button
          onClick={() => void keepThisDevice()}
          className="cursor-pointer rounded-xl border border-indigo-300 px-3 py-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
          title="Dữ liệu trong file sẽ bị thay bằng dữ liệu của máy này"
        >
          Giữ bản trên máy này
        </button>
      </div>
    )
  const notice = backupNotice({ hasProgress: progress.size > 0, enabled: b.enabled, needsPermission: b.needsPermission, fileName: b.fileName, lastAt: b.lastAt })
  if (!notice) return null

  if (notice.kind === 'permission')
    return (
      <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-amber-200/90 dark:border-amber-900/50 bg-gradient-to-r from-amber-50/90 via-amber-50/40 to-card dark:from-amber-950/40 dark:via-card dark:to-card px-4 py-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200 shadow-2xs">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400">
          <ShieldAlert size={19} />
        </div>
        <span className="min-w-0 flex-1 leading-relaxed">
          Sao lưu tự động vào “<b className="font-bold">{notice.fileName}</b>” đang tạm dừng vì trình duyệt cần bạn cấp lại quyền ghi file.
        </span>
        <button
          onClick={() => void grantAutoBackup(exportBackup())}
          className="rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-bold text-amber-950 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          Cấp quyền
        </button>
      </div>
    )

  const { age } = notice
  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-amber-200/90 dark:border-amber-900/50 bg-gradient-to-r from-amber-50/90 via-amber-50/40 to-card dark:from-amber-950/40 dark:via-card dark:to-card px-4 py-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200 shadow-2xs">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400">
        <ShieldAlert size={19} />
      </div>
      <span className="min-w-0 flex-1 leading-relaxed">
        {age === null ? 'Tiến độ học chưa được sao lưu lần nào.' : `Đã ${age} ngày chưa sao lưu tiến độ.`} Dữ liệu hiện chỉ nằm an toàn trong trình duyệt này.
      </span>
      <Link
        to="/settings"
        className="rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-bold text-amber-950 shadow-xs transition-all active:scale-95 cursor-pointer"
      >
        Sao lưu ngay
      </Link>
    </div>
  )
}
