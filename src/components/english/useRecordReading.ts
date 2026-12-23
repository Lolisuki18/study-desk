import { useProgress } from '../../features/learning/ProgressContext'
import { trackReading } from '../../services/english/readingReview'
import type { ReadingDrillPassage, ReadingQuestion } from '../../services/english/readingLab'
import { reportStorageError } from '../../services/storage/errors'

/** Logs answered reading questions (goal, streak) and schedules the wrong ones for review. */
export function useRecordReading() {
  const { record } = useProgress()
  return (passage: ReadingDrillPassage, results: { question: ReadingQuestion; correct: boolean }[]) => {
    if (!results.length) return
    record(results.map((r) => ({ collectionId: `doc:${passage.title}`, itemId: r.question.statement, correct: r.correct })), 'reading')
    if (!trackReading(passage.id, results)) reportStorageError(new Error('Không lưu được kết quả bài đọc'))
  }
}
