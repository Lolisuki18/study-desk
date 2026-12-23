import { Link } from 'react-router-dom'
import { BookOpen, Headphones } from 'lucide-react'
import { useListeningReview } from '../../services/english/listeningReview'
import { useWrongReading } from '../../services/english/readingReview'
import { readingAnswer } from '../../services/english/readingLab'
import { isDue } from '../../services/review/srs'
import type { ProgressRecord } from '../../types'
import { Card } from '../ui'

interface Row {
  key: string
  from: string
  text: string
  answer: string
  progress: ProgressRecord
}

/** Listening and reading questions still being reviewed. They are not cards, so they have their own lists. */
export function useSkillMistakes() {
  const listening = Object.entries(useListeningReview()).map(([key, r]): Row => ({
    key,
    from: r.form ? 'Nghe rồi điền' : 'Chép chính tả',
    // the sentence itself is what has to be heard: it is only shown with the answer
    text: r.form ? (r.form.question ? `${r.form.label}: ${r.form.question}` : r.form.label) : (r.dictation?.title ?? 'Câu chép chính tả'),
    answer: r.form ? `${r.form.answer} ("${r.form.spokenText}")` : (r.dictation?.text ?? ''),
    progress: r.progress,
  }))
  const reading = useWrongReading().map(({ key, passage, question, progress }): Row => ({ key, from: passage.title, text: question.statement, answer: readingAnswer(question), progress }))
  return [
    { tab: 'listening', title: 'Câu nghe', icon: Headphones, rows: listening },
    { tab: 'reading', title: 'Câu đọc hiểu', icon: BookOpen, rows: reading },
  ].filter((g) => g.rows.length > 0)
}

export function SkillMistakes({ groups }: { groups: ReturnType<typeof useSkillMistakes> }) {
  const now = new Date()
  return groups.map(({ tab, title, icon: Icon, rows }) => {
    const due = rows.filter((r) => isDue(r.progress, now)).length
    return (
      <section key={tab} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
            <Icon size={18} className="text-primary" /> {title} làm sai ({rows.length})
          </h2>
          {due > 0 && (
            <Link to={`/english?tab=${tab}`} state={{ review: true }} className="inline-flex min-h-[40px] items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white dark:text-indigo-950">
              Ôn {due} câu đến hạn
            </Link>
          )}
        </div>
        <Card className="divide-y divide-line">
          {[...rows].sort((a, b) => b.progress.incorrect - a.progress.incorrect).map((r) => (
            <details key={r.key} className="px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-ink">
                {r.text}
                <span className="mt-0.5 block text-xs font-normal text-muted">
                  {r.from} · sai {r.progress.incorrect} lần · {isDue(r.progress, now) ? 'đến hạn ôn' : `ôn lại ${new Date(r.progress.nextReview!).toLocaleDateString('vi-VN')}`}
                </span>
              </summary>
              <p className="mt-2 text-sm text-ink">
                <b>Đáp án:</b> {r.answer}
              </p>
            </details>
          ))}
        </Card>
      </section>
    )
  })
}
