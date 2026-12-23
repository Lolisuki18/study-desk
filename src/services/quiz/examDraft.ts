import type { Answer, Question } from './generate'

/** The exam being taken, saved as it goes so that leaving, reloading or a crash does not lose it. One at a time. */
export interface ExamDraft {
  questions: Question[]
  /** absent for a retry of the wrong questions, which is not saved in the exam history */
  exam?: { limitSec?: number; title: string; collectionId: string }
  answers: Record<string, Answer>
  flagged: Record<string, boolean>
  /** current question */
  i: number
  /** time already used; the clock does not run while the exam is closed */
  usedMs: number
}

const KEY = 'psh.exam.draft'

export function loadExamDraft(): ExamDraft | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as ExamDraft | null
    if (!d || !Array.isArray(d.questions) || !d.questions.length || !d.questions.every((q) => q?.id && q.kind) || !d.answers) return null
    return { ...d, flagged: d.flagged ?? {}, i: Math.min(Math.max(0, d.i || 0), d.questions.length - 1), usedMs: d.usedMs || 0 }
  } catch {
    return null
  }
}

/** Returns false when the browser refuses to store it. */
export function saveExamDraft(d: ExamDraft): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(d))
    return true
  } catch {
    return false
  }
}

export function clearExamDraft() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing stored */
  }
}
