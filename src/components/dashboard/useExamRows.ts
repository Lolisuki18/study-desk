import { useMemo } from 'react'
import { collections, progressKey } from '../../data'
import { useProgress } from '../../features/learning/ProgressContext'
import { buildExamPlan, type ExamPlanRow } from '../../services/examPlan'
import { loadSettings } from '../../services/storage/settings'
import { dayKey } from '../../utils'

/** Exam-date quotas for the subjects that have a date (today's answers already counted). */
export function useExamRows(dates: Record<string, string> = loadSettings().examDates): ExamPlanRow[] {
  const { progress, activity } = useProgress()
  const todayKey = dayKey(new Date())
  // the default is a fresh object on every render, so key the memo on its content
  const datesKey = JSON.stringify(dates)
  return useMemo(() => {
    const doneToday = new Set(activity.filter((a) => dayKey(a.ts) === todayKey).map((a) => `${a.collectionId}::${a.itemId}`))
    return buildExamPlan({ collections, examDates: dates, progress: (c, i) => progress.get(progressKey(c, i)), doneToday })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datesKey, progress, activity, todayKey])
}
