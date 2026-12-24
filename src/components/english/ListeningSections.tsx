import { useState } from 'react'
import { useProgress } from '../../features/learning/ProgressContext'
import { trackListening } from '../../services/english/listeningReview'
import type { ListeningSection } from '../../services/english/listeningSections'
import { getReadingDraft, saveReadingDraft } from '../../services/english/readingDrafts'
import { isReadingCorrect, type ReadingQuestion } from '../../services/english/readingLab'
import { reportStorageError } from '../../services/storage/errors'
import { cx } from '../../utils'
import { Button, Card } from '../ui'
import { SpokenButton, SpokenSpeed, SpokenText, useSpokenText } from '../ui/SpokenText'
import { ReadingQuestionCard } from './ReadingQuestionCard'

/** A question goes into the review list as something to hear again: a gap to fill, or the sentence with the answer to write down. */
const toReview = (q: ReadingQuestion): Parameters<typeof trackListening>[0] =>
  q.answers
    ? { form: { label: q.statement, spokenText: q.referenceQuote, answer: q.correct } }
    : { dictation: { text: q.referenceQuote, title: `Câu chứa đáp án: ${q.statement}` } }

export function ListeningSections({ sections }: { sections: ListeningSection[] }) {
  const [open, setOpen] = useState(sections[0])
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        {sections.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={open.id === s.id}
            onClick={() => setOpen(s)}
            className={cx(
              'min-h-[44px] cursor-pointer rounded-lg px-3 text-sm font-semibold transition-all sm:px-4',
              open.id === s.id ? 'bg-primary text-white dark:text-indigo-950' : 'border border-line bg-card text-muted hover:border-primary/60',
            )}
          >
            {i + 1}. {s.title}
          </button>
        ))}
      </div>
      <Section key={open.id} section={open} />
    </div>
  )
}

function Section({ section }: { section: ListeningSection }) {
  const { record } = useProgress()
  const [answers, setAnswers] = useState(() => getReadingDraft(section.id))
  const [done, setDone] = useState(false)
  const [heard, setHeard] = useState(0)
  const spoken = useSpokenText(section.lines, { accent: section.accent, rate: 0.95 })
  const play = {
    ...spoken,
    toggle: () => {
      if (spoken.active === null) setHeard((n) => n + 1)
      spoken.toggle()
    },
  }
  const score = section.questions.filter((q) => isReadingCorrect(q, answers[q.id])).length
  const tried = section.questions.filter((q) => answers[q.id]?.trim())

  const answer = (id: string, value: string) => {
    const next = { ...answers, [id]: value }
    setAnswers(next)
    if (!saveReadingDraft(section.id, next)) reportStorageError(new Error('Không lưu được câu trả lời đang làm dở'))
  }
  const finish = () => {
    setDone(true)
    saveReadingDraft(section.id, {})
    const results = tried.map((q) => ({ q, correct: isReadingCorrect(q, answers[q.id]) }))
    record(results.map(({ q, correct }) => ({ collectionId: `nghe:${section.title}`, itemId: q.statement, correct })), 'listening')
    if (!results.map(({ q, correct }) => trackListening(toReview(q), section.accent, correct)).every(Boolean)) reportStorageError(new Error('Không lưu được lịch ôn câu nghe'))
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <Card className="space-y-4 p-5 sm:p-7">
        <div>
          <h3 className="text-lg font-semibold text-ink">{section.title}</h3>
          <p className="text-sm text-muted">
            {section.kind} · Giọng {section.accent} · {section.questions.length} câu hỏi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SpokenButton
            spoken={play}
            label={heard ? 'Nghe lại từ đầu' : 'Nghe bài'}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:opacity-90 dark:text-indigo-950"
          />
          <SpokenSpeed spoken={spoken} />
          <span className="text-sm text-muted">Đã nghe: {heard} lần</span>
        </div>
        {done ? (
          <div className="space-y-2 border-t border-line pt-4">
            <h4 className="text-sm font-semibold text-ink">Lời thoại (bấm vào một câu để nghe từ đó)</h4>
            <div className="font-serif text-sm leading-relaxed text-ink">
              <SpokenText spoken={spoken} />
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Đọc trước các câu hỏi rồi mới nghe. Đi thi chỉ được nghe một lần. Lời thoại hiện ra sau khi nộp bài.</p>
        )}
      </Card>

      <div className="space-y-4">
        {section.questions.map((q, i) => (
          <ReadingQuestionCard key={q.id} q={q} idx={i} value={answers[q.id]} revealed={done} onChange={(v) => answer(q.id, v)} />
        ))}
        {done ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-sm text-muted">
              Đúng <b className="text-lg text-ink">{score}/{section.questions.length}</b>. Câu trả lời sai đã vào lịch ôn nghe.
            </p>
            <Button
              onClick={() => {
                setAnswers({})
                setDone(false)
              }}
            >
              Làm lại
            </Button>
          </Card>
        ) : (
          <Button variant="primary" disabled={!tried.length} onClick={finish}>
            Nộp bài
          </Button>
        )}
      </div>
    </div>
  )
}
