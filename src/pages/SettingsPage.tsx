import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, Trash2, Upload, Volume2, Check, X, RefreshCw, Bell, PartyPopper } from 'lucide-react'
import { collections, loadReports } from '../data'
import { findDoubles } from '../services/review/doubles'
import { getTwinIndex, twinStats } from '../services/twins'
import { formatBytes, localStoragePercent, requestPersistence, storageStatus, type StorageStatus } from '../services/storage/persistence'
import { useProgress } from '../features/learning/ProgressContext'
import { loadSettings, saveSettings } from '../services/storage/settings'
import BackupNotice from '../components/dashboard/BackupNotice'
import { connectAutoBackup, disableAutoBackup, enableAutoBackup, grantAutoBackup, markBackedUp, useAutoBackup } from '../services/storage/autoBackup'
import { reloadSoon } from '../services/storage/backupStatus'
import { pomodoro } from '../services/pomodoro'
import { ACCENTS, applyAccent, applyTheme } from '../services/theme'
import type { Accent, BackupFile, Theme } from '../types'
import { Button, Card, ConfirmDialog, PageHeader, useToast } from '../components/ui'
import { BrowserVoices } from '../components/ui/BrowserVoices'
import { VoiceDownload } from '../components/ui/VoiceDownload'
import { removeWhisper, useWhisper } from '../services/stt/whisper'
import { DOWNLOAD_TEXT } from '../services/stt/protocol'
import { isSoundEnabled, setSoundEnabled, getSoundVolume, setSoundVolume, playSound } from '../utils/sound'
import { isMechSoundEnabled, setMechSoundEnabled, playMechSound } from '../utils/mechSound'
import { isHapticEnabled, setHapticEnabled, haptic } from '../utils/haptic'
import { getReadingFont, setReadingFont, type ReadingFont } from '../utils/fonts'

export default function SettingsPage() {
  const { exportBackup, importBackup, resetAll, syncTwinProgress, repairDoubles, activity } = useProgress()
  const twin = twinStats(getTwinIndex(collections))
  const [store, setStore] = useState<StorageStatus | null>(null)
  useEffect(() => {
    void storageStatus().then(setStore)
  }, [])
  const { toast } = useToast()
  const doubles = useMemo(() => findDoubles(activity).length, [activity])
  const [askRepair, setAskRepair] = useState(false)
  const backup = useAutoBackup()
  const whisper = useWhisper()
  const [settings, setSettings] = useState(loadSettings)
  const [sound, setSound] = useState(isSoundEnabled)
  const [volume, setVolume] = useState(() => Math.round(getSoundVolume() * 100))
  const [mechSound, setMechSound] = useState(isMechSoundEnabled)
  const [hapticOn, setHapticOn] = useState(isHapticEnabled)
  const [fontFamily, setFontFamily] = useState<ReadingFont>(getReadingFont)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [pendingImport, setPendingImport] = useState<BackupFile | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const update = (patch: Partial<typeof settings>) => {
    const s = { ...loadSettings(), ...patch }
    setSettings(s)
    saveSettings(s)
  }

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportBackup(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `study-hub-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    markBackedUp()
    toast.success('Đã xuất file tiến độ thành công.')
  }

  const auto = async (fn: () => Promise<void>, okText: string) => {
    try {
      await fn()
      toast.success(okText)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error((e as Error).message)
    }
  }

  const handleFileSelect = async (f?: File) => {
    if (!f) return
    try {
      const b = JSON.parse(await f.text()) as BackupFile
      setPendingImport(b)
    } catch (e) {
      toast.error(`File không hợp lệ: ${(e as Error).message}`)
    }
    if (file.current) file.current.value = ''
  }

  const confirmImport = async () => {
    if (!pendingImport) return
    try {
      await importBackup(pendingImport)
      toast.success(`Đã khôi phục ${pendingImport.progress.length} bản ghi tiến độ. Đang tải lại ứng dụng…`)
      setPendingImport(null)
      reloadSoon()
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const toggleSoundOption = (enabled: boolean) => {
    setSound(enabled)
    setSoundEnabled(enabled)
    toast.info(enabled ? 'Đã bật âm thanh hiệu ứng' : 'Đã tắt âm thanh hiệu ứng')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader title="Cài đặt hệ thống" subtitle="Tùy chỉnh thói quen học tập, âm thanh và sao lưu an toàn" />

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Tùy chọn học tập</h2>
        <Card className="divide-y divide-line overflow-hidden">
          <label className="flex items-center justify-between p-4 text-sm font-medium hover:bg-surface-low transition-colors cursor-pointer">
            Trộn thẻ Flashcard ngẫu nhiên mặc định
            <input
              type="checkbox"
              checked={settings.shuffleFlashcards}
              onChange={(e) => update({ shuffleFlashcards: e.target.checked })}
              className="accent-primary h-4 w-4 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-4 text-sm font-medium hover:bg-surface-low transition-colors cursor-pointer">
            Quiz mặc định ở chế độ Luyện tập (Practice)
            <input
              type="checkbox"
              checked={settings.quizPracticeDefault}
              onChange={(e) => update({ quizPracticeDefault: e.target.checked })}
              className="accent-primary h-4 w-4 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-4 text-sm font-medium hover:bg-surface-low transition-colors cursor-pointer">
            Học đến khi thuộc (lặp lại câu sai trong cùng phiên)
            <input
              type="checkbox"
              checked={settings.learnUntilKnown}
              onChange={(e) => update({ learnUntilKnown: e.target.checked })}
              className="accent-primary h-4 w-4 rounded cursor-pointer"
            />
          </label>

          <div className="space-y-2 p-4 text-sm">
            <label className="flex flex-wrap items-center justify-between gap-2 font-medium">
              <span>Thuật toán lên lịch ôn tập</span>
              <select
                value={settings.scheduler ?? 'leitner'}
                onChange={(e) => update({ scheduler: e.target.value as 'leitner' | 'fsrs' })}
                className="cursor-pointer rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink outline-none focus:border-primary"
              >
                <option value="leitner">Leitner 5 hộp (mặc định)</option>
                <option value="fsrs">FSRS (thử nghiệm)</option>
              </select>
            </label>
            <p className="text-xs leading-relaxed text-muted">
              FSRS tính ngày ôn lại theo độ khó và độ bền trí nhớ của từng thẻ nên thường cần ít lượt ôn hơn Leitner. Bộ tham số là bộ mặc định của dự án FSRS, được huấn luyện trên dữ liệu của người khác chứ chưa phải của bạn. Đổi thuật toán không xoá tiến độ: thẻ đã học theo Leitner được tính tiếp từ khoảng cách hiện tại, và "đã thuộc" vẫn tính như cũ. Chỉ các lần trả lời sau khi đổi mới dùng thuật toán mới.
            </p>
          </div>

          <div className="p-4 space-y-3">
            <label className="flex items-center justify-between text-sm font-medium hover:bg-surface-low transition-colors cursor-pointer">
              <span className="flex items-center gap-2">
                <Volume2 size={16} className="text-primary" />
                <span>Bật âm thanh hiệu ứng (Web Audio sound)</span>
              </span>
              <input
                type="checkbox"
                checked={sound}
                onChange={(e) => toggleSoundOption(e.target.checked)}
                className="accent-primary h-4 w-4 rounded cursor-pointer"
              />
            </label>

            {sound && (
              <div className="rounded-2xl border border-line bg-surface-low p-3.5 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between text-xs font-semibold text-muted">
                  <span>Âm lượng hiệu ứng</span>
                  <span className="font-mono text-ink font-semibold">{volume}%</span>
                </div>
                <input
                  type="range"
                  aria-label="Âm lượng hiệu ứng"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setVolume(v)
                    setSoundVolume(v / 100)
                  }}
                  className="w-full accent-primary cursor-pointer h-1.5 rounded-lg bg-surface-hover"
                />
                <div className="pt-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Nghe thử âm thanh</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => playSound('correct')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:border-emerald-600/50 cursor-pointer"
                    >
                      <Check size={13} /> Đúng
                    </button>
                    <button
                      type="button"
                      onClick={() => playSound('wrong')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:border-red-600/50 cursor-pointer"
                    >
                      <X size={13} /> Sai
                    </button>
                    <button
                      type="button"
                      onClick={() => playSound('flip')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1 text-xs font-semibold text-primary hover:border-primary/50 cursor-pointer"
                    >
                      <RefreshCw size={13} /> Lật thẻ
                    </button>
                    <button
                      type="button"
                      onClick={() => playSound('bell')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:border-amber-600/50 cursor-pointer"
                    >
                      <Bell size={13} /> Chuông
                    </button>
                    <button
                      type="button"
                      onClick={() => playSound('fanfare')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1 text-xs font-semibold text-purple-700 dark:text-purple-400 hover:border-purple-300 cursor-pointer"
                    >
                      <PartyPopper size={13} /> Hoàn thành
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <label className="flex items-center justify-between p-4 text-sm font-medium hover:bg-surface-low transition-colors cursor-pointer">
            <span>Hiệu ứng gõ phím cơ khi bấm đáp án / phím tắt</span>
            <input
              type="checkbox"
              checked={mechSound}
              onChange={(e) => {
                const next = e.target.checked
                setMechSound(next)
                setMechSoundEnabled(next)
                if (next) playMechSound('keydown')
              }}
              className="accent-primary h-4 w-4 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-4 text-sm font-medium hover:bg-surface-low transition-colors cursor-pointer">
            <span>Rung phản hồi xúc giác (điện thoại Android; iPhone không hỗ trợ)</span>
            <input
              type="checkbox"
              checked={hapticOn}
              onChange={(e) => {
                const next = e.target.checked
                setHapticOn(next)
                setHapticEnabled(next)
                if (next) haptic('success')
              }}
              className="accent-primary h-4 w-4 rounded cursor-pointer"
            />
          </label>

          <div className="flex items-center justify-between p-4 text-sm font-medium">
            <span>Số câu Quiz mặc định</span>
            <input
              type="number"
              min={1}
              max={200}
              aria-label="Số câu Quiz mặc định"
              value={settings.quizCount}
              onChange={(e) => update({ quizCount: Math.max(1, Number(e.target.value) || 1) })}
              className="w-20 rounded-xl border border-line bg-card px-2.5 py-1 text-right font-semibold text-ink outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center justify-between p-4 text-sm font-medium">
            <span>Giao diện màu sắc</span>
            <select
              aria-label="Giao diện màu sắc"
              value={settings.theme}
              onChange={(e) => {
                const theme = e.target.value as Theme
                update({ theme })
                applyTheme(theme, { animate: true })
              }}
              className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink outline-none cursor-pointer"
            >
              <option value="light">Chế độ sáng (Mặc định)</option>
              <option value="dark">Chế độ tối (Dark mode)</option>
              <option value="sepia">Giấy vàng ấm áp (Warm Sepia)</option>
              <option value="oled">Đen tuyền AMOLED (OLED Pitch Black)</option>
              <option value="system">Theo hệ thống</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-4 text-sm font-medium">
            <span>Phông chữ hiển thị nội dung</span>
            <select
              aria-label="Phông chữ hiển thị nội dung"
              value={fontFamily}
              onChange={(e) => {
                const f = e.target.value as ReadingFont
                setFontFamily(f)
                setReadingFont(f)
                toast.info(`Đã đổi sang phông: ${f === 'serif' ? 'Có chân cổ điển (Serif)' : 'Hiện đại (Sans-serif)'}`)
              }}
              className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink outline-none cursor-pointer"
            >
              <option value="sans">Hiện đại (Inter / Sans-serif)</option>
              <option value="serif">Sách cổ điển (Serif: Merriweather nếu máy có, không thì Georgia)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm font-medium">
            <span>Màu chủ đạo</span>
            <div className="flex items-center gap-2.5" role="radiogroup" aria-label="Màu chủ đạo">
              {ACCENTS.map((a) => {
                const active = (settings.accent ?? 'indigo') === a.id
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={a.label}
                    title={a.label}
                    onClick={() => {
                      update({ accent: a.id as Accent })
                      applyAccent(a.id as Accent)
                    }}
                    style={{ backgroundColor: a.swatch }}
                    className={
                      'h-8 w-8 cursor-pointer rounded-full border-2 border-white shadow-sm transition-transform hover:scale-110 dark:border-slate-900 ' +
                      (active ? 'ring-2 ring-offset-2 ring-offset-card ring-slate-900 dark:ring-white' : 'ring-1 ring-slate-200 dark:ring-slate-700')
                    }
                  />
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm font-medium">
            <span>Chu kỳ Pomodoro (phút)</span>
            <span className="flex items-center gap-2">
              <span className="text-xs text-muted">Tập trung</span>
              <input
                type="number"
                min={1}
                max={180}
                aria-label="Số phút tập trung"
                value={settings.pomodoroWork}
                onChange={(e) => {
                  update({ pomodoroWork: Math.max(1, Math.min(180, Number(e.target.value) || 1)) })
                  pomodoro.refresh()
                }}
                className="w-16 rounded-xl border border-line bg-card px-2 py-1 text-right font-semibold text-ink"
              />
              <span className="text-xs text-muted">Nghỉ</span>
              <input
                type="number"
                min={1}
                max={60}
                aria-label="Số phút nghỉ"
                value={settings.pomodoroBreak}
                onChange={(e) => {
                  update({ pomodoroBreak: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })
                  pomodoro.refresh()
                }}
                className="w-16 rounded-xl border border-line bg-card px-2 py-1 text-right font-semibold text-ink"
              />
            </span>
          </div>

          <div className="flex items-center justify-between p-4 text-sm font-medium">
            <span>Mục tiêu mỗi ngày (số câu học mới / ôn)</span>
            <input
              type="number"
              min={1}
              max={999}
              aria-label="Mục tiêu mỗi ngày"
              value={settings.dailyGoal}
              onChange={(e) => update({ dailyGoal: Math.max(1, Math.min(999, Number(e.target.value) || 1)) })}
              className="w-20 rounded-xl border border-line bg-card px-2.5 py-1 text-right font-semibold text-ink outline-none focus:border-primary"
            />
          </div>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Giọng đọc tiếng Anh</h2>
        <BrowserVoices />
        <VoiceDownload />
      </div>

      {whisper.status === 'installed' && (
        <div>
          <h2 className="mb-3 text-lg font-semibold text-ink">AI chép lời (phòng Nói)</h2>
          <Card className="flex flex-wrap items-center gap-4 p-5">
            <p className="min-w-0 flex-1 basis-64 text-xs leading-relaxed text-muted">
              AI Whisper đang có trên máy này và chỉ chạy khi bạn bấm "Chép lời bằng AI". Xoá đi thì lần sau muốn dùng phải tải lại {DOWNLOAD_TEXT}.
            </p>
            <Button variant="ghost" onClick={() => void removeWhisper().then(() => toast.success('Đã xoá AI chép lời khỏi máy này.'))}>
              <Trash2 size={15} /> Xoá
            </Button>
          </Card>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Quản lý & Sao lưu tiến độ</h2>
        <Card className="p-5 space-y-4">
          <p className="text-xs text-muted leading-relaxed">
            Dữ liệu được lưu trong trình duyệt (IndexedDB) hoàn toàn offline trên máy bạn. File sao lưu gồm tiến độ, ghi chú, đánh dấu bôi màu, bộ học và bài nghe tự tải lên, câu gắn sao, ngày thi, cài đặt, bài viết nháp và kỷ lục. Hãy sao lưu định kỳ để tránh mất dữ liệu khi dọn dẹp trình duyệt.
            {backup.lastAt && ` Lần sao lưu gần nhất: ${new Date(backup.lastAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}.`}
          </p>

          <div className="rounded-2xl border border-line bg-surface-low p-4 text-sm">
            <div className="font-semibold text-ink">Sao lưu tự động ra file máy tính</div>
            {!backup.supported ? (
              <p className="mt-1 text-xs text-muted">
                Trình duyệt này không hỗ trợ ghi file tự động (khuyên dùng Chrome hoặc Edge trên máy tính).
              </p>
            ) : backup.enabled ? (
              <>
                <p className="mt-1 text-xs text-muted">
                  Đang tự động ghi vào <b className="text-ink">{backup.fileName}</b> sau mỗi phiên học.
                  {backup.needsPermission && ' Cần bạn cấp lại quyền ghi file trong phiên này.'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {backup.needsPermission && (
                    <Button variant="primary" onClick={() => auto(() => grantAutoBackup(exportBackup()), 'Đã bật lại sao lưu tự động.')}>
                      Cấp quyền ghi file
                    </Button>
                  )}
                  <Button onClick={() => auto(disableAutoBackup, 'Đã tắt sao lưu tự động.')}>Tắt sao lưu tự động</Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 text-xs text-muted">
                  Chọn 1 file (nên để trong thư mục Google Drive / OneDrive), ứng dụng sẽ tự động ghi đè bản mới nhất sau mỗi thay đổi. Dùng chung một file cho nhiều máy cũng được: nếu file có dữ liệu mới hơn từ máy khác, ứng dụng sẽ dừng ghi và hỏi bạn gộp hai bản thay vì ghi đè.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => auto(() => enableAutoBackup(exportBackup()), 'Đã kích hoạt sao lưu tự động.')}>Tạo file sao lưu mới…</Button>
                  <Button onClick={() => auto(() => connectAutoBackup(exportBackup()), 'Đã kết nối với file sao lưu.')}>Dùng file sao lưu có sẵn…</Button>
                </div>
                <p className="mt-2 text-xs text-muted">
                  Đã có file từ máy khác hoặc từ trước? Hãy bấm <b className="text-ink">Dùng file sao lưu có sẵn</b>. Nút tạo mới sẽ xoá nội dung của file bạn chọn.
                </p>
              </>
            )}
            {backup.enabled && backup.remoteNewerAt && (
              <div className="mt-3">
                <BackupNotice />
              </div>
            )}
            {backup.error && <p className="mt-2 text-xs text-err">Lỗi: {backup.error}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button onClick={doExport} className="py-2 px-4">
              <Download size={15} /> Xuất file tiến độ
            </Button>
            <Button onClick={() => file.current?.click()} className="py-2 px-4">
              <Upload size={15} /> Khôi phục từ file
            </Button>
            <input ref={file} type="file" accept="application/json" hidden onChange={(e) => handleFileSelect(e.target.files?.[0])} />

            <Button
              variant="err"
              className="ml-auto py-2 px-4"
              onClick={() => setShowResetConfirm(true)}
            >
              <Trash2 size={15} /> Xoá toàn bộ tiến độ
            </Button>
          </div>
        </Card>
      </div>

      {doubles > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold text-ink">Lượt trả lời bị ghi trùng</h2>
          <Card className="space-y-3 p-5">
            <p className="text-xs leading-relaxed text-muted">
              Bản cũ của ứng dụng có lỗi ghi câu cuối của bài luyện tập 2 lần, nên vài câu bị hẹn ôn quá muộn hoặc bị tính sai thêm. Tìm thấy <b className="text-ink">{doubles}</b> lượt dư trên máy này.
            </p>
            <Button variant="primary" onClick={() => setAskRepair(true)}>Sửa lại tiến độ</Button>
          </Card>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Câu trùng giữa các bộ</h2>
        <Card className="space-y-3 p-5">
          <p className="text-xs leading-relaxed text-muted">
            Nhiều bộ lặp lại cùng một câu hỏi (ví dụ bản "Full" và bản theo chương). Từ giờ, trả lời một câu sẽ cập nhật cả các bản trùng nội dung và cùng đáp án, nên bạn không phải học lại. Câu trùng nhưng khác đáp án được giữ riêng. Hiện có{' '}
            <b className="text-ink">{twin.groups}</b> nhóm câu trùng, gồm <b className="text-ink">{twin.items}</b> câu.
          </p>
          <Button
            onClick={async () => {
              const n = await syncTwinProgress()
              toast.success(n ? `Đã cập nhật tiến độ của ${n} câu trùng.` : 'Không có câu trùng nào cần cập nhật.')
            }}
          >
            Đồng bộ tiến độ đã học trước đây
          </Button>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Bộ nhớ trên máy</h2>
        <Card className="space-y-3 p-5">
          <p className="text-xs leading-relaxed text-muted">
            Chỗ chứa bộ học tự tải lên: đã dùng khoảng <b className="text-ink">{localStoragePercent()}%</b>. Phần này có giới hạn riêng, thường đủ cho khoảng 10.000 câu.
          </p>
          {!store?.supported ? (
            <p className="text-xs text-muted">Trình duyệt này không báo được thông tin bộ nhớ.</p>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-muted">
                {store.persisted
                  ? 'Lưu trữ bền: trình duyệt sẽ không tự xóa tiến độ của bạn khi máy thiếu chỗ.'
                  : 'Lưu trữ thường: khi máy thiếu chỗ, trình duyệt có thể tự xóa dữ liệu của trang. Hãy xin lưu trữ bền và vẫn nên sao lưu định kỳ.'}
              </p>
              <p className="text-xs text-muted">
                Toàn bộ ứng dụng: đã dùng <b className="text-ink">{formatBytes(store.usage)}</b> trên tối đa khoảng {formatBytes(store.quota)}.
              </p>
              {!store.persisted && (
                <Button
                  onClick={async () => {
                    const ok = await requestPersistence()
                    setStore(await storageStatus())
                    if (ok) toast.success('Đã bật lưu trữ bền.')
                    else toast.info('Trình duyệt chưa cấp lưu trữ bền. Cài ứng dụng ra màn hình chính hoặc dùng app thường xuyên sẽ tăng khả năng được cấp.')
                  }}
                >
                  Xin lưu trữ bền
                </Button>
              )}
            </>
          )}
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Trạng thái nạp ngân hàng câu hỏi</h2>
        <Card className="divide-y divide-line overflow-hidden">
          {loadReports.map((r) => (
            <div key={r.file} className="p-4 text-xs">
              <div className="flex items-center gap-2">
                {r.ok ? <CheckCircle2 size={15} className="text-ok shrink-0" /> : <AlertTriangle size={15} className="text-err shrink-0" />}
                <span className="font-semibold text-ink">{r.file}</span>
                <span className="text-muted">({r.id})</span>
              </div>
              {[...r.errors.map((e) => ['text-err font-medium', e]), ...r.warnings.map((w) => ['text-muted', w])].map(([cls, t], i) => (
                <div key={i} className={`mt-1 pl-6 ${cls}`}>
                  {t}
                </div>
              ))}
            </div>
          ))}
        </Card>
      </div>

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={async () => {
          await resetAll()
          toast.success('Đã xoá toàn bộ tiến độ học tập.')
        }}
        title="Xoá toàn bộ tiến độ học?"
        description="Toàn bộ lịch sử làm bài, các hộp Leitner SRS và kết quả thi thử sẽ bị xoá vĩnh viễn (các ghi chú cá nhân của bạn vẫn được giữ lại).\n\nHành động này KHÔNG THỂ HOÀN TÁC."
        confirmText="Xoá vĩnh viễn"
        cancelText="Hủy bỏ"
        tone="danger"
      />

      <ConfirmDialog
        open={askRepair}
        onClose={() => setAskRepair(false)}
        onConfirm={async () => {
          doExport()
          try {
            const n = await repairDoubles()
            toast.success(`Đã bỏ ${n} lượt ghi trùng và tính lại tiến độ.`)
          } catch (e) {
            toast.error(`Chưa sửa được, tiến độ vẫn như cũ: ${(e as Error).message}`)
          }
        }}
        title={`Bỏ ${doubles} lượt ghi trùng?`}
        description={`Ứng dụng sẽ tải về một file sao lưu trước, rồi xoá lượt dư, trừ lại số lần đúng/sai và lùi hộp ôn của các câu bị nhảy hộp.\n\nCâu bạn đã học tiếp sau đó thì giữ nguyên hộp. Chuỗi ngày học không đổi.`}
        confirmText="Sao lưu rồi sửa"
        cancelText="Để sau"
      />

      <ConfirmDialog
        open={!!pendingImport}
        onClose={() => setPendingImport(null)}
        onConfirm={confirmImport}
        title="Khôi phục tiến độ từ file?"
        description={`File chứa ${pendingImport?.progress.length ?? 0} bản ghi tiến độ.\n\nLưu ý: Quá trình khôi phục sẽ ghi đè lên toàn bộ tiến độ hiện tại trên trình duyệt này.`}
        confirmText="Khôi phục ngay"
        cancelText="Hủy"
        tone="primary"
      />
    </div>
  )
}
