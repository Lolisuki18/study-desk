import { Check, Copy, Download, FileJson, Lightbulb } from 'lucide-react'
import { TEMPLATES } from '../../services/templates/examples'
import { Button, Card } from '../../components/ui'
import { cx } from '../../utils'
import type { ImportState } from './useImportState'

export default function TemplatesTab({ s }: { s: ImportState }) {
  const { selectedTemplate, setSelectedTemplate, copied, handleCopyTemplate, handleDownloadTemplate } = s
  return (
      <div className="space-y-6">
        {/* Template Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {TEMPLATES.map((tmpl) => {
            const isSelected = selectedTemplate.id === tmpl.id
            return (
              <button
                key={tmpl.id}
                onClick={() => setSelectedTemplate(tmpl)}
                className={cx(
                  'rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-line bg-card text-muted hover:border-slate-300 dark:hover:border-slate-700 hover:text-ink',
                )}
              >
                <span>{tmpl.name}</span>
                <span className={cx('text-[10px] px-1.5 rounded-full font-normal', isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-muted')}>
                  {tmpl.badge}
                </span>
              </button>
            )
          })}
        </div>

        {/* Template Details Card */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-line">
            <div>
              <h3 className="text-base font-bold text-ink flex items-center gap-2">
                <FileJson size={18} className="text-indigo-600 dark:text-indigo-400" />
                <span>Mẫu JSON: {selectedTemplate.name}</span>
              </h3>
              <p className="text-xs text-muted mt-0.5">{selectedTemplate.desc}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={() => handleCopyTemplate(selectedTemplate.data)}
                className="py-1.5 px-3 text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check size={14} className="text-ok" /> : <Copy size={14} />}
                <span>{copied ? 'Đã chép' : 'Sao chép mẫu'}</span>
              </Button>
              <Button
                variant="primary"
                onClick={() => handleDownloadTemplate(selectedTemplate)}
                className="py-1.5 px-3.5 text-xs font-bold cursor-pointer"
              >
                <Download size={14} />
                <span>Tải file .json</span>
              </Button>
            </div>
          </div>

          {/* Code Display */}
          <div className="relative">
            <pre className="max-h-96 overflow-auto rounded-2xl border border-line bg-slate-900 p-4 font-mono text-xs text-slate-100 leading-relaxed">
              <code>{JSON.stringify(selectedTemplate.data, null, 2)}</code>
            </pre>
          </div>

          {/* Quick Schema Guide */}
          <div className="rounded-2xl border border-line bg-slate-50/60 dark:bg-slate-900/40 p-4 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-ink"><Lightbulb size={14} className="text-amber-500" /> Hướng dẫn điền thông tin:</div>
            <ul className="space-y-1 text-muted leading-relaxed list-disc pl-5">
              <li><b className="text-ink">id:</b> Mã định danh chỉ gồm chữ thường, số và dấu gạch ngang (VD: <code>triet-hoc-chuong-1</code>), không trùng bộ nào có sẵn. Đổi <code>id</code> sau khi đã học sẽ mất tiến độ.</li>
              <li><b className="text-ink">title, subject, description:</b> Tên bộ học, tên môn học để lọc, và mô tả ngắn (<code>description</code> là bắt buộc).</li>
              <li><b className="text-ink">contentType:</b> <code>multiple-choice</code>, <code>true-false</code>, <code>theory</code>, <code>vocabulary</code>, <code>programming</code> hoặc <code>mixed</code> (nếu bộ có nhiều loại).</li>
              <li><b className="text-ink">items:</b> Mỗi mục cần <code>id</code> riêng trong bộ (không chứa <code>::</code>), <code>type</code> và <code>content</code>. Tùy chọn: <code>tags</code>, <code>source.ref</code>, <code>enrichment</code>.</li>
              <li><b className="text-ink">options (với trắc nghiệm):</b> Mảng các phương án gồm <code>key</code> (A, B, C, D) và <code>text</code>.</li>
              <li><b className="text-ink">answer:</b> Phím đáp án đúng (ví dụ <code>"A"</code>, hoặc <code>"ABC"</code> nếu câu hỏi chọn nhiều đáp án).</li>
              <li><b className="text-ink">explanation:</b> Lời giải thích hiển thị sau khi nộp bài hoặc khi lật mặt sau thẻ.</li>
            </ul>
          </div>
        </Card>
      </div>
  )
}
