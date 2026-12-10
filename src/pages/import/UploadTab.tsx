import { AlertCircle, CheckCircle2, FileJson, Plus, UploadCloud } from 'lucide-react'
import { Button, Card } from '../../components/ui'
import type { ImportState } from './useImportState'

export default function UploadTab({ s }: { s: ImportState }) {
  const { jsonInput, setJsonInput, fileName, parsedData, validationErrors, handleFileChange, validateRawJson, handleSaveCollection } = s
  return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          {/* Drag & Drop File Box */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const file = e.dataTransfer.files[0]
              if (file) handleFileChange(file)
            }}
            className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 px-6 py-10 text-center transition-all hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 cursor-pointer"
          >
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileChange(file)
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20 mb-3">
              <UploadCloud size={28} />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-ink">
              {fileName ? fileName : 'Chọn hoặc kéo thả file .json vào đây'}
            </h3>
            <p className="mt-1 text-xs text-muted max-w-sm leading-relaxed">
              Hệ thống sẽ tự động đọc, kiểm tra cấu trúc câu hỏi và cho phép bạn xem trước trước khi lưu.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-card border border-line px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 shadow-2xs">
              <FileJson size={14} /> Duyệt file từ máy tính
            </span>
          </div>

          {/* Direct Paste Area (collapsible / secondary) */}
          <div className="mt-6 pt-5 border-t border-line">
            <details className="group">
              <summary className="text-xs font-bold text-muted hover:text-ink cursor-pointer list-none flex items-center justify-between">
                <span>Hoặc dán trực tiếp mã JSON vào đây</span>
                <span className="text-[11px] font-normal text-indigo-600 dark:text-indigo-400 group-open:rotate-180 transition-transform">
                  ▼
                </span>
              </summary>
              <div className="mt-3 space-y-2">
                <textarea
                  rows={8}
                  value={jsonInput}
                  onChange={(e) => {
                    setJsonInput(e.target.value)
                    validateRawJson(e.target.value)
                  }}
                  placeholder="Dán nội dung JSON vào đây..."
                  className="w-full rounded-2xl border border-line bg-slate-50 dark:bg-slate-900/60 p-3.5 font-mono text-xs text-ink outline-none focus:border-indigo-500"
                />
              </div>
            </details>
          </div>
        </Card>

        {/* Validation Feedback & Preview */}
        {validationErrors.length > 0 && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-5 space-y-2">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-bold text-sm">
              <AlertCircle size={18} />
              <span>Phát hiện {validationErrors.length} lỗi trong file JSON:</span>
            </div>
            <ul className="list-disc pl-6 space-y-1 text-xs text-rose-800 dark:text-rose-300 font-mono">
              {validationErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
            <p className="text-[11px] text-muted pt-1">
              Gợi ý: Mở tab <b>"Thư viện JSON mẫu"</b> để tham khảo cấu trúc chuẩn của từng trường dữ liệu.
            </p>
          </div>
        )}

        {parsedData && (
          <Card className="p-6 border-emerald-300 dark:border-emerald-800 bg-gradient-to-br from-emerald-50/40 via-card to-card dark:from-emerald-950/20 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
                <CheckCircle2 size={18} />
                <span>Dữ liệu hợp lệ! Sẵn sàng thêm vào hệ thống.</span>
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {parsedData.items.length} câu hỏi
              </span>
            </div>

            <div className="rounded-2xl border border-line bg-card p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-bold text-ink">{parsedData.title}</h4>
                <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900">
                  Môn: {parsedData.subject}
                </span>
              </div>
              <p className="text-xs text-muted">{parsedData.description}</p>
              <div className="text-[11px] text-muted font-mono pt-1">
                Mã ID: <b>{parsedData.id}</b> · Định dạng: <b>{parsedData.contentType}</b>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="primary"
                onClick={handleSaveCollection}
                className="px-6 py-2.5 text-sm font-bold shadow-md shadow-emerald-600/20 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <Plus size={16} /> Lưu vào bộ học & Bắt đầu học
              </Button>
            </div>
          </Card>
        )}
      </div>
  )
}
