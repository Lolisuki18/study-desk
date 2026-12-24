import { Check } from 'lucide-react'
import { Button, Card } from '../../components/ui'
import { itemTitle } from '../../data'
import { cx } from '../../utils'
import type { ImportState } from './useImportState'

/** Name and subject of a deck read from pasted text or from a spreadsheet. */
export function DeckNames({ s: { rawTitle, setRawTitle, rawSubject, setRawSubject } }: { s: ImportState }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor="raw-title" className="block text-xs font-semibold text-ink mb-1.5">Tên bộ học:</label>
        <input
          type="text"
          id="raw-title"
          value={rawTitle}
          onChange={(e) => setRawTitle(e.target.value)}
          placeholder="Ví dụ: Ôn thi Lịch sử Đảng chương 2"
          className="w-full rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink placeholder-slate-400 focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label htmlFor="raw-subject" className="block text-xs font-semibold text-ink mb-1.5">
          Môn học / Chủ đề: <span className="font-normal text-muted">(để trống = "Bộ tự nhập")</span>
        </label>
        <input
          type="text"
          id="raw-subject"
          value={rawSubject}
          onChange={(e) => setRawSubject(e.target.value)}
          placeholder="Ví dụ: Lịch sử Đảng, Triết học, Tiếng Anh..."
          className="w-full rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink placeholder-slate-400 focus:outline-none focus:border-primary"
        />
      </div>
    </div>
  )
}

/** What was read, with the warnings, before it is saved. */
export function ParsedPreview({ s: { rawParsedResult, rawWarnings, rawSkipped, rawTitle, handleSaveRawCollection, targets, into, setIntoId, merged } }: { s: ImportState }) {
  if (!rawParsedResult) return null
  return (
    <Card className="p-6 sm:p-8 space-y-4 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <Check size={13} /> Đọc được {rawParsedResult.items.length} {rawParsedResult.contentType === 'vocabulary' ? 'từ' : 'câu'}
            </span>
          </div>
          <h3 className="text-lg font-extrabold text-ink mt-1.5">{into?.title ?? (rawTitle.trim() || rawParsedResult.title)}</h3>
        </div>

        <Button variant="ok" disabled={merged && !merged.added && !merged.updated} onClick={handleSaveRawCollection} className="py-2.5 px-6 font-semibold">
          <Check size={16} /> {into ? 'Lưu vào bộ này' : 'Lưu thành bộ học mới'}
        </Button>
      </div>

      {targets.length > 0 && (
        <div className="space-y-2 text-sm text-ink">
          <label className="flex flex-wrap items-center gap-2 font-semibold">
            Lưu vào:
            <select
              value={into?.id ?? ''}
              onChange={(e) => setIntoId(e.target.value)}
              className="min-h-11 min-w-0 max-w-full flex-1 basis-56 cursor-pointer rounded-xl border border-line bg-card px-3 text-sm font-semibold text-ink outline-none focus:border-primary"
            >
              <option value="">Bộ mới</option>
              {targets.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.items.length})
                </option>
              ))}
            </select>
          </label>
          {merged && (
            <div role="status" className="space-y-1 rounded-xl border border-line bg-surface-low p-3 text-xs leading-relaxed">
              <p className="text-sm">
                <b>{merged.added}</b> mục mới, <b>{merged.updated}</b> mục được cập nhật, <b>{merged.same}</b> mục đã có sẵn y hệt.
              </p>
              <p className="text-muted">
                Từ hoặc câu hỏi đã có trong bộ được giữ tiến độ. Ô bỏ trống không xoá nội dung cũ, và mục không có trong lần nhập này vẫn được giữ lại. Nếu bạn sửa chữ của chính từ hoặc câu hỏi, app coi đó là mục mới.
              </p>
            </div>
          )}
        </div>
      )}

      {rawWarnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
          <span className="font-semibold">{rawSkipped > 0 ? `Đã bỏ qua ${rawSkipped} mục vì không đọc chắc được:` : 'Lưu ý khi phân tích:'}</span>
          <ul className="list-disc pl-5 space-y-0.5">
            {rawWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Question Items Preview */}
      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {rawParsedResult.items.map((it, idx) => (
          <div key={it.id} className="rounded-2xl border border-line bg-card p-4 space-y-2 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[10px] font-semibold text-primary">
                {idx + 1}
              </span>
              <p className="font-semibold text-ink leading-snug">
                {itemTitle(it)}
              </p>
            </div>

            {it.type === 'multiple-choice' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-7.5">
                {it.content.options.map((o) => {
                  const isRight = it.content.answer.includes(o.key)
                  return (
                    <div
                      key={o.key}
                      className={cx(
                        'flex items-center gap-2 rounded-xl p-2 border transition-colors',
                        isRight
                          ? 'border-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 font-semibold'
                          : 'border-line text-muted',
                      )}
                    >
                      <span className="font-semibold font-mono">[{o.key}]</span>
                      <span>{o.text}</span>
                    </div>
                  )
                })}
              </div>
            )}

            {it.type === 'true-false' && (
              <div className="pl-7.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Đáp án: {it.content.answer ? 'Đúng' : 'Sai'}</div>
            )}
            {it.type === 'vocabulary' && <div className="pl-7.5 text-[11px] text-muted">{it.content.meaning}</div>}

            {it.type === 'multiple-choice' && it.content.explanation && (
              <div className="pl-7.5 pt-1 text-[11px] text-muted italic">
                Giải thích: {it.content.explanation}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}
