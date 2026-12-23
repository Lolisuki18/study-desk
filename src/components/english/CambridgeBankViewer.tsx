import { useState } from 'react'
import {
  Languages,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { cx } from '../../utils'
import { speakEnglish } from '../../utils/speech'
import { BILINGUAL_PASSAGES, CAMBRIDGE_READING_TESTS } from '../../services/english/cambridgeBank'
import { isReadingCorrect } from '../../services/english/readingLab'
import { ReadingQuestionCard } from './ReadingQuestionCard'
import { useRecordReading } from './useRecordReading'

export function CambridgeBankViewer() {
  const [selectedTestId, setSelectedTestId] = useState<string>(
    CAMBRIDGE_READING_TESTS[0]?.id || ''
  )
  const recordReading = useRecordReading()
  /** a question opens its answer and explanation once it was tried */
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [showAllTranslations, setShowAllTranslations] = useState(false)
  const [revealedParagraphs, setRevealedParagraphs] = useState<Record<string, boolean>>({})

  const activeTest =
    CAMBRIDGE_READING_TESTS.find((t) => t.id === selectedTestId) || CAMBRIDGE_READING_TESTS[0]

  const passage = BILINGUAL_PASSAGES.find((p) => p.id === activeTest.id)!

  const toggleParagraphTranslation = (label: string) => {
    setRevealedParagraphs((prev) => ({
      ...prev,
      [label]: !prev[label],
    }))
  }

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Bài đọc song ngữ</h2>
        <p className="text-sm text-muted">{CAMBRIDGE_READING_TESTS.length} bài đọc học thuật kèm bản dịch, từ vựng và giải thích</p>
      </header>
      {/* Test Selector Top Bar */}
      <div className="rounded-2xl border border-line bg-card p-5 space-y-4 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary">
              Bài đọc học thuật và giải thích chi tiết
            </div>
            <h3 className="text-base sm:text-lg font-bold text-ink">
              {activeTest.title}
            </h3>
          </div>

          {/* Translation Toggle */}
          <button
            type="button"
            onClick={() => setShowAllTranslations((t) => !t)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/80 px-4 py-2 text-xs font-bold text-primary transition-colors cursor-pointer"
          >
            <Languages size={15} />
            <span>{showAllTranslations ? 'Ẩn bản dịch toàn bài' : 'Hiện dịch nghĩa song ngữ'}</span>
          </button>
        </div>

        {/* Test Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line/60">
          {CAMBRIDGE_READING_TESTS.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setSelectedTestId(t.id)
                setRevealedParagraphs({})
              }}
              className={cx(
                'rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer',
                selectedTestId === t.id
                  ? 'bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                  : 'border border-line bg-card text-muted hover:border-indigo-400'
              )}
            >
              {t.domain.split('&')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Paragraph-by-Paragraph Reader */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-line bg-card p-6 sm:p-8 space-y-5 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
            <div className="border-b border-line pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Bài luyện theo dạng IELTS
              </span>
              <h2 className="text-xl font-bold text-ink mt-1 leading-snug">
                {activeTest.title}
              </h2>
              <p className="mt-1 text-xs text-muted italic">{activeTest.summary}</p>
            </div>

            {/* Paragraphs */}
            <div className="space-y-5 font-serif text-sm leading-relaxed text-ink">
              {activeTest.paragraphs.map((p) => {
                const isTranslated = showAllTranslations || revealedParagraphs[p.label]

                return (
                  <div key={p.label} className="space-y-2 border-b border-line/50 pb-4 last:border-b-0">
                    <div className="flex items-center justify-between">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        {p.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleParagraphTranslation(p.label)}
                        className="text-[11px] font-sans font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {isTranslated ? 'Ẩn dịch đoạn' : 'Dịch đoạn này'}
                      </button>
                    </div>

                    <p className="text-justify leading-relaxed indent-4">{p.textEn}</p>

                    {isTranslated && (
                      <div className="rounded-2xl border border-line bg-surface-low p-3.5 text-xs text-muted font-sans italic leading-relaxed animate-in fade-in">
                        <b>Dịch nghĩa:</b> {p.textVi}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right: Detailed Question Breakdown & Vocabulary */}
        <div className="lg:col-span-5 space-y-5">
          {/* Questions Analysis */}
          <div className="rounded-2xl border border-line bg-card p-6 space-y-4 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Chọn đáp án để xem giải thích
              </span>
              <span className="text-xs font-mono font-bold text-primary">
                {activeTest.questions.length} câu hỏi
              </span>
            </div>

            <div className="space-y-4">
              {activeTest.questions.map((q, idx) => {
                const question = passage.questions[idx]
                return (
                  <ReadingQuestionCard
                    key={q.id}
                    q={question}
                    idx={idx}
                    value={answers[q.id]}
                    revealed={q.id in answers}
                    onChange={(v) => {
                      setAnswers((prev) => ({ ...prev, [q.id]: v }))
                      recordReading(passage, [{ question, correct: isReadingCorrect(question, v) }])
                    }}
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {q.keyVocabulary.map((v) => (
                        <span key={v.word} className="rounded-md bg-surface-low px-2 py-1 text-xs text-ink">
                          <b>{v.word}</b>: {v.meaningVi}
                        </span>
                      ))}
                    </div>
                  </ReadingQuestionCard>
                )
              })}
            </div>
          </div>

          {/* Topic Vocabulary Table */}
          <div className="rounded-2xl border border-line bg-card p-6 space-y-3.5 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#8a6100] dark:text-[#ffdea5]" />
                <span>Từ vựng trong bài đọc:</span>
              </span>
            </div>

            <div className="space-y-2">
              {activeTest.vocabularyTable.map((vocab, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-low p-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">
                        {vocab.word}
                      </span>
                      <span className="font-mono text-[11px] text-muted">{vocab.ipa}</span>
                    </div>
                    <div className="text-[11px] text-ink">
                      {vocab.meaningVi}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakEnglish(vocab.word, { accent: 'UK' })}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="Nghe phát âm"
                  >
                    <Volume2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
