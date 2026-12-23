import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { cx } from '../../utils'
import { isReadingCorrect, optionLetter, readingAnswer, type ReadingQuestion, type TFNGChoice } from '../../services/english/readingLab'

interface Props {
  q: ReadingQuestion
  idx: number
  value?: string
  onChange: (v: string) => void
  revealed: boolean
  children?: ReactNode
}

/** One reading question of any kind. The answer, the explanation and `children` stay hidden until `revealed`. */
export function ReadingQuestionCard({ q, idx, value, onChange, revealed, children }: Props) {
  const isCorrect = isReadingCorrect(q, value)
  return (
    <div
      className={cx(
        'rounded-2xl border-2 p-4 sm:p-5 space-y-3.5 transition-all bg-card',
        revealed && isCorrect && 'border-[#1b6d24] bg-[#d6f5d6]/30 dark:bg-[#00390a]/30',
        revealed && !isCorrect && 'border-[#ba1a1a] bg-[#ffdad6]/30 dark:bg-[#93000b]/30',
        !revealed && 'border-line hover:border-primary/50'
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-semibold text-primary">
          {idx + 1}
        </span>
        <p className="text-xs sm:text-sm font-bold text-ink leading-snug">
          {q.statement}
        </p>
      </div>

      {q.answers ? (
        <input
          value={value ?? ''}
          disabled={revealed}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`Từ cần điền, câu ${idx + 1}`}
          placeholder="Gõ từ cần điền"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="min-h-[44px] w-full rounded-lg border border-line bg-card px-3 text-sm text-ink outline-none focus:border-primary"
        />
      ) : (
      <div className={cx('grid gap-2 pt-1', !q.options && 'grid-cols-3')}>
        {(q.options ? q.options.map((_, i) => optionLetter(i)) : ['TRUE', 'FALSE', 'NOT GIVEN'] satisfies TFNGChoice[]).map((c, i) => (
          <button
            key={c}
            disabled={revealed}
            onClick={() => onChange(c)}
            className={cx(
              'min-h-[44px] rounded-lg py-2.5 text-sm font-semibold transition-all cursor-pointer border',
              q.options ? 'px-3 text-left' : 'text-center',
              value === c
                ? 'bg-primary text-white dark:text-indigo-950 border-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'border-line bg-card text-muted hover:border-primary/60',
              revealed && q.correct === c && 'bg-[#1b6d24] text-white border-[#1b6d24]',
              revealed && value === c && q.correct !== c && 'bg-[#ba1a1a] text-white border-[#ba1a1a]'
            )}
          >
            {q.options ? `${c}. ${q.options[i]}` : c}
          </button>
        ))}
      </div>
      )}

      {/* Feedback & In-depth Explanation */}
      {revealed && (
        <div className="rounded-xl border border-line bg-surface-low p-3.5 space-y-2 text-xs animate-in fade-in">
          <div className="flex items-center gap-1.5 font-bold">
            {isCorrect ? (
              <span className="text-[#1b6d24] dark:text-[#7edc83] flex items-center gap-1">
                <CheckCircle2 size={15} /> Đúng tuyệt đối
              </span>
            ) : (
              <span className="text-[#ba1a1a] dark:text-[#ffb4ab] flex items-center gap-1">
                <AlertCircle size={15} /> Đáp án đúng: {readingAnswer(q)}
              </span>
            )}
          </div>
          <p className="text-ink leading-relaxed font-sans">
            {q.explanation || 'Đề này không có lời giải thích.'}
          </p>
          {q.referenceQuote && (
            <div className="text-[11px] text-muted italic border-t border-line/60 pt-1.5 font-serif">
              Trích dẫn văn bản: "{q.referenceQuote}"
            </div>
          )}
        </div>
      )}
      {revealed && children}
    </div>
  )
}
