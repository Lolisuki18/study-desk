import { useEffect, useMemo, useState } from 'react'
import { Check, Clock, FileCheck2, Printer, Settings2, Sparkles, Zap } from 'lucide-react'
import { allEntries, collections, examCollections, standaloneCollections } from '../data'
import { useProgress } from '../features/learning/ProgressContext'
import { availableKinds, buildQuiz, type Question } from '../services/quiz/generate'
import { allocate, chapterGroups, chapterLabel, fitExam, sampleExam, subjectExamId } from '../services/quiz/exam'
import { clearExamDraft, loadExamDraft, type ExamDraft } from '../services/quiz/examDraft'
import { loadSettings, saveSettings } from '../services/storage/settings'
import { DEFAULT_CUSTOM, loadCustom, saveCustom, type PoolType } from '../services/quiz/examCustom'
import type { Entry } from '../types'
import { useStarred } from '../services/storage/starred'
import QuizRunner from '../components/quiz/QuizRunner'
import { IeltsSpeakingTest } from '../components/english/IeltsSpeakingTest'
import { IeltsMiniTest } from '../components/english/IeltsMiniTest'
import { clearMiniDraft, loadMiniDraft, MINI_TEST_ID } from '../services/english/miniTest'
import ExamHistory from '../components/quiz/ExamHistory'
import { Button, Card, Empty, PageHeader } from '../components/ui'
import { usePrintSheet } from '../components/ui/DeckPrint'
import { ExercisePicker } from '../components/english/ExercisePicker'
import { cx, shuffle, subjectsOf } from '../utils'

const DEFAULT = { count: 40, minutes: 50 }

const PRESETS_LIST = [
  { label: 'Đề thường', sub: '40 câu · 50 phút', count: 40, minutes: 50, icon: FileCheck2 },
  { label: 'Luyện tốc độ', sub: '20 câu · 20 phút', count: 20, minutes: 20, icon: Zap },
  { label: 'Tổng ôn Marathon', sub: '60 câu · 75 phút', count: 60, minutes: 75, icon: Sparkles },
]

/** Mock exam with standard whole-subject mode and custom midterm/chapter builder mode. */
export default function ExamPage() {
  const { exams, get } = useProgress()
  const { isStarred } = useStarred()
  const subjects = useMemo(() => subjectsOf(collections.filter((c) => !c.standalone)), [])
  const [subject, setSubject] = useState(subjects[0] ?? '')
  const [examMode, setExamMode] = useState<'standard' | 'custom'>('standard')
  const [presets, setPresets] = useState(() => loadSettings().examPresets)
  const [run, setRun] = useState<{ qs: Question[]; n: number; exam?: ExamDraft['exam']; draft?: ExamDraft } | null>(null)
  // read again each time the setup screen comes back (`run` becomes null)
  const [draft, setDraft] = useState(loadExamDraft)
  const [miniTest, setMiniTest] = useState(false)
  const [speakingTest, setSpeakingTest] = useState(false)
  const [miniDraft, setMiniDraft] = useState(loadMiniDraft)
  const { print, sheet } = usePrintSheet()
  const isEnglish = /tiếng anh|english|ielts/i.test(subject)

  // Custom mode states
  // remembered per subject, so the exam you built for a midterm is still there next time
  const [saved0] = useState(() => loadCustom(subject))
  const [selectedChapters, setSelectedChapters] = useState<string[]>(saved0.chapters)
  const [poolType, setPoolType] = useState<PoolType>(saved0.pool)
  const [customCount, setCustomCount] = useState(saved0.count)
  const [customMinutes, setCustomMinutes] = useState(saved0.minutes)
  useEffect(() => {
    saveCustom(subject, { chapters: selectedChapters, pool: poolType, count: customCount, minutes: customMinutes })
  }, [subject, selectedChapters, poolType, customCount, customMinutes])

  const rawEntries = useMemo(() => allEntries(examCollections(subject)), [subject])
  const left = standaloneCollections(subject)
  const groups = useMemo(() => chapterGroups(rawEntries), [rawEntries])

  // Reset selected chapters when subject changes
  // English decks have no chapters: there a part of the exam is a whole deck
  const unit = groups.some((g) => /^Chương \d/i.test(g.label)) ? 'chương' : 'bộ'
  const allChapterLabels = useMemo(() => groups.map((g) => g.label), [groups])
  const validChapters = selectedChapters.filter((c) => allChapterLabels.includes(c))
  const activeChapters = validChapters.length > 0 ? validChapters : allChapterLabels

  const preset = presets[subject] ?? DEFAULT
  const { count: n, minutes } = fitExam(preset, rawEntries.length, PRESETS_LIST)
  const alloc = allocate(groups.map((g) => g.entries.length), n)

  // Filtered pool for Custom Mode
  const customPool = useMemo(() => {
    // by the chapter of its own deck: item ids repeat between decks
    let pool = rawEntries.filter((e) => activeChapters.includes(chapterLabel(e.collection)))

    if (poolType === 'unseen') {
      pool = pool.filter((e) => {
        const p = get(e.collection.id, e.item.id)
        return !p || !p.lastStudied
      })
    } else if (poolType === 'weak') {
      pool = pool.filter((e) => {
        const p = get(e.collection.id, e.item.id)
        return p && p.level <= 2
      })
    } else if (poolType === 'starred') {
      pool = pool.filter((e) => isStarred(e.collection.id, e.item.id))
    }

    return pool
  }, [rawEntries, activeChapters, poolType, get, isStarred])

  const custom = fitExam({ count: customCount, minutes: customMinutes }, customPool.length, [DEFAULT_CUSTOM])

  // Subject past exams history
  const examId = subjectExamId(subject)
  const subjectExams = useMemo(() => exams.filter((e) => e.collectionId === examId), [exams, examId])
  const bestScore = subjectExams.length ? Math.max(...subjectExams.map((e) => e.score10)) : null
  const lastScore = subjectExams.at(-1)?.score10 ?? null
  const avgScore = subjectExams.length
    ? (subjectExams.reduce((sum, e) => sum + e.score10, 0) / subjectExams.length).toFixed(1)
    : null

  const update = (patch: Partial<typeof DEFAULT>) => {
    const next = { ...presets, [subject]: { ...preset, ...patch } }
    setPresets(next)
    saveSettings({ ...loadSettings(), examPresets: next })
  }

  const applyPreset = (count: number, minutes: number) => {
    update({ count, minutes })
  }

  const toggleChapter = (ch: string) => {
    setSelectedChapters((prev) => {
      const current = prev.length > 0 ? prev : allChapterLabels
      if (current.includes(ch)) {
        const next = current.filter((x) => x !== ch)
        return next.length === 0 ? [allChapterLabels[0]] : next
      } else {
        return [...current, ch]
      }
    })
  }

  if (!subjects.length) return <Empty>Chưa có bộ học nào để tạo đề.</Empty>

  if (speakingTest) return <IeltsSpeakingTest onExit={() => setSpeakingTest(false)} />

  if (miniTest) return (
      <IeltsMiniTest
        onExit={() => {
          setMiniDraft(loadMiniDraft())
          setMiniTest(false)
        }}
      />
    )

  if (run)
    return (
      <div className="mx-auto max-w-3xl xl:max-w-6xl">
        <QuizRunner
          key={run.n}
          questions={run.qs}
          mode="exam"
          exitLabel="Về trang Thi thử"
          exam={run.exam}
          draft={run.draft}
          onExit={() => {
            setRun(null)
            // after the runner has closed and saved its last state
            setTimeout(() => setDraft(loadExamDraft()))
          }}
          onRetry={(qs) => setRun({ qs: qs.map((q) => ({ ...q, id: `${q.id}r` })), n: run.n + 1 })}
        />
      </div>
    )

  const startStandard = () => {
    const chosen = sampleExam(rawEntries, n)
    const qs = buildQuiz(chosen, {
      count: chosen.length,
      kinds: availableKinds(chosen).filter((k) => k !== 'match'),
      randomize: true,
      shuffleOptions: true,
      distractorPool: rawEntries,
    })
    if (qs.length)
      setRun({
        qs,
        n: 0,
        exam: {
          title: `${isEnglish ? 'Thi từ vựng' : 'Thi thử chuẩn'} · ${subject}`,
          collectionId: subjectExamId(subject),
          limitSec: minutes > 0 ? Math.round(minutes * 60) : undefined,
        },
      })
  }

  const startCustom = () => {
    const chosen = shuffle(customPool).slice(0, custom.count)
    const qs = buildQuiz(chosen, {
      count: chosen.length,
      kinds: availableKinds(chosen).filter((k) => k !== 'match'),
      randomize: true,
      shuffleOptions: true,
      distractorPool: rawEntries,
    })
    if (qs.length)
      setRun({
        qs,
        n: 0,
        exam: {
          title: `Thi tùy biến (${activeChapters.join(', ')}) · ${subject}`,
          collectionId: subjectExamId(subject),
          limitSec: custom.minutes > 0 ? Math.round(custom.minutes * 60) : undefined,
        },
      })
  }

  const printExam = (chosen: Entry[]) => print({ title: `Đề thi thử · ${subject}`, items: chosen.map((e) => e.item), blank: true })

  const num =
    'w-24 rounded-xl border border-line bg-card px-3 py-1.5 text-right font-semibold text-ink tabular-nums outline-none focus:border-primary'

  return (
    <>
    {sheet}
    <div className="mx-auto max-w-3xl space-y-6 print:hidden">
      <PageHeader
        title="Thi thử"
        subtitle={isEnglish ? 'Kiểm tra từ vựng có tính giờ, làm bài ngắn Nghe + Đọc hoặc thi Nói trọn bài. Đây không phải đề thi IELTS đầy đủ.' : 'Làm đề có tính giờ, chấm điểm và xem lại câu sai.'}
      />

      {draft && (
        <Card className="flex flex-wrap items-center gap-3 border-primary/40 p-4">
          <div className="min-w-0 flex-1 basis-56 text-sm">
            <div className="font-semibold text-ink">Bạn có một bài thi đang làm dở</div>
            <div className="text-xs text-muted">
              {draft.exam?.title ?? 'Làm lại câu sai'} · đã làm {Object.keys(draft.answers).length}/{draft.questions.length} câu. Bắt đầu đề mới sẽ thay bài này.
            </div>
          </div>
          <Button variant="primary" onClick={() => setRun({ qs: draft.questions, n: 0, exam: draft.exam, draft })}>
            Làm tiếp
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              clearExamDraft()
              setDraft(null)
            }}
          >
            Bỏ bài này
          </Button>
        </Card>
      )}

      {/* Subject Filter Pills */}
      <div>
        <ExercisePicker
          label="Chọn môn"
          items={subjects.map((s) => ({ id: s, label: s }))}
          value={subject}
          onPick={(s) => {
            const c = loadCustom(s)
            setSubject(s)
            setSelectedChapters(c.chapters)
            setPoolType(c.pool)
            setCustomCount(c.count)
            setCustomMinutes(c.minutes)
          }}
        />
      </div>

      {/* Subject Stats Overview (if has history) */}
      {subjectExams.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-line bg-card p-3.5 text-center">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">Lần thi gần nhất</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-primary">
              {lastScore} <span className="text-xs font-semibold text-muted">/10</span>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-card p-3.5 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Điểm cao nhất</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {bestScore} <span className="text-xs font-semibold text-muted">/10</span>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-card p-3.5 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Điểm trung bình</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {avgScore} <span className="text-xs font-semibold text-muted">/10</span>
            </div>
          </div>
        </div>
      )}

      {isEnglish && (
        <Card className="space-y-4 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1 basis-64">
              <h2 className="text-base font-semibold text-ink">Bài ngắn Nghe + Đọc</h2>
              <p className="mt-1 text-sm text-muted">5 câu nghe và 2 bài đọc, có tính giờ, chấm điểm khi nộp. {miniDraft ? `Bạn có một bài đang làm dở, còn ${Math.ceil(miniDraft.left / 60)} phút.` : 'Thoát giữa chừng thì lần sau làm tiếp được.'}</p>
            </div>
            <Button variant="primary" onClick={() => setMiniTest(true)}>
              {miniDraft ? 'Làm tiếp bài Nghe + Đọc' : 'Bắt đầu bài Nghe + Đọc'}
            </Button>
            {miniDraft && (
              <Button
                variant="ghost"
                onClick={() => {
                  clearMiniDraft()
                  setMiniDraft(null)
                }}
              >
                Bỏ bài này
              </Button>
            )}
          </div>
          <ExamHistory collectionId={MINI_TEST_ID} limit={8} compact />
        </Card>
      )}

      {isEnglish && (
        <Card className="flex flex-wrap items-center gap-4 p-5 sm:p-7">
          <div className="min-w-0 flex-1 basis-64">
            <h2 className="text-base font-semibold text-ink">Thi Nói trọn bài</h2>
            <p className="mt-1 text-sm text-muted">Part 1, 2, 3 nối nhau, khoảng 12 phút. Giọng đọc hỏi, bạn trả lời có tính giờ và ghi âm để nghe lại. Không chấm điểm.</p>
          </div>
          <Button variant="primary" onClick={() => setSpeakingTest(true)}>Vào thi Nói</Button>
        </Card>
      )}

      {/* Mode Switcher Tabs */}
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface-low p-1">
        <button
          onClick={() => setExamMode('standard')}
          className={cx(
            'flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer',
            examMode === 'standard'
              ? 'bg-card text-ink shadow-[0_1px_3px_rgba(11,28,48,0.08)]'
              : 'text-muted hover:text-ink',
          )}
        >
          <FileCheck2 size={16} />
          <span>{isEnglish ? 'Đề từ vựng ngẫu nhiên' : 'Đề ngẫu nhiên'}</span>
        </button>
        <button
          onClick={() => setExamMode('custom')}
          className={cx(
            'flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer',
            examMode === 'custom'
              ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.08)]'
              : 'text-muted hover:text-ink',
          )}
        >
          <Settings2 size={16} />
          <span>Tự chọn {unit}</span>
        </button>
      </div>

      {examMode === 'standard' ? (
        /* Standard Exam Configuration Card */
        <Card className="space-y-6 p-5 sm:p-7">
          {/* Quick Presets */}
          <div>
            <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
              Chọn nhanh cấu hình thi thử
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PRESETS_LIST.map((p) => {
                const Icon = p.icon
                const isSelected = preset.count === p.count && preset.minutes === p.minutes
                return (
                  <button
                    key={p.label}
                    onClick={() => applyPreset(p.count, p.minutes)}
                    className={cx(
                      'flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-line bg-card hover:border-primary/50 hover:bg-surface-low',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={16} className={isSelected ? 'text-primary' : 'text-muted'} />
                      <span className={cx('text-xs font-bold', isSelected ? 'text-primary' : 'text-ink')}>
                        {p.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted font-medium pl-6">{p.sub}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Custom Count & Time Inputs */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-1 border-t border-line text-sm">
            <label className="flex items-center gap-2 font-medium text-ink">
              <span>Số câu:</span>
              <input
                type="number"
                min={1}
                max={rawEntries.length}
                value={n}
                onChange={(e) => update({ minutes, count: Math.max(1, Math.min(rawEntries.length, Number(e.target.value) || 1)) })}
                className={num}
              />
              <span className="text-xs text-muted font-normal">/ {rawEntries.length} câu trong ngân hàng</span>
            </label>

            <label className="flex items-center gap-2 font-medium text-ink">
              <Clock size={16} className="text-muted" />
              <span>Thời gian:</span>
              <input
                type="number"
                min={0}
                max={300}
                value={minutes}
                onChange={(e) => update({ count: n, minutes: Math.max(0, Math.min(300, Number(e.target.value) || 0)) })}
                className={num}
              />
              <span>phút</span>
              <span className="text-xs text-muted font-normal">(0 = không giới hạn)</span>
            </label>
          </div>
          {minutes !== preset.minutes && <p className="text-xs text-muted">Môn này có {n} câu nên thời gian được giảm theo cho vừa. Bạn sửa được.</p>}

          {/* Chapter Breakdown */}
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Phân bổ số câu lấy ngẫu nhiên theo từng {unit}
            </div>
            <div className="divide-y divide-line rounded-2xl border border-line text-sm overflow-hidden bg-surface-low">
              {groups.map((g, i) => (
                <div key={g.label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{g.label}</span>
                  <span className="text-xs text-muted shrink-0">{g.entries.length} câu</span>
                  <span className="w-16 text-right font-semibold text-primary shrink-0 tabular-nums">
                    {alloc[i]} câu
                  </span>
                </div>
              ))}
            </div>
            {left.length > 0 && (
              <p className="mt-2 text-[11px] text-muted italic">
                * Không rút câu từ các bộ: {left.map((c) => c.title).join(', ')} do các bộ này có câu trùng với các {unit} trên.
              </p>
            )}
          </div>

          {/* Start Action Button */}
          <div className="pt-2">
            <Button
              variant="primary"
              disabled={n === 0}
              onClick={startStandard}
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold cursor-pointer"
            >
              <FileCheck2 size={18} /> Bắt đầu bài thi {n} câu
            </Button>
            <Button disabled={n === 0} onClick={() => printExam(sampleExam(rawEntries, n))} className="mt-3 w-full px-6 py-3.5 text-sm sm:ml-3 sm:mt-0 sm:w-auto">
              <Printer size={18} /> In đề ra giấy
            </Button>
            <p className="mt-2 text-xs text-muted">Mỗi lần in là một đề rút ngẫu nhiên khác nhau, đáp án nằm ở trang riêng cuối cùng.</p>
          </div>

          {/* Exam History for this Subject */}
          <div className="pt-3 border-t border-line">
            <ExamHistory collectionId={subjectExamId(subject)} limit={8} compact />
          </div>
        </Card>
      ) : (
        /* Custom Exam Builder Card */
        <Card className="space-y-6 p-5 sm:p-7">
          {/* Chapter Multi-selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                1. Chọn các {unit} cần thi ({activeChapters.length}/{allChapterLabels.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedChapters(allChapterLabels)}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Chọn tất cả
                </button>
                <span className="text-muted">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedChapters([allChapterLabels[0]])}
                  className="text-xs font-semibold text-muted hover:text-ink cursor-pointer"
                >
                  Chỉ chọn 1 {unit}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {groups.map((g) => {
                const isChecked = activeChapters.includes(g.label)
                return (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => toggleChapter(g.label)}
                    className={cx(
                      'flex items-center justify-between p-3 rounded-xl border text-left text-xs transition-all cursor-pointer',
                      isChecked
                        ? 'border-primary bg-primary/5 text-ink font-semibold'
                        : 'border-line bg-card text-muted hover:border-primary/50',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cx(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs',
                          isChecked ? 'border-primary bg-primary text-white dark:text-indigo-950' : 'border-line bg-card',
                        )}
                      >
                        {isChecked && <Check size={12} strokeWidth={3} />}
                      </div>
                      <span className="truncate">{g.label}</span>
                    </div>
                    <span className="text-[11px] text-muted shrink-0 font-mono">
                      {g.entries.length} câu
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Question Pool Type */}
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              2. Chọn nguồn câu hỏi
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'all', label: 'Tất cả câu hỏi', hint: 'Toàn bộ ngân hàng' },
                { id: 'unseen', label: 'Chưa từng học', hint: 'Chưa làm lần nào' },
                { id: 'weak', label: 'Câu còn yếu', hint: 'Hộp Leitner 1 & 2' },
                { id: 'starred', label: 'Câu gắn sao', hint: 'Ôn tủ trọng tâm' },
              ].map((p) => {
                const active = poolType === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPoolType(p.id as PoolType)}
                    className={cx(
                      'p-3 rounded-xl border text-left transition-all cursor-pointer',
                      active
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-line bg-card text-muted hover:border-primary/50 hover:text-ink',
                    )}
                  >
                    <div className="text-xs font-bold">{p.label}</div>
                    <div className="text-[10px] text-muted mt-0.5">{p.hint}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Count & Time */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-2 border-t border-line text-sm">
            <label className="flex items-center gap-2 font-medium text-ink">
              <span>Số câu đề thi:</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, customPool.length)}
                value={custom.count}
                onChange={(e) => {
                  setCustomCount(Math.max(1, Math.min(customPool.length || 1, Number(e.target.value) || 1)))
                  setCustomMinutes(custom.minutes)
                }}
                className={num}
              />
              <span className="text-xs text-muted font-normal">
                / {customPool.length} câu khả dụng
              </span>
            </label>

            <label className="flex items-center gap-2 font-medium text-ink">
              <Clock size={16} className="text-muted" />
              <span>Thời gian:</span>
              <input
                type="number"
                min={0}
                max={300}
                value={custom.minutes}
                onChange={(e) => {
                  setCustomMinutes(Math.max(0, Math.min(300, Number(e.target.value) || 0)))
                  setCustomCount(Math.max(1, custom.count))
                }}
                className={num}
              />
              <span>phút</span>
              <span className="text-xs text-muted font-normal">(0 = không tính giờ)</span>
            </label>
          </div>

          {/* Start Custom Action Button */}
          <div className="pt-2">
            <Button
              variant="primary"
              disabled={customPool.length === 0}
              onClick={startCustom}
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold cursor-pointer"
            >
              <Zap size={18} /> Bắt đầu bài thi tùy biến ({custom.count} câu)
            </Button>
            <Button disabled={customPool.length === 0} onClick={() => printExam(shuffle(customPool).slice(0, custom.count))} className="mt-3 w-full px-6 py-3.5 text-sm sm:ml-3 sm:mt-0 sm:w-auto">
              <Printer size={18} /> In đề ra giấy
            </Button>
            {customPool.length === 0 && (
              <p className="mt-2 text-xs text-rose-500">
                Không tìm thấy câu hỏi nào thỏa mãn bộ lọc hiện tại. Thử chọn lại nguồn câu hỏi hoặc thêm {unit}.
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
    </>
  )
}
