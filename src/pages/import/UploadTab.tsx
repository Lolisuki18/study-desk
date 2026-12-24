import { AlertCircle, CheckCircle2, Copy, Download, FileSpreadsheet, Headphones, Plus, UploadCloud } from 'lucide-react'
import { Button, Card } from '../../components/ui'
import { taskSummary } from '../../services/english/englishTasks'
import { KIND_NAME } from '../../services/english/englishFiles'
import { SHEET_SAMPLES, isSheetFile } from '../../services/templates/sheet'
import { DeckNames, ParsedPreview } from './ParsedPreview'
import type { ImportState } from './useImportState'

export default function UploadTab({ s }: { s: ImportState }) {
  const { jsonInput, setJsonInput, fileName, setFileName, rawParsedResult, into, handleDownloadSheet, parsedData, parsedLesson, handleSaveLesson, parsedTask, handleSaveTask, validationErrors, handleFileChange, validateRawJson, handleSaveCollection, replaces, handleCopyErrors } = s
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
            className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-surface-low px-6 py-10 text-center transition-all hover:bg-surface-hover cursor-pointer"
          >
            <input
              type="file"
              accept=".json,.xlsx,.csv,.tsv,.xls,application/json"
              aria-label="Chọn file Excel, CSV hoặc JSON"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = '' // the same file, corrected, can be chosen again
                if (file) handleFileChange(file)
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary mb-3">
              <UploadCloud size={28} />
            </div>
            <h3 className="text-base font-semibold text-ink">
              {fileName ? fileName : 'Chọn hoặc kéo thả file Excel, CSV hoặc JSON'}
            </h3>
            <p className="mt-1 text-xs text-muted max-w-sm leading-relaxed">
              Từ vựng và câu hỏi trắc nghiệm nhận cả Excel (.xlsx), CSV và JSON. Bài nghe, đọc, nói, viết tiếng Anh dùng JSON. Bạn được xem trước khi lưu.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-card border border-line px-3 py-1.5 text-xs font-semibold text-primary">
              <FileSpreadsheet size={14} /> Duyệt file từ máy tính
            </span>
          </div>

          <div className="mt-6 space-y-3 border-t border-line pt-5">
            <h3 className="text-sm font-semibold text-ink">File mẫu để điền</h3>
            <p className="text-xs leading-relaxed text-muted">
              Giữ nguyên dòng đầu ghi tên cột, xoá các dòng ví dụ rồi điền nội dung của bạn, mỗi dòng một từ hoặc một câu. Cột nào không cần thì bỏ trống. File có nhiều trang tính thì app đọc hết các trang có dòng tên cột.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {SHEET_SAMPLES.map((m) => (
                <li key={m.id} className="space-y-2 rounded-xl border border-line bg-surface-low p-3">
                  <div className="text-sm font-semibold text-ink">{m.name}</div>
                  <div className="text-xs text-muted">Cột: {m.rows[0].join(', ')}</div>
                  <div className="flex flex-wrap gap-2">
                    <Button aria-label={`Tải mẫu Excel: ${m.name}`} onClick={() => handleDownloadSheet(m, 'xlsx')}>
                      <Download size={15} /> Excel
                    </Button>
                    <Button aria-label={`Tải mẫu CSV: ${m.name}`} onClick={() => handleDownloadSheet(m, 'csv')}>
                      <Download size={15} /> CSV
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Paste Area (collapsible / secondary) */}
          <div className="mt-6 pt-5 border-t border-line">
            <details className="group">
              <summary className="text-xs font-semibold text-muted hover:text-ink cursor-pointer list-none flex items-center justify-between">
                <span>Hoặc dán trực tiếp mã JSON vào đây</span>
                <span className="text-[11px] font-normal text-primary group-open:rotate-180 transition-transform">
                  ▼
                </span>
              </summary>
              <div className="mt-3 space-y-2">
                <textarea
                  rows={8}
                  value={jsonInput}
                  onChange={(e) => {
                    setFileName('')
                    setJsonInput(e.target.value)
                    validateRawJson(e.target.value)
                  }}
                  placeholder="Dán nội dung JSON vào đây..."
                  className="w-full rounded-2xl border border-line bg-surface-low p-3.5 font-mono text-xs text-ink outline-none focus:border-primary"
                />
              </div>
            </details>
          </div>
        </Card>

        {/* Validation Feedback & Preview */}
        {validationErrors.length > 0 && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-5 space-y-2">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-semibold text-sm">
              <AlertCircle size={18} />
              <span>Phát hiện {validationErrors.length} lỗi trong file:</span>
            </div>
            <ul className="list-disc pl-6 space-y-1 text-xs text-rose-800 dark:text-rose-300">
              {validationErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
            {!isSheetFile(fileName) && (<>
            <Button onClick={handleCopyErrors} className="px-3 text-xs">
              <Copy size={14} /> Sao chép lỗi để nhờ AI sửa
            </Button>
            <p className="text-[11px] text-muted pt-1">
              Gợi ý: Mở tab <b>"Thư viện JSON mẫu"</b> để tham khảo cấu trúc chuẩn của từng trường dữ liệu.
            </p>
            </>)}
          </div>
        )}

        {rawParsedResult && isSheetFile(fileName) && (
          <>
            {!into && <Card className="p-5 sm:p-6"><DeckNames s={s} /></Card>}
            <ParsedPreview s={s} />
          </>
        )}

        {parsedTask && (
          <Card className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={18} />
              <span>File hợp lệ! Đây là {KIND_NAME[parsedTask.skill]}.</span>
            </div>
            <div className="space-y-1 rounded-2xl border border-line p-4">
              <h4 className="text-base font-semibold text-ink">{parsedTask.title}</h4>
              <p className="text-xs text-muted">{taskSummary(parsedTask)}</p>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={handleSaveTask}>
                <Plus size={16} /> Lưu {KIND_NAME[parsedTask.skill]}
              </Button>
            </div>
          </Card>
        )}

        {parsedLesson && (
          <Card className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={18} />
              <span>Bài nghe hợp lệ! Sẵn sàng thêm vào phòng Nghe.</span>
            </div>
            <div className="space-y-1 rounded-2xl border border-line p-4">
              <h4 className="flex items-center gap-2 text-base font-semibold text-ink">
                <Headphones size={17} className="text-primary" /> {parsedLesson.title}
              </h4>
              <p className="text-xs text-muted">
                {parsedLesson.form.length} câu điền đáp án · {parsedLesson.long.length} đoạn dài · {parsedLesson.dictation.length} câu chép chính tả · Giọng {parsedLesson.accent === 'US' ? 'Mỹ' : 'Anh'}
              </p>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={handleSaveLesson}>
                <Plus size={16} /> Lưu bài nghe
              </Button>
            </div>
          </Card>
        )}

        {parsedData && (
          <Card className="p-6 border-emerald-300 dark:border-emerald-800 bg-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                <CheckCircle2 size={18} />
                <span>Dữ liệu hợp lệ! Sẵn sàng thêm vào hệ thống.</span>
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                {parsedData.items.length} câu hỏi
              </span>
            </div>

            <div className="rounded-2xl border border-line bg-card p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-semibold text-ink">{parsedData.title}</h4>
                <span className="rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                  Môn: {parsedData.subject}
                </span>
              </div>
              <p className="text-xs text-muted">{parsedData.description}</p>
              <div className="text-[11px] text-muted font-mono pt-1">
                Mã ID: <b>{parsedData.id}</b> · Định dạng: <b>{parsedData.contentType}</b>
              </div>
            </div>

            {replaces ? (
              <div role="alert" className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-ink dark:border-amber-800 dark:bg-amber-950/30">
                <p className="font-semibold">
                  Bạn đã có một bộ mang mã này: "{replaces.title}" ({replaces.items.length} câu).
                </p>
                <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed">
                  <li><b>Lưu thành bộ mới:</b> giữ nguyên bộ cũ. Chọn mục này nếu đây là chương hoặc bài khác.</li>
                  <li><b>Cập nhật bộ cũ:</b> thay toàn bộ nội dung cũ bằng file này, kể cả những câu bạn đã sửa. Tiến độ đi theo mã của từng câu.</li>
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onClick={() => handleSaveCollection(true)}>
                    <Plus size={16} /> Lưu thành bộ mới
                  </Button>
                  <Button onClick={() => handleSaveCollection()}>Cập nhật bộ cũ</Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="primary"
                  onClick={() => handleSaveCollection()}
                  className="px-6 py-2.5 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Plus size={16} /> Lưu vào bộ học & Bắt đầu học
                </Button>
              </div>
            )}
          </Card>
        )}
      </div>
  )
}
