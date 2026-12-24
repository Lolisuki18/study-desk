import type { ActivityRecord, ExamRecord, ProgressRecord } from '../types'
import { dailyActivity, streaks } from './stats'
import { localStore } from './storage/localStore'

export const TIERS = ['', 'Đồng', 'Bạc', 'Vàng'] as const

export interface Badge {
  id: string
  title: string
  /** what the next tier asks for (the last one, when all are reached) */
  desc: string
  icon: string
  /** 0 = none yet, 1-3 = bronze, silver, gold */
  tier: number
  value: number
  target: number
  unit: string
}

/** An exam shorter than this earns no badge: 10/10 on three questions says little. */
const MIN_EXAM_QUESTIONS = 10

/** The tier each badge had reached. Kept, so a badge stays when a card is forgotten or a deck deleted. null = not looked at yet. */
export const badgeStore = localStore<Record<string, number> | null>('psh.badges', (raw) =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'number')) : null,
)

export function computeBadges(
  s: {
    progress: Map<string, ProgressRecord>
    activity: ActivityRecord[]
    exams: ExamRecord[]
    studiedCount: number
    masteredCount: number
    starredCount: number
    dailyGoal: number
  },
  reached: Record<string, number> | null = null,
): Badge[] {
  const days = dailyActivity(s.activity)
  const exams = s.exams.filter((e) => e.total >= MIN_EXAM_QUESTIONS)
  let fixed = 0
  for (const p of s.progress.values()) if (p.incorrect > 0 && p.lastResult === 'correct') fixed++

  const make = (id: string, title: string, icon: string, value: number, tiers: [number, number, number], unit: string, desc: (n: number) => string): Badge => {
    const tier = Math.max(tiers.filter((t) => value >= t).length, Math.min(3, reached?.[id] ?? 0))
    const target = tiers[Math.min(tier, 2)]
    return { id, title, icon, tier, value, target, unit, desc: desc(target) }
  }
  // the bundled decks hold about 220 words: every tier can be reached without uploading anything
  return [
    make('streak', 'Chiến binh bền bỉ', 'shield', streaks(days.keys()).longest, [7, 30, 100], 'ngày', (n) => `Giữ chuỗi ${n} ngày học`),
    make('goal_days', 'Học đều mỗi ngày', 'calendar', [...days.values()].filter((d) => d.items.size >= s.dailyGoal).length, [7, 30, 100], 'ngày', (n) => `Đạt mục tiêu ngày ${n} lần`),
    make('scholar', 'Học giả uyên thâm', 'library', s.studiedCount, [50, 100, 200], 'câu', (n) => `Học qua ${n} câu khác nhau`),
    make('master', 'Bậc thầy kiến thức', 'sparkles', s.masteredCount, [50, 100, 200], 'câu', (n) => `Đưa ${n} câu vào mức thành thạo`),
    make('fix_mistakes', 'Chiến thần diệt lỗi', 'eraser', fixed, [15, 50, 150], 'câu', (n) => `Trả lời đúng lại ${n} câu từng sai`),
    make('high_score', 'Phong độ đỉnh cao', 'zap', exams.filter((e) => e.score10 >= 8).length, [1, 5, 20], 'bài', (n) => `Đạt từ 8 điểm ở ${n} bài thi (từ ${MIN_EXAM_QUESTIONS} câu)`),
    make('perfect', 'Bách phát bách trúng', 'target', exams.filter((e) => e.score10 >= 10).length, [1, 3, 10], 'bài', (n) => `Đạt 10/10 ở ${n} bài thi (từ ${MIN_EXAM_QUESTIONS} câu)`),
    make('star', 'Kho tàng ôn tủ', 'star', s.starredCount, [10, 30, 60], 'câu', (n) => `Gắn sao ${n} câu trọng tâm`),
  ]
}

/** Badges that went up a tier compared with `before`. */
export const newlyReached = (badges: Badge[], before: Record<string, number> | null) => (before ? badges.filter((b) => b.tier > (before[b.id] ?? 0)) : [])
