import { BookOpen, Check, CheckCircle2, HelpCircle, X } from 'lucide-react'
import type { Item } from '../../types'
import { cx } from '../../utils'
import { isMulti, sameKeys } from '../../utils/answers'
import HighlightableText from '../ui/HighlightableText'
import AnswerNote from '../ui/AnswerNote'
import { Enrichment, KEY_TONE, Label } from './cardShared'

export { Enrichment }
import { VocabCardBack, VocabCardFront } from './VocabCard'

export function CardFront({
  item,
  itemKey,
  picked,
  onPick,
  draft,
  onConfirm,
}: {
  item: Item
  itemKey?: string
  picked?: string
  onPick?: (key: string) => void
  /** multi-answer questions: keys selected but not confirmed yet */
  draft?: string
  onConfirm?: () => void
}) {
  switch (item.type) {
    case 'vocabulary':
      return <VocabCardFront content={item.content} />

    case 'multiple-choice': {
      const multi = isMulti(item.content.answer)
      const done = picked !== undefined
      const allRight = done && sameKeys(picked!, item.content.answer)
      return (
        <div className="mx-auto w-full max-w-2xl">
          {/* Huy hiệu + câu hỏi, căn giữa */}
          <div className="mb-3 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              <HelpCircle size={13} />
              {multi ? `Chọn ${item.content.answer.length} đáp án` : 'Trắc nghiệm'}
            </span>
          </div>
          {itemKey ? (
            <HighlightableText
              text={item.content.question}
              itemKey={itemKey}
              field="q"
              className={`${item.content.question.length > 90 ? 'text-left sm:text-center' : 'text-center'} text-[17px] font-bold leading-relaxed tracking-tight text-ink sm:text-lg md:text-xl`}
              as="h2"
            />
          ) : (
            <h2 className={`${item.content.question.length > 90 ? 'text-left sm:text-center' : 'text-center'} text-[17px] font-bold leading-relaxed tracking-tight text-ink sm:text-lg md:text-xl`}>{item.content.question}</h2>
          )}

          {/* Phương án dạng thẻ lựa chọn: huy hiệu chữ cái màu, hover nhấc nhẹ */}
          <div className="mt-5 space-y-2.5" onClick={(e) => done && e.stopPropagation()}>
            {item.content.options.map((o) => {
              const right = item.content.answer.includes(o.key)
              const chosenKeys = done ? picked! : draft ?? ''
              const isChosen = chosenKeys.includes(o.key)
              const wrongPick = done && isChosen && !right
              const tone = KEY_TONE[o.key] ?? KEY_TONE.A
              return (
                <button
                  key={o.key}
                  type="button"
                  disabled={done || !onPick}
                  onClick={(e) => {
                    e.stopPropagation()
                    onPick?.(o.key)
                  }}
                  className={cx(
                    'group flex w-full items-center gap-3.5 rounded-2xl border-2 px-3.5 py-3 text-left transition-all duration-200',
                    !done && !isChosen && 'border-slate-200 dark:border-line bg-white dark:bg-card shadow-xs hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md active:translate-y-0',
                    !done && isChosen && 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 shadow-md',
                    done && right && 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
                    wrongPick && 'border-rose-400 bg-rose-50 dark:bg-rose-950/60',
                    done && !right && !wrongPick && 'border-slate-100 dark:border-line bg-slate-50/60 dark:bg-slate-800/40 opacity-60',
                  )}
                >
                  <span
                    className={cx(
                      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold transition-colors',
                      !done && !isChosen && tone,
                      !done && isChosen && 'bg-indigo-600 text-white',
                      done && right && 'bg-emerald-500 text-white',
                      wrongPick && 'bg-rose-500 text-white',
                      done && !right && !wrongPick && 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300',
                    )}
                  >
                    {done && right ? <Check size={16} strokeWidth={3} /> : wrongPick ? <X size={16} strokeWidth={3} /> : o.key}
                  </span>
                  <span className="flex-1 text-[15px] font-medium leading-relaxed text-ink">{o.text}</span>
                </button>
              )
            })}
          </div>

          {!done && multi && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                disabled={!draft}
                onClick={(e) => {
                  e.stopPropagation()
                  onConfirm?.()
                }}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              >
                Xác nhận đáp án
              </button>
            </div>
          )}

          {done && (
            <div
              className={cx('mt-4 rounded-2xl p-4 text-sm', allRight ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-rose-50 dark:bg-rose-950/40')}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={cx('text-base font-extrabold', allRight ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>
                {allRight ? 'Chính xác!' : `Chưa đúng — đáp án đúng là ${[...item.content.answer].join(', ')}`}
              </div>
              {item.content.explanation ? (
                <p className="mt-1.5 leading-relaxed text-ink">{item.content.explanation}</p>
              ) : (
                !item.enrichment && <p className="mt-1.5 text-muted">Tài liệu gốc chưa có giải thích.</p>
              )}
              <Enrichment item={item} />
              {itemKey && <AnswerNote itemKey={itemKey} className="mt-3" />}
            </div>
          )}
        </div>
      )
    }

    case 'true-false':
      return (
        <div className="py-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-700">
            Đúng hay Sai?
          </span>
          <p className="mt-5 text-xl md:text-2xl font-bold leading-relaxed text-ink">{item.content.statement}</p>
        </div>
      )

    case 'theory':
      return (
        <div className="py-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
            Khái niệm lý thuyết
          </span>
          <div className="mt-5 text-2xl md:text-3xl font-extrabold leading-snug text-ink">{item.content.concept}</div>
        </div>
      )

    case 'programming':
      return (
        <div className="py-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
            Khái niệm lập trình
          </span>
          <div className="mt-5 text-2xl md:text-3xl font-extrabold leading-snug text-ink">{item.content.concept}</div>
        </div>
      )

    default:
      return null
  }
}

export function CardBack({ item, itemKey }: { item: Item; itemKey?: string }) {
  switch (item.type) {
    case 'vocabulary':
      return <VocabCardBack item={item} itemKey={itemKey} />

    case 'multiple-choice': {
      const c = item.content
      const correctKeys = [...c.answer]
      const correctOptions = correctKeys.map((k) => c.options.find((o) => o.key === k)).filter(Boolean)

      return (
        <div className="mx-auto w-full max-w-2xl space-y-3">
          {/* 1 giây: đáp án đúng, chữ to, nền xanh dịu */}
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 p-4 md:p-5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={14} /> Đáp án đúng
            </div>
            <div className="mt-2.5 space-y-2">
              {correctOptions.map((o) => (
                <div key={o!.key} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-extrabold text-white shadow-sm">
                    {o!.key}
                  </span>
                  <span className="text-lg font-bold leading-snug text-emerald-950 dark:text-emerald-200 md:text-xl">{o!.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Giải thích: nhỏ hơn, nền trắng, có vạch nhấn */}
          {(c.explanation || !item.enrichment) && (
            <div className="rounded-2xl border border-slate-200 dark:border-line border-l-4 border-l-indigo-400 bg-white dark:bg-card p-4">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-muted">
                <BookOpen size={13} className="text-indigo-500" /> Giải thích
              </div>
              {itemKey && c.explanation ? (
                <HighlightableText
                  text={c.explanation}
                  itemKey={itemKey}
                  field="e"
                  className="text-[14.5px] leading-relaxed text-ink"
                  as="p"
                />
              ) : (
                <p className={cx('text-[14.5px] leading-relaxed', c.explanation ? 'text-ink' : 'italic text-muted')}>
                  {c.explanation ?? 'Tài liệu gốc chưa có giải thích cho câu này.'}
                </p>
              )}
            </div>
          )}

          <Enrichment item={item} />
          {itemKey && <AnswerNote itemKey={itemKey} />}
        </div>
      )
    }

    case 'true-false':
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-6 text-center shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Kết luận chính xác</div>
            <div className={cx('mt-2 text-4xl font-black', item.content.answer ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
              {item.content.answer ? 'ĐÚNG' : 'SAI'}
            </div>
          </div>
          {item.content.explanation && (
            <div className="rounded-2xl border border-slate-200 dark:border-line bg-white dark:bg-card p-4">
              <Label>Giải thích</Label>
              <p className="text-[15px] leading-relaxed text-ink">{item.content.explanation}</p>
            </div>
          )}
          <Enrichment item={item} />
          {itemKey && <AnswerNote itemKey={itemKey} />}
        </div>
      )

    case 'theory':
      return (
        <div className="space-y-4 text-[15px]">
          <div>
            <Label>Định nghĩa chuẩn</Label>
            <p className="text-xl font-bold leading-relaxed text-ink">{item.content.definition}</p>
          </div>
          {!!item.content.points?.length && (
            <div className="rounded-2xl border border-slate-200 dark:border-line bg-slate-50/70 dark:bg-slate-800/40 p-4">
              <Label>Ý chính cần nhớ</Label>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ink">
                {item.content.points.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          {item.content.explanation && (
            <div>
              <Label>Giải thích</Label>
              <p className="leading-relaxed text-ink">{item.content.explanation}</p>
            </div>
          )}
          <Enrichment item={item} />
          {itemKey && <AnswerNote itemKey={itemKey} />}
        </div>
      )

    case 'programming':
      return (
        <div className="space-y-4 text-[15px]">
          <div>
            <Label>Định nghĩa</Label>
            <p className="text-xl font-bold leading-relaxed text-ink">{item.content.definition}</p>
          </div>
          {item.content.code && (
            <div>
              <Label>Code minh hoạ {item.content.language ? `(${item.content.language})` : ''}</Label>
              <pre className="mt-1 overflow-x-auto rounded-2xl bg-slate-900 dark:bg-slate-950 p-4 text-[13px] leading-relaxed text-slate-100 shadow-md border border-transparent dark:border-line">
                <code>{item.content.code}</code>
              </pre>
            </div>
          )}
          {item.content.explanation && (
            <div>
              <Label>Giải thích</Label>
              <p className="leading-relaxed text-ink">{item.content.explanation}</p>
            </div>
          )}
          {item.content.application && (
            <div>
              <Label>Ứng dụng thực tế</Label>
              <p className="leading-relaxed text-ink">{item.content.application}</p>
            </div>
          )}
          <Enrichment item={item} />
          {itemKey && <AnswerNote itemKey={itemKey} />}
        </div>
      )

    default:
      return null
  }
}
