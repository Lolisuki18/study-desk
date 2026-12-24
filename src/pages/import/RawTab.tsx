import { Check, Copy, Lightbulb, Sparkles } from 'lucide-react'
import { Button, Card } from '../../components/ui'
import { cx } from '../../utils'
import type { ImportState } from './useImportState'

export default function RawTab({ s }: { s: ImportState }) {
  const { rawTitle, setRawTitle, rawSubject, setRawSubject, rawContent, setRawContent, rawParsedResult, setRawParsedResult, rawWarnings, rawSkipped, handleParseRaw, handleSaveRawCollection, toast } = s
  return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8 space-y-5">
          <div>
            <div className="flex items-center gap-2 font-extrabold text-base text-ink">
              <Sparkles size={18} className="text-primary" />
              <span>Trình chuyển đổi văn bản thô / ChatGPT sang Bộ học</span>
            </div>
            <p className="mt-1 text-xs text-muted leading-relaxed">
              Dán nguyên văn câu hỏi copy từ ChatGPT, Word, PDF hoặc tài liệu ôn thi. Parser thông minh sẽ tự động tách câu hỏi, đáp án A-B-C-D và lời giải thích.
            </p>
          </div>

          {/* Title & Subject Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="raw-title" className="block text-xs font-semibold text-ink mb-1.5">Tên bộ câu hỏi:</label>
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

          {/* Raw Text Textarea */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-ink">Nội dung câu hỏi hoặc danh sách từ vựng:</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const sample = `Câu 1: Đảng Cộng sản Việt Nam ra đời vào ngày tháng năm nào?
A. 03/02/1930
B. 19/08/1945
C. 02/09/1945
D. 30/04/1975
Đáp án: A. Giải thích: Hội nghị thành lập Đảng họp tại Cửu Long (Hương Cảng, Trung Quốc) do Nguyễn Ái Quốc chủ trì.

Câu 2: Cơ quan ngôn luận của Hội Việt Nam Cách mạng Thanh niên là tờ báo nào?
A. Báo Lao động
B. Báo Nhân dân
C. Báo Thanh niên
D. Báo Cứu quốc
Đáp án: C. Giải thích: Báo Thanh niên do Nguyễn Ái Quốc sáng lập ngày 21/6/1925.`
                    setRawContent(sample)
                    setRawTitle('Mẫu thử: Lịch sử Đảng')
                    setRawSubject('Mẫu thử')
                  }}
                  className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                >
                  Mẫu trắc nghiệm
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const sampleVocab = `ubiquitous /juːˈbɪk.wə.təs/ (adj): phổ biến, có mặt khắp nơi
Ví dụ: Smartphones are ubiquitous in modern society.
Dịch: Điện thoại thông minh có mặt khắp nơi trong xã hội hiện đại.
Collocations: ubiquitous presence, ubiquitous technology
Synonyms: omnipresent, pervasive

resilient /rɪˈzɪl.jənt/ (adj): kiên cường, có khả năng phục hồi nhanh
Ví dụ: Local communities have been remarkably resilient.
Dịch: Các cộng đồng địa phương đã tỏ ra kiên cường đáng kinh ngạc.
Collocations: highly resilient, resilient economy
Synonyms: adaptable, flexible, tough

pragmatic /præɡˈmæt.ɪk/ (adj): thực tế, thực dụng
Ví dụ: We need to adopt a pragmatic approach to this problem.
Dịch: Chúng ta cần áp dụng một cách tiếp cận thực tế cho vấn đề này.
Collocations: pragmatic approach, pragmatic solution
Synonyms: practical, realistic`
                    setRawContent(sampleVocab)
                    setRawTitle('Từ vựng Tiếng Anh Cốt lõi (Mẫu thử)')
                    setRawSubject('Tiếng Anh')
                  }}
                  className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
                >
                  Mẫu từ vựng Tiếng Anh
                </button>
              </div>
            </div>

            <textarea
              aria-label="Nội dung câu hỏi cần dán"
              rows={10}
              value={rawContent}
              onChange={(e) => {
                setRawContent(e.target.value)
                setRawParsedResult(null)
              }}
              placeholder={`Dán câu hỏi vào đây theo bất kỳ định dạng nào, ví dụ:\n\nCâu 1: Nội dung câu hỏi...\nA. Phương án 1\nB. Phương án 2\nC. Phương án 3\nD. Phương án 4\nĐáp án: A\nGiải thích: Vì lý do...`}
              className="w-full rounded-2xl border border-line bg-surface-low p-4 font-mono text-xs text-ink placeholder-slate-400 focus:outline-none focus:border-primary leading-relaxed"
            />
          </div>

          {/* AI Prompt Template Suggestion */}
          <div className="rounded-2xl border border-line bg-surface-low p-4 text-xs space-y-2">
            <div className="flex items-center justify-between font-semibold text-primary">
              <span className="flex items-center gap-1.5">
                <Lightbulb size={14} className="text-amber-500" />
                <span>Prompt mẫu chuẩn để nhờ ChatGPT / Gemini tạo đề</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const prompt = `Hãy soạn 15 câu trắc nghiệm về môn [TÊN MÔN HỌC, CHỦ ĐỀ CỦA BẠN].
Chỉ dùng thông tin trong tài liệu tôi dán ở cuối, không thêm kiến thức bên ngoài.
Định dạng mỗi câu như sau:
Câu [Số]: [Nội dung câu hỏi]
A. [Phương án A]
B. [Phương án B]
C. [Phương án C]
D. [Phương án D]
Đáp án: [Chữ cái đáp án đúng]
Giải thích: [Giải thích ngắn gọn súc tích lý do chọn]

TÀI LIỆU CỦA TÔI:
[Dán tài liệu vào đây]`
                  navigator.clipboard
                    .writeText(prompt)
                    .then(() => toast.info('Đã sao chép prompt mẫu vào clipboard!'))
                    .catch(() => toast.error('Trình duyệt không cho sao chép tự động. Hãy chọn và chép prompt thủ công.'))
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <Copy size={12} /> Sao chép prompt
              </button>
            </div>
            <p className="text-muted leading-relaxed text-[11px]">
              Gửi prompt cùng tài liệu của bạn cho AI, sau đó dán toàn bộ kết quả trả về vào khung trên. AI có thể sai, bạn nên đối chiếu đáp án với tài liệu.
            </p>
          </div>

          {/* Parse Action Button */}
          <div className="flex justify-end gap-2.5 pt-2 border-t border-line">
            <Button
              variant="primary"
              disabled={!rawContent.trim()}
              onClick={handleParseRaw}
              className="py-2.5 px-6 font-semibold"
            >
              <Sparkles size={16} /> Phân tích văn bản (Parse)
            </Button>
          </div>
        </Card>

        {/* Parsed Preview Area */}
        {rawParsedResult && (
          <Card className="p-6 sm:p-8 space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <Check size={13} /> Phân tích thành công {rawParsedResult.items.length} câu hỏi
                  </span>
                  <span className="text-xs text-muted font-medium">({rawParsedResult.contentType})</span>
                </div>
                <h3 className="text-lg font-extrabold text-ink mt-1.5">{rawParsedResult.title}</h3>
              </div>

              <Button variant="ok" onClick={handleSaveRawCollection} className="py-2.5 px-6 font-semibold">
                <Check size={16} /> Lưu thành bộ học mới
              </Button>
            </div>

            {rawWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <span className="font-semibold">{rawSkipped > 0 ? `Đã bỏ qua ${rawSkipped} câu vì không đọc chắc được đáp án hoặc phương án:` : 'Lưu ý khi phân tích:'}</span>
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
                      {it.type === 'multiple-choice' ? it.content.question : it.type === 'true-false' ? it.content.statement : it.type === 'vocabulary' ? it.content.term : ''}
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
        )}
      </div>
  )
}
