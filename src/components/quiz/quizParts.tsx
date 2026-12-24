import { useEffect, useState } from 'react'
import type { VocabularyContent } from '../../types'
import type { Answer, Question } from '../../services/quiz/generate'
import { Check, Volume2, X } from 'lucide-react'
import { getCollection } from '../../data'
import { speakEnglish, stopSpeaking } from '../../utils/speech'
import { cx } from '../../utils'
import { isMulti, toggleKey } from '../../utils/answers'
import { playMechSound } from '../../utils/mechSound'
import { haptic } from '../../utils/haptic'

export const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export function correctText(q: Question): string {
  switch (q.kind) {
    case 'mc':
      return `${[...q.answer].join(', ')}. ${q.answerText}`
    case 'tf':
      return q.answer ? 'Đúng' : 'Sai'
    case 'match':
      return q.pairs.map((p) => `${p.left} → ${p.right}`).join('\n')
    default:
      return q.answer
  }
}

export function answerText(q: Question, a: Answer): string {
  if (a === undefined || a === '') return '(chưa trả lời)'
  if (q.kind === 'mc') {
    const picked = [...String(a)].map((k) => q.options.find((x) => x.key === k)).filter(Boolean)
    return picked.length ? `${picked.map((o) => o!.key).join(', ')}. ${picked.map((o) => o!.text).join(' · ')}` : String(a)
  }
  if (q.kind === 'tf') return a ? 'Đúng' : 'Sai'
  if (q.kind === 'match')
    return q.pairs.map((p, i) => `${p.left} → ${(a as Record<number, string>)[i] ?? '—'}`).join('\n')
  return String(a)
}

/** The vocabulary entry a question was made from (a matching question has four, so none). */
export function wordOf(q: Question): VocabularyContent | undefined {
  if (q.kind === 'match') return undefined
  const item = getCollection(q.collectionId)?.items.find((x) => x.id === q.itemId)
  return item?.type === 'vocabulary' ? item.content : undefined
}

/** After answering: how the word sounds, what it means and how it is used. */
export function WordNote({ word }: { word: VocabularyContent }) {
  return (
    <div className="mt-3 text-sm leading-relaxed text-ink">
      <div className="flex flex-wrap items-center gap-x-2">
        <b className="text-base">{word.term}</b>
        {word.pronunciation && <span className="font-mono text-[13px] text-muted">{word.pronunciation}</span>}
        <button
          type="button"
          onClick={() => speakEnglish(word.term)}
          aria-label={`Nghe ${word.term}`}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-primary hover:bg-surface-hover"
        >
          <Volume2 size={18} />
        </button>
      </div>
      <div>{word.meaning}</div>
      {word.example && <p className="mt-2 italic">{word.example}</p>}
      {word.translation && <p className="text-muted">{word.translation}</p>}
    </div>
  )
}

/** The sound of a listening question: read once when the question opens, again on request. */
export function ListenPrompt({ text, locked }: { text: string; locked: boolean }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!locked) speakEnglish(text)
    return stopSpeaking
    // only when the question opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => speakEnglish(text)}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white dark:text-indigo-950"
      >
        <Volume2 size={18} /> Nghe lại
      </button>
      {shown || locked ? (
        <b className="text-lg text-ink">{text}</b>
      ) : (
        <button type="button" onClick={() => setShown(true)} className="min-h-[44px] cursor-pointer px-2 text-sm font-semibold text-muted underline hover:text-ink">
          Hiện chữ
        </button>
      )}
    </div>
  )
}

export function QuizInput({
  q,
  value,
  onChange,
  locked,
  onEnter,
  eliminated,
  onToggleEliminate,
}: {
  q: Question
  value: Answer
  onChange: (a: Answer) => void
  locked: boolean
  onEnter?: () => void
  eliminated?: Set<string>
  onToggleEliminate?: (key: string) => void
}) {
  if (q.kind === 'mc') {
    const multi = isMulti(q.answer)
    const picked = String(value ?? '')
    return (
      <>
        {multi && (
          <p className="mb-2 text-sm font-semibold text-primary">
            Chọn {q.answer.length} đáp án đúng (có thể chọn nhiều)
          </p>
        )}
        <ul className="space-y-2.5">
          {q.options.map((o) => {
            const sel = picked.includes(o.key)
            const showRes = locked
            const isElim = eliminated?.has(o.key) && !locked
            return (
              <li key={o.key}>
                <button
                  disabled={locked}
                  onClick={() => {
                    haptic('select')
                    playMechSound('keydown')
                    onChange(multi ? toggleKey(picked, o.key) : o.key)
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    if (!locked && onToggleEliminate) onToggleEliminate(o.key)
                  }}
                  className={cx(
                    'group flex w-full min-h-[60px] items-center rounded-xl border-2 px-4 py-3 text-left text-base transition-colors duration-[120ms] cursor-pointer relative active:scale-[0.99]',
                    isElim && 'line-through opacity-45 bg-slate-100/50 dark:bg-slate-800/20 border-dashed border-line',
                    !showRes && !isElim && (sel ? 'border-primary bg-primary/5 font-medium' : 'border-line bg-card hover:border-primary/50 hover:bg-surface-low'),
                    showRes && q.answer.includes(o.key) && 'border-emerald-600 bg-emerald-100/60 dark:bg-emerald-900/30 text-ink font-semibold',
                    showRes && sel && !q.answer.includes(o.key) && 'border-red-600 bg-red-100/60 dark:bg-red-900/30 text-ink',
                    showRes && !sel && !q.answer.includes(o.key) && 'border-line bg-card/60 opacity-60 text-muted',
                  )}
                >
                  <span
                    className={cx(
                      'mr-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-medium transition-colors',
                      showRes && q.answer.includes(o.key)
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : showRes && sel
                          ? 'border-red-600 bg-red-600 text-white'
                          : sel
                            ? 'border-primary bg-primary text-white dark:text-indigo-950'
                            : 'border-line bg-surface-low text-ink group-hover:border-primary/50',
                      isElim && 'line-through opacity-50'
                    )}
                  >
                    {o.key}
                  </span>
                  <span className="flex-1 leading-relaxed">{o.text}</span>
                  <kbd className="ml-2 hidden sm:inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-md border border-line bg-surface-hover text-[10px] font-mono font-medium text-muted group-hover:text-ink">
                    {o.key}
                  </kbd>
                  {showRes && q.answer.includes(o.key) && <Check size={22} className="ml-2 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />}
                  {showRes && sel && !q.answer.includes(o.key) && <X size={22} className="ml-2 shrink-0 text-red-600 dark:text-red-400" aria-hidden />}
                  {!locked && onToggleEliminate && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleEliminate(o.key)
                      }}
                      title={isElim ? 'Bỏ gạch đáp án' : 'Gạch bỏ đáp án loại trừ (hoặc chuột phải)'}
                      className={cx(
                        'opacity-0 group-hover:opacity-100 transition-opacity ml-2 px-2 py-0.5 rounded-lg text-xs font-bold text-muted hover:text-ink hover:bg-surface-hover',
                        isElim && 'opacity-100 text-rose-500 font-normal line-through'
                      )}
                    >
                      {isElim ? 'Bỏ gạch' : 'Loại trừ'}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </>
    )
  }
  if (q.kind === 'tf')
    return (
      <div className="flex gap-3">
        {[true, false].map((v, idx) => (
          <button
            key={String(v)}
            disabled={locked}
            onClick={() => {
              haptic('select')
              playMechSound('keydown')
              onChange(v)
            }}
            className={cx(
              'group flex flex-1 items-center justify-center gap-2.5 rounded-xl border-2 px-4 py-4 text-base font-semibold transition-all cursor-pointer active:scale-[0.98]',
              !locked && (value === v ? 'border-primary bg-primary/5 text-primary' : 'border-line bg-card hover:border-primary/50 hover:bg-surface-low'),
              locked && v === q.answer && 'border-emerald-600 bg-emerald-100/60 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300',
              locked && value === v && v !== q.answer && 'border-red-600 bg-red-100/60 dark:bg-red-900/30 text-red-800 dark:text-red-300',
              locked && value !== v && v !== q.answer && 'border-line text-muted opacity-50',
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-line text-xs font-mono text-muted">
              {idx + 1}
            </span>
            <span>{v ? 'Đúng' : 'Sai'}</span>
          </button>
        ))}
      </div>
    )
  if (q.kind === 'match') {
    const m = (value ?? {}) as Record<number, string>
    return (
      <div className="space-y-3">
        {q.pairs.map((p, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] items-center gap-2 sm:gap-3">
            <div className="text-[15px] font-medium text-ink">{p.left}</div>
            <select
              disabled={locked}
              value={m[i] ?? ''}
              onChange={(e) => onChange({ ...m, [i]: e.target.value })}
              className={cx(
                'rounded-xl border bg-card px-3 py-2 text-sm outline-none transition-colors cursor-pointer',
                locked ? (m[i] === p.right ? 'border-emerald-500 text-emerald-700' : 'border-rose-500 text-rose-700') : 'border-line focus:border-primary',
              )}
            >
              <option value="">— chọn đáp án ghép đôi —</option>
              {q.rights.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    )
  }
  return (
    <input
      autoFocus
      disabled={locked}
      value={(value as string) ?? ''}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onEnter?.()
        }
      }}
      placeholder="Nhập câu trả lời (nhấn Enter để xác nhận)…"
      className="w-full rounded-xl border border-line bg-card px-4 py-3.5 text-base outline-none transition-colors focus:border-primary"
    />
  )
}

export function promptTitle(q: Question) {
  if (q.kind === 'fill') return 'Điền từ còn thiếu'
  if (q.kind === 'short') return 'Khái niệm ứng với mô tả sau'
  return null
}

