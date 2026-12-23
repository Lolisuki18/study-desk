import { useState, useEffect, useMemo, useRef } from 'react'
import {
  PenTool,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Award,
  Maximize2,
  Minimize2,
  Zap,
  Repeat,
} from 'lucide-react'
import { Card } from '../ui'
import { cx, pct } from '../../utils'
import { playSound } from '../../utils/sound'
import { haptic } from '../../utils/haptic'
import { fireConfetti } from '../../utils/confetti'
import { getEssayDraft, saveEssayDraft } from '../../services/english/essayDrafts'
import {
  WRITING_PROMPTS,
  PARAPHRASE_DRILLS,
  analyzeWritingText,
  type WritingPrompt,
} from '../../services/english/writingLab'
import { toWritingPrompt, useTasks } from '../../services/english/englishTasks'
import { useProgress } from '../../features/learning/ProgressContext'
import { AskAiReview } from './AskAiReview'
import { TaskBar } from './TaskBar'
import { useReportOpen, type OnOpen } from './useReportOpen'

/** `taskId`: the uploaded prompt to open first. */
export function WritingLab({ taskId, onOpen }: { taskId?: string; onOpen?: OnOpen }) {
  const { record } = useProgress()
  const [activeTab, setActiveTab] = useState<'editor' | 'paraphrase'>('editor')

  // -----------------------------------------------------------------------------------------------
  // TIMED ESSAY EDITOR STATE
  // -----------------------------------------------------------------------------------------------
  const tasks = useTasks()
  const prompts = useMemo(() => [...WRITING_PROMPTS, ...tasks.flatMap((t) => (t.skill === 'writing' ? toWritingPrompt(t) : []))], [tasks])
  const [selectedPrompt, setSelectedPrompt] = useState<WritingPrompt>(() => prompts.find((p) => p.id === taskId) ?? prompts[0])
  useReportOpen(selectedPrompt.id, onOpen)
  const [essayText, setEssayText] = useState(() => getEssayDraft(selectedPrompt.id))
  const [timeLeft, setTimeLeft] = useState(selectedPrompt.recommendedMinutes * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [showModel, setShowModel] = useState(false)
  const [isZenMode, setIsZenMode] = useState(false)
  // a draft that is already long enough was celebrated when it was written
  const reachesGoal = (text: string, prompt: WritingPrompt) => analyzeWritingText(text).wordCount >= prompt.targetWordCount
  const [hasCelebratedWordGoal, setHasCelebratedWordGoal] = useState(() => reachesGoal(essayText, selectedPrompt))
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const handleSelectPrompt = (prompt: WritingPrompt) => {
    setSelectedPrompt(prompt)
    const draft = getEssayDraft(prompt.id)
    setEssayText(draft)
    setTimeLeft(prompt.recommendedMinutes * 60)
    setTimerRunning(false)
    setShowModel(false)
    setHasCelebratedWordGoal(reachesGoal(draft, prompt))
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const toggleTimer = () => {
    setTimerRunning((r) => !r)
  }

  const resetTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setTimerRunning(false)
    setTimeLeft(selectedPrompt.recommendedMinutes * 60)
  }

  useEffect(() => {
    if (!timerRunning) return
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!)
          setTimerRunning(false)
          playSound('fanfare')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [timerRunning])

  // every change is kept at once: switching tabs or closing the page must not lose an essay
  useEffect(() => saveEssayDraft(selectedPrompt.id, essayText), [selectedPrompt, essayText])

  // Real-time analysis of typed essay
  const analysis = analyzeWritingText(essayText)
  const wordTargetPct = Math.min(100, pct(analysis.wordCount, selectedPrompt.targetWordCount))
  const isWordTargetMet = analysis.wordCount >= selectedPrompt.targetWordCount

  // Trigger celebration when user first hits target word count
  useEffect(() => {
    if (isWordTargetMet && !hasCelebratedWordGoal && analysis.wordCount > 0) {
      setHasCelebratedWordGoal(true)
      record([{ collectionId: 'viet', itemId: selectedPrompt.title, correct: true }], 'writing')
      playSound('fanfare')
      fireConfetti()
      haptic('success')
    }
  }, [isWordTargetMet, hasCelebratedWordGoal, analysis.wordCount, record, selectedPrompt])

  // 1-Click Replace informal word directly in text
  const handleReplaceInformalWord = (phrase: string, alternative: string) => {
    // Pick the first recommended alternative before the slash
    const bestAlt = alternative.split('/')[0].trim()
    const regex = new RegExp(`\\b${phrase}\\b`, 'gi')
    setEssayText((prev) => prev.replace(regex, bestAlt))
    playSound('correct')
    haptic('success')
  }

  // -----------------------------------------------------------------------------------------------
  // PARAPHRASE DRILLS STATE
  // -----------------------------------------------------------------------------------------------
  const [paraIndex, setParaIndex] = useState(0)
  const [paraInput, setParaInput] = useState('')
  const [paraChecked, setParaChecked] = useState(false)

  const curPara = PARAPHRASE_DRILLS[paraIndex]

  const handleParaCheck = () => {
    setParaChecked(true)
    playSound('correct')
    haptic('success')
  }

  const handleParaNext = () => {
    setParaInput('')
    setParaChecked(false)
    if (paraIndex < PARAPHRASE_DRILLS.length - 1) {
      setParaIndex((i) => i + 1)
    } else {
      setParaIndex(0)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Phòng Viết IELTS</h2>
        <p className="text-sm text-muted">Phòng thi Essay có đếm giờ & Luyện viết lại câu học thuật (Paraphrase)</p>
      </header>
      {/* Top Segmented Sub Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-2 rounded-2xl border border-line">
        <div className="flex items-center gap-1.5 p-1 bg-surface-low rounded-xl">
          <button
            onClick={() => setActiveTab('editor')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
              activeTab === 'editor'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <PenTool size={14} />
            <span>Phòng thi Essay có đếm giờ (Timed Essay)</span>
          </button>

          <button
            onClick={() => setActiveTab('paraphrase')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
              activeTab === 'paraphrase'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Repeat size={14} />
            <span>Luyện viết lại câu học thuật (Paraphrase)</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-muted">
          <PenTool size={15} className="text-[#1b6d24] dark:text-[#7edc83]" />
          <span>IELTS Writing Studio</span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TIMED ESSAY EDITOR */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'editor' && (
        <div className="space-y-6">
          {!isZenMode && (
            <TaskBar
              skill="writing"
              selectedId={selectedPrompt.id}
              onAdd={(t) => handleSelectPrompt(toWritingPrompt(t))}
              onDelete={() => handleSelectPrompt(WRITING_PROMPTS[0])}
            />
          )}
          {/* Prompt Selection Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {prompts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectPrompt(p)}
                  className={cx(
                    'min-h-[44px] rounded-lg px-4 text-sm font-semibold transition-all cursor-pointer',
                    selectedPrompt.id === p.id
                      ? 'bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                      : 'border border-line bg-card text-muted hover:border-primary/60'
                  )}
                >
                  {p.taskType}: {p.title}
                </button>
              ))}
            </div>

            {/* Zen Mode Toggle */}
            <button
              type="button"
              onClick={() => setIsZenMode((z) => !z)}
              className={cx(
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-all cursor-pointer',
                isZenMode
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-line text-muted hover:text-ink'
              )}
              title="Chế độ tập trung không xao nhãng"
            >
              {isZenMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>{isZenMode ? 'Thoát Zen Mode' : 'Chế độ tập trung (Zen Mode)'}</span>
            </button>
          </div>

          <div className={cx('grid gap-6 items-start', isZenMode ? 'grid-cols-1 max-w-4xl mx-auto' : 'grid-cols-1 lg:grid-cols-12')}>
            {/* Editor Area (Left Pane) */}
            <div className={cx(isZenMode ? 'w-full' : 'lg:col-span-8', 'space-y-4')}>
              <div className="rounded-2xl border border-line bg-card p-6 sm:p-7 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none space-y-4">
                {/* Prompt Details Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                  <div className="space-y-0.5">
                    <span className="rounded-full bg-[#d6f5d6] dark:bg-[#00390a] px-2.5 py-0.5 text-[10px] font-bold text-[#1b6d24] dark:text-[#7edc83] uppercase">
                      {selectedPrompt.taskType} · Chỉ tiêu tối thiểu {selectedPrompt.targetWordCount} từ
                    </span>
                    <h3 className="text-base font-bold text-ink">
                      {selectedPrompt.title}
                    </h3>
                  </div>

                  {/* Timer */}
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-muted">Thời gian còn lại</div>
                      <div
                        className={cx(
                          'font-mono text-2xl font-semibold tabular-nums',
                          timeLeft <= 300 && timerRunning ? 'text-[#ba1a1a] animate-pulse' : 'text-primary'
                        )}
                      >
                        {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={toggleTimer}
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary hover:opacity-90 text-white transition-colors cursor-pointer"
                      title={timerRunning ? 'Tạm dừng' : 'Bắt đầu tính giờ'}
                    >
                      {timerRunning ? <Pause size={15} /> : <Play size={15} fill="white" />}
                    </button>

                    <button
                      type="button"
                      onClick={resetTimer}
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-surface-hover text-muted transition-colors cursor-pointer"
                      title="Đặt lại giờ" aria-label="Đặt lại giờ"
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </div>

                {/* Prompt Question */}
                <div className="rounded-2xl border border-line bg-surface-low p-4 text-xs font-medium text-ink leading-relaxed font-serif">
                  <b>Đề bài IELTS:</b> {selectedPrompt.prompt}
                </div>

                {/* Main Textarea */}
                <div className="space-y-3">
                  <textarea
                    rows={isZenMode ? 18 : 14}
                    value={essayText}
                    onChange={(e) => setEssayText(e.target.value)}
                    placeholder="Bắt đầu viết bài luận học thuật tại đây... Áp dụng liên từ nối câu, mệnh đề quan hệ và các từ vựng học thuật."
                    className="w-full rounded-2xl border border-line bg-card p-4 sm:p-5 text-sm sm:text-base font-sans text-ink outline-none focus:border-primary transition-all shadow-inner leading-relaxed"
                  />

                  <p className="text-xs text-muted">Bài viết được tự lưu nháp trên máy này, riêng cho từng đề.</p>

                  {/* Word Count Progress Bar & Milestone Status */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5">
                        {isWordTargetMet ? (
                          <span className="text-[#1b6d24] dark:text-[#7edc83] flex items-center gap-1 font-bold animate-in fade-in">
                            <CheckCircle2 size={16} /> Đã đạt chỉ tiêu độ dài tối thiểu!
                          </span>
                        ) : (
                          <span className="text-muted">Chỉ tiêu độ dài bài viết:</span>
                        )}
                      </span>
                      <span
                        className={cx(
                          'font-mono text-sm',
                          isWordTargetMet ? 'text-[#1b6d24] dark:text-[#7edc83] font-bold' : 'text-ink'
                        )}
                      >
                        {analysis.wordCount} / {selectedPrompt.targetWordCount} từ ({wordTargetPct}%)
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className={cx(
                          'h-full transition-all duration-300',
                          isWordTargetMet ? 'bg-[#1b6d24]' : 'bg-primary text-white dark:text-indigo-950'
                        )}
                        style={{ width: `${wordTargetPct}%` }}
                      />
                    </div>
                  </div>

                  <AskAiReview key={selectedPrompt.id} kind={`Writing ${selectedPrompt.taskType}`} task={selectedPrompt.prompt} answer={essayText} />
                </div>
              </div>
            </div>

            {/* Live Lexical Resource Panel (Right Pane - hidden in Zen Mode) */}
            {!isZenMode && (
              <div className="lg:col-span-4 space-y-4">
                {/* Academic vocabulary scanner (our own list, not the AWL) */}
                <div className="rounded-2xl border border-line bg-card p-5 space-y-3 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Zap size={14} className="text-primary" />
                      <span>Từ vựng học thuật</span>
                    </span>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-mono font-bold text-primary">
                      {analysis.awlWords.length} từ
                    </span>
                  </div>

                  <p className="text-[11px] text-muted leading-relaxed">
                    Những từ học thuật trong danh sách của ứng dụng mà bạn đã dùng trong bài viết.
                  </p>

                  {analysis.awlWords.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-line p-3 text-center text-xs text-muted">
                      Chưa phát hiện từ vựng học thuật. Hãy tích cực dùng các từ như <i>substantial, consequently, mitigate, unprecedented...</i>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {analysis.awlWords.map((w, i) => (
                        <span
                          key={i}
                          className="rounded-lg bg-[#d6f5d6] dark:bg-[#00390a] border border-line px-2.5 py-0.5 text-[11px] font-semibold text-[#1b6d24] dark:text-[#7edc83]"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Informal Word Warnings with 1-Click Replacement */}
                <div className="rounded-2xl border border-line bg-card p-5 space-y-3 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8a6100] dark:text-[#ffdea5] flex items-center gap-1.5">
                      <AlertTriangle size={14} />
                      <span>Cảnh báo từ văn nói</span>
                    </span>
                    {analysis.informalFound.length > 0 && (
                      <span className="rounded-full bg-[#ffdea5] dark:bg-[#5d4200] px-2 py-0.5 text-xs font-mono font-bold text-[#8a6100] dark:text-[#ffdea5]">
                        {analysis.informalFound.length} lưu ý
                      </span>
                    )}
                  </div>

                  {analysis.informalFound.length === 0 ? (
                    <div className="rounded-xl border border-line bg-[#d6f5d6] dark:bg-[#00390a] p-3 text-xs text-[#1b6d24] dark:text-[#7edc83] flex items-center gap-2">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>Bài viết không chứa các từ văn nói thông tục!</span>
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      {analysis.informalFound.map((item, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-line bg-[#ffdea5]/60 dark:bg-[#5d4200]/50 p-2.5 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between font-bold text-[#ba1a1a] dark:text-[#ffb4ab]">
                            <span className="line-through">"{item.phrase}"</span>
                            <span className="text-[10px] text-[#8a6100] dark:text-[#ffdea5] font-semibold">Tránh dùng</span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-line">
                            <span className="text-[#1b6d24] dark:text-[#7edc83] font-semibold text-[11px] truncate">
                              Gợi ý: <b>{item.alternative.split('/')[0]}</b>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleReplaceInformalWord(item.phrase, item.alternative)}
                              className="shrink-0 rounded-lg bg-[#1b6d24] hover:opacity-90 text-white px-2 py-0.5 text-[10px] font-bold transition-all cursor-pointer"
                              title="Bấm để tự động thay thế cụm từ này trong bài viết"
                            >
                              Thay ngay
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Model Essay Accordion */}
                <div hidden={!selectedPrompt.band8Sample} className="rounded-2xl border border-line bg-card p-5 space-y-3 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                      <Award size={15} className="text-amber-500" />
                      <span>Bài mẫu</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowModel((m) => !m)}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      {showModel ? 'Thu gọn' : 'Xem bài mẫu'}
                    </button>
                  </div>

                  {showModel && (
                    <div className="space-y-3 pt-2 text-xs text-ink leading-relaxed font-serif border-t border-line animate-in fade-in">
                      {selectedPrompt.band8Sample.split(/\n+/).map((para, i) => (
                        <p key={i} className="text-justify">
                          {para}
                        </p>
                      ))}

                      <div hidden={!selectedPrompt.modelHighlights.length} className="pt-2 border-t border-line/60">
                        <div className="text-[11px] font-bold text-muted mb-1.5 font-sans">
                          Cụm từ nên học:
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {selectedPrompt.modelHighlights.map((h, i) => (
                            <span
                              key={i}
                              className="rounded-md bg-surface-hover px-1.5 py-0.5 text-[10px] font-semibold text-ink font-sans"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* PARAPHRASE DRILLS */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'paraphrase' && (
        <div className="max-w-2xl mx-auto space-y-5">
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Câu {paraIndex + 1} / {PARAPHRASE_DRILLS.length} · {curPara.strategy}
                </span>
                <h3 className="text-lg font-bold text-ink">
                  Luyện tập Paraphrase học thuật
                </h3>
              </div>
            </div>

            {/* Original Sentence */}
            <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-2">
              <div className="text-[10px] font-bold uppercase text-primary">
                Câu gốc (Original Prompt):
              </div>
              <div className="text-base sm:text-lg font-bold text-ink leading-relaxed font-serif">
                "{curPara.original}"
              </div>
            </div>

            {/* Rewrite Input */}
            <div className="space-y-3">
              <textarea
                rows={3}
                value={paraInput}
                onChange={(e) => setParaInput(e.target.value)}
                placeholder="Viết lại câu trên bằng cách dùng danh từ hóa, từ đồng nghĩa học thuật hoặc chuyển đổi cấu trúc..."
                className="w-full rounded-2xl border border-line bg-card p-4 text-sm text-ink outline-none focus:border-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none leading-relaxed"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={paraChecked ? handleParaNext : handleParaCheck}
                  className="rounded-2xl bg-primary hover:opacity-90 active:scale-95 px-6 py-3 text-sm font-bold text-white shadow-md transition-all cursor-pointer"
                >
                  {paraChecked ? 'Câu tiếp theo »' : 'Xem đáp án mẫu'}
                </button>
              </div>

              {/* Reveal Model & Explanation */}
              {paraChecked && (
                <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-3 animate-in fade-in">
                  <div className="text-xs font-semibold text-primary uppercase tracking-wider">
                    Câu viết lại mẫu:
                  </div>
                  <p className="text-sm font-bold text-ink leading-relaxed font-serif">
                    "{curPara.modelAnswer}"
                  </p>
                  <p className="text-xs text-muted border-t border-line/60 pt-2 leading-relaxed">
                    <b>Phương pháp áp dụng:</b> {curPara.explanation}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-bold text-muted">Từ khóa then chốt:</span>
                    {curPara.keyElements.map((el, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
                      >
                        {el}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
