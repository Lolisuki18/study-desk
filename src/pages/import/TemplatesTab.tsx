import { Check, Copy, Download, FileJson, Lightbulb, Sparkles } from 'lucide-react'
import { ENGLISH_TEMPLATES, TEMPLATES } from '../../services/templates/examples'
import { Button, Card } from '../../components/ui'
import { cx } from '../../utils'
import type { ImportState } from './useImportState'

export default function TemplatesTab({ s }: { s: ImportState }) {
  const { selectedTemplate, setSelectedTemplate, copied, handleCopyTemplate, handleCopyPrompt, handleDownloadTemplate } = s
  const english = selectedTemplate.english
  return (
      <div className="space-y-6">
        {/* Template Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {[...TEMPLATES, ...ENGLISH_TEMPLATES].map((tmpl) => {
            const isSelected = selectedTemplate.id === tmpl.id
            return (
              <button
                key={tmpl.id}
                onClick={() => setSelectedTemplate(tmpl)}
                className={cx(
                  'rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5',
                  isSelected
                    ? 'bg-primary text-white dark:text-indigo-950'
                    : 'border border-line bg-card text-muted hover:border-primary/50 hover:text-ink',
                )}
              >
                <span>{tmpl.name}</span>
                <span className={cx('text-[10px] px-1.5 rounded-full font-normal', isSelected ? 'bg-white/20 text-current' : 'bg-surface-hover text-muted')}>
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
              <h3 className="text-base font-semibold text-ink flex items-center gap-2">
                <FileJson size={18} className="text-primary" />
                <span>Mẫu JSON: {selectedTemplate.name}</span>
              </h3>
              <p className="text-xs text-muted mt-0.5">{selectedTemplate.desc}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <Button onClick={() => handleCopyPrompt(selectedTemplate)} className="py-1.5 px-3 text-xs font-semibold cursor-pointer">
                <Sparkles size={14} />
                <span>Sao chép prompt cho AI</span>
              </Button>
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
                className="py-1.5 px-3.5 text-xs font-semibold cursor-pointer"
              >
                <Download size={14} />
                <span>Tải file .json</span>
              </Button>
            </div>
          </div>

          {!english && (
            <p className="text-xs leading-relaxed text-muted">
              Có sẵn giáo trình hoặc đề cương? Sao chép prompt, dán vào ChatGPT hoặc Claude cùng tài liệu của bạn, rồi dán kết quả vào mục "Tải lên file JSON".
              Study Hub không có AI và không gửi tài liệu đi đâu. AI có thể sai, bạn nên đối chiếu đáp án với tài liệu trước khi học.
            </p>
          )}

          {/* Code Display */}
          <div className="relative">
            <pre className="max-h-96 overflow-auto rounded-2xl border border-line bg-slate-900 p-4 font-mono text-xs text-slate-100 leading-relaxed">
              <code>{JSON.stringify(selectedTemplate.data, null, 2)}</code>
            </pre>
          </div>

          {/* Quick Schema Guide */}
          <div className="rounded-2xl border border-line bg-surface-low p-4 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-ink"><Lightbulb size={14} className="text-amber-500" /> Hướng dẫn điền thông tin:</div>
            {english && english !== 'listening' ? (
            <ul className="space-y-1 text-muted leading-relaxed list-disc pl-5">
              <li><b className="text-ink">skill:</b> <code>{english}</code>, để ứng dụng biết đưa đề vào phòng nào. <b className="text-ink">title:</b> tên đề; tải lại cùng <code>title</code> sẽ thay đề cũ.</li>
              {english === 'reading' && (<>
                <li><b className="text-ink">passage:</b> đoạn văn, xuống đoạn bằng <code>\n\n</code>. Tùy chọn: <code>field</code> (lĩnh vực).</li>
                <li><b className="text-ink">questions:</b> bắt buộc <code>statement</code> và <code>correct</code> (<code>TRUE</code>, <code>FALSE</code>, <code>NOT GIVEN</code>). Tùy chọn: <code>explanation</code>, <code>quote</code>.</li>
                <li><b className="text-ink">Câu trắc nghiệm:</b> thêm <code>options</code> (danh sách lựa chọn), <code>correct</code> là chữ cái <code>A</code>, <code>B</code>, <code>C</code>… theo thứ tự.</li>
                <li><b className="text-ink">Câu điền từ:</b> đặt <code>___</code> vào chỗ trống trong <code>statement</code>, thay <code>correct</code> bằng <code>answers</code> (danh sách các cách viết được chấp nhận).</li>
              </>)}
              {english === 'speaking' && (<>
                <li><b className="text-ink">part1:</b> danh sách câu hỏi, bắt buộc <code>question</code>. Tùy chọn: <code>modelAnswer</code>, <code>translation</code>, <code>keyVocab</code>.</li>
                <li><b className="text-ink">part2:</b> một thẻ, bắt buộc <code>cuePrompt</code>. Tùy chọn: <code>bulletPoints</code>, <code>modelAnswer</code>, <code>keyVocab</code>.</li>
                <li><b className="text-ink">part3:</b> danh sách câu hỏi thảo luận, viết giống <code>part1</code>.</li>
                <li>Cần ít nhất một trong ba phần. <code>tip</code> (lời khuyên) là tùy chọn.</li>
              </>)}
              {english === 'writing' && (<>
                <li><b className="text-ink">taskType:</b> <code>Task 1</code> (150 từ, 20 phút) hoặc <code>Task 2</code> (250 từ, 40 phút). <b className="text-ink">prompt:</b> đề bài.</li>
                <li>Tùy chọn: <code>sample</code> (bài mẫu), <code>keyVocab</code>. Đề tải lên không hiện được biểu đồ, nên với Task 1 hãy ghi số liệu vào <code>prompt</code>.</li>
              </>)}
            </ul>
            ) : english ? (
            <ul className="space-y-1 text-muted leading-relaxed list-disc pl-5">
              <li><b className="text-ink">title:</b> Tên bài nghe. Tải lại file cùng <code>title</code> sẽ thay bài cũ.</li>
              <li><b className="text-ink">accent:</b> <code>UK</code> (mặc định) hoặc <code>US</code>.</li>
              <li><b className="text-ink">form:</b> Nghe rồi điền đáp án. Bắt buộc: <code>label</code> (tên ô cần điền), <code>spokenText</code> (lời được đọc), <code>answer</code>. Tùy chọn: <code>question</code> (lời người hỏi, đọc bằng giọng thứ hai), <code>tip</code>, <code>context</code> (ngữ cảnh, chỉ hiện sau khi kiểm tra đáp án).</li>
              <li><b className="text-ink">dictation:</b> Nghe rồi chép cả câu. Bắt buộc: <code>text</code>. Tùy chọn: <code>title</code>, <code>translation</code>, <code>keyFocus</code>.</li>
              <li><b className="text-ink">long:</b> Đoạn nghe dài có câu hỏi. Bắt buộc: <code>title</code>, <code>lines</code> (các lượt nói, mỗi lượt có <code>text</code>; người thứ hai thêm <code>"second": true</code>) và <code>questions</code>. Tùy chọn: <code>kind</code>.</li>
              <li><b className="text-ink">Câu hỏi của long:</b> <code>statement</code>, <code>quote</code> (câu chứa đáp án, chép nguyên văn trong một lượt nói), cùng với <code>options</code> và <code>correct</code> (trắc nghiệm) hoặc <code>answers</code> (điền từ, <code>statement</code> có <code>___</code>).</li>
              <li>Chỉ cần có một trong ba phần <code>form</code>, <code>long</code>, <code>dictation</code>.</li>
            </ul>
            ) : (
            <ul className="space-y-1 text-muted leading-relaxed list-disc pl-5">
              <li><b className="text-ink">id:</b> Mã định danh chỉ gồm chữ thường, số và dấu gạch ngang (VD: <code>triet-hoc-chuong-1</code>), không trùng bộ nào có sẵn. Đổi <code>id</code> sau khi đã học sẽ mất tiến độ.</li>
              <li><b className="text-ink">title, subject, description:</b> Tên bộ học, tên môn học để lọc, và mô tả ngắn (<code>description</code> là bắt buộc).</li>
              <li><b className="text-ink">contentType:</b> <code>multiple-choice</code>, <code>true-false</code>, <code>theory</code>, <code>vocabulary</code>, <code>programming</code> hoặc <code>mixed</code> (nếu bộ có nhiều loại).</li>
              <li><b className="text-ink">items:</b> Mỗi mục cần <code>id</code> riêng trong bộ (không chứa <code>::</code>), <code>type</code> và <code>content</code>. Tùy chọn: <code>tags</code>, <code>source.ref</code>, <code>enrichment</code>.</li>
              <li><b className="text-ink">options (với trắc nghiệm):</b> Mảng các phương án gồm <code>key</code> (A, B, C, D) và <code>text</code>.</li>
              <li><b className="text-ink">answer:</b> Phím đáp án đúng (ví dụ <code>"A"</code>, hoặc <code>"ABC"</code> nếu câu hỏi chọn nhiều đáp án).</li>
              <li><b className="text-ink">explanation:</b> Lời giải thích hiển thị sau khi nộp bài hoặc khi lật mặt sau thẻ.</li>
            </ul>
            )}
          </div>
        </Card>
      </div>
  )
}
