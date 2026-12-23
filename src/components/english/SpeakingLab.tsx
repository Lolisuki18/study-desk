import { useState, useEffect, useMemo, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Volume2,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
  Award,
  Layers,
  MessagesSquare,
  Info,
} from 'lucide-react'
import { Button, Card } from '../ui'
import { cx } from '../../utils'
import { speakEnglish, splitSentences, stopSpeaking } from '../../utils/speech'
import { SpokenButton, SpokenText, useSpokenText } from '../ui/SpokenText'
import { playSound } from '../../utils/sound'
import { haptic } from '../../utils/haptic'
import {
  DEFAULT_SHADOW_SENTENCE,
  SPEAKING_PART1_TOPICS,
  SPEAKING_PART2_CUE_CARDS,
  getShadowText,
  saveShadowText,
  type SpeakingPart1Topic,
  type SpeakingPart2CueCard,
} from '../../services/english/speakingLab'
import { SPEAKING_PART3_TOPICS } from '../../services/english/speakingMore'
import { toCueCard, toPart1, useTasks, type SpeakingTask } from '../../services/english/englishTasks'
import { useProgress } from '../../features/learning/ProgressContext'
import { AskAiReview } from './AskAiReview'
import { TaskBar } from './TaskBar'
import { useReportOpen, type OnOpen } from './useReportOpen'
import { VoiceRecorder } from './VoiceRecorder'
import { useShadowing } from './useShadowing'

const hasPart2 = (t: SpeakingTask): t is SpeakingTask & { part2: object } => !!t.part2

const TABS = ['part2', 'part3', 'shadowing', 'part1'] as const
/** "sp2-trip" goes on with "sp3-trip"; an uploaded card has no Part 3 */
const part3Of = (card: SpeakingPart2CueCard) => SPEAKING_PART3_TOPICS.find((t) => t.id === card.id.replace('sp2-', 'sp3-'))

/** `taskId`: the task to open first; "part1|id" also names the tab, as a task can have both parts. */
export function SpeakingLab({ taskId: opened, onOpen }: { taskId?: string; onOpen?: OnOpen }) {
  const openedTab = TABS.find((t) => opened?.startsWith(`${t}|`))
  const taskId = openedTab ? opened!.slice(openedTab.length + 1) : opened
  const { record } = useProgress()
  const practised = (what: string, correct = true) => record([{ collectionId: 'noi', itemId: what, correct }], 'speaking')
  const allTasks = useTasks()
  const tasks = useMemo(() => allTasks.filter((t) => t.skill === 'speaking'), [allTasks])
  const topics = useMemo(() => [...SPEAKING_PART1_TOPICS, ...tasks.filter((t) => t.part1.length).map(toPart1)], [tasks])
  const cueCards = useMemo(() => [...SPEAKING_PART2_CUE_CARDS, ...tasks.filter(hasPart2).map(toCueCard)], [tasks])
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>(() =>
    openedTab ? openedTab : topics.some((t) => t.id === taskId) && !cueCards.some((c) => c.id === taskId) ? 'part1' : 'part2',
  )

  // -----------------------------------------------------------------------------------------------
  // PART 2 CUE CARD STATE
  // -----------------------------------------------------------------------------------------------
  const [selectedCueCard, setSelectedCueCard] = useState<SpeakingPart2CueCard>(() => cueCards.find((c) => c.id === taskId) ?? cueCards[0])
  const [cuePhase, setCuePhase] = useState<'idle' | 'prep' | 'speaking' | 'review'>('idle')
  const [cueTimeLeft, setCueTimeLeft] = useState(60)
  const [prepNotes, setPrepNotes] = useState('')
  const [cueTimerRunning, setCueTimerRunning] = useState(false)
  const [selectedVocabHighlight, setSelectedVocabHighlight] = useState<string | null>(null)
  const cueIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startCuePrep = () => {
    setCuePhase('prep')
    setCueTimeLeft(60)
    setCueTimerRunning(true)
    playSound('fanfare')
    haptic('success')
  }

  const startCueSpeaking = () => {
    setCuePhase('speaking')
    setCueTimeLeft(120)
    setCueTimerRunning(true)
    playSound('fanfare')
    haptic('success')
  }

  const resetCueCard = () => {
    if (cueIntervalRef.current) clearInterval(cueIntervalRef.current)
    setCuePhase('idle')
    setCueTimeLeft(60)
    setCueTimerRunning(false)
    setPrepNotes('')
    stopSpeaking()
  }

  useEffect(() => {
    if (!cueTimerRunning) return

    cueIntervalRef.current = setInterval(() => {
      setCueTimeLeft((prev) => {
        if (prev <= 1) {
          if (cuePhase === 'prep') {
            playSound('fanfare')
            setCuePhase('speaking')
            return 120
          } else if (cuePhase === 'speaking') {
            clearInterval(cueIntervalRef.current!)
            setCueTimerRunning(false)
            setCuePhase('review')
            playSound('fanfare')
            return 0
          }
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (cueIntervalRef.current) clearInterval(cueIntervalRef.current)
    }
  }, [cueTimerRunning, cuePhase])

  // spoken until the end of the two minutes
  useEffect(() => {
    if (cuePhase === 'review') practised(selectedCueCard.title)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once each time the end is reached
  }, [cuePhase])

  // Total seconds for current phase (used for circular progress)
  const totalPhaseSeconds = cuePhase === 'prep' ? 60 : cuePhase === 'speaking' ? 120 : 60
  const timerProgressPct = Math.max(0, Math.min(100, ((totalPhaseSeconds - cueTimeLeft) / totalPhaseSeconds) * 100))

  // the learner's own sentences, one at a time; without any, the built-in one
  const [shadowText, setShadowText] = useState(getShadowText)
  const [shadowIndex, setShadowIndex] = useState(0)
  const shadowSentences = useMemo(() => shadowText.split(/\n+/).flatMap(splitSentences), [shadowText])
  const shadowAt = Math.min(shadowIndex, Math.max(0, shadowSentences.length - 1))
  const targetShadowSentence = shadowSentences[shadowAt] ?? DEFAULT_SHADOW_SENTENCE
  const { micSupported, isRecording, spokenTranscript, recognitionScore, startMicRecording, stopMicRecording } = useShadowing(targetShadowSentence, (good) => practised(targetShadowSentence, good))

  // -----------------------------------------------------------------------------------------------
  // PART 1 STATE
  // -----------------------------------------------------------------------------------------------
  const [selectedP1Topic, setSelectedP1Topic] = useState<SpeakingPart1Topic>(() => topics.find((t) => t.id === taskId) ?? topics[0])
  const [p1QuestionIdx, setP1QuestionIdx] = useState(0)
  const [showP1Model, setShowP1Model] = useState(false)

  // Part 3 is the same screen with its own topics
  const [selectedP3Topic, setSelectedP3Topic] = useState<SpeakingPart1Topic>(() => SPEAKING_PART3_TOPICS.find((t) => t.id === taskId) ?? SPEAKING_PART3_TOPICS[0])
  const inPart3 = activeTab === 'part3'
  const curTopic = inPart3 ? selectedP3Topic : selectedP1Topic
  const curP1Q = curTopic.questions[p1QuestionIdx]
  const openTab = (t: (typeof TABS)[number]) => {
    setActiveTab(t)
    setP1QuestionIdx(0)
    setShowP1Model(false)
  }
  const openPart3 = (t: SpeakingPart1Topic) => {
    setSelectedP3Topic(t)
    openTab('part3')
  }

  const openTopic = (t: SpeakingPart1Topic) => {
    setSelectedP1Topic(t)
    setP1QuestionIdx(0)
    setShowP1Model(false)
  }
  const openCueCard = (c: SpeakingPart2CueCard) => {
    setSelectedCueCard(c)
    resetCueCard()
  }
  const handleTaskAdded = (t: SpeakingTask) => {
    if (t.part1.length) openTopic(toPart1(t))
    // the same title uploaded again without this part: the old version must not stay on screen
    else if (selectedP1Topic.id === t.id) openTopic(SPEAKING_PART1_TOPICS[0])
    if (hasPart2(t)) openCueCard(toCueCard(t))
    else if (selectedCueCard.id === t.id) openCueCard(SPEAKING_PART2_CUE_CARDS[0])
    if (activeTab === 'part1' ? !t.part1.length : !t.part2) openTab(t.part2 ? 'part2' : 'part1')
  }
  const openTaskId = activeTab === 'part1' || inPart3 ? curTopic.id : selectedCueCard.id
  useReportOpen(`${activeTab}|${openTaskId}`, onOpen)

  const part3 = part3Of(selectedCueCard)
  const cueSpoken = useSpokenText(selectedCueCard.modelAnswer, { accent: 'UK', rate: 0.95 })
  const p1Spoken = useSpokenText(curP1Q.modelAnswer, { accent: 'US', rate: 0.95 })

  useEffect(() => {
    return () => {
      stopSpeaking()
    }
  }, [])

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Phòng Nói IELTS</h2>
        <p className="text-sm text-muted">Luyện phản xạ Part 1, Cue Card Part 2, thảo luận Part 3 & Shadowing nhận diện micro</p>
      </header>
      {/* Top Segmented Sub Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-2 rounded-2xl border border-line">
        <div className="flex items-center gap-1.5 p-1 bg-surface-low rounded-xl overflow-x-auto">
          <button
            onClick={() => openTab('part2')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              activeTab === 'part2'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Clock size={14} />
            <span>IELTS Part 2 (Cue Card Simulator)</span>
          </button>

          <button
            onClick={() => openTab('part3')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              inPart3 ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none' : 'text-muted hover:text-ink'
            )}
          >
            <MessagesSquare size={14} />
            <span>IELTS Part 3 (Thảo luận)</span>
          </button>

          <button
            onClick={() => openTab('shadowing')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              activeTab === 'shadowing'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Mic size={14} />
            <span>Shadowing & Mic Recognition</span>
          </button>

          <button
            onClick={() => openTab('part1')}
            className={cx(
              'flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
              activeTab === 'part1'
                ? 'bg-card text-primary shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                : 'text-muted hover:text-ink'
            )}
          >
            <Layers size={14} />
            <span>IELTS Part 1 (Phản xạ câu hỏi)</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-muted">
          <Mic size={15} className="text-[#ba1a1a] dark:text-[#ffb4ab]" />
          <span>IELTS Speaking Room</span>
        </div>
      </div>

      {(activeTab === 'part1' || activeTab === 'part2') && (
        <TaskBar
          skill="speaking"
          selectedId={openTaskId}
          onAdd={handleTaskAdded}
          onDelete={() => {
            if (selectedP1Topic.id === openTaskId) openTopic(SPEAKING_PART1_TOPICS[0])
            if (selectedCueCard.id === openTaskId) openCueCard(SPEAKING_PART2_CUE_CARDS[0])
          }}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* PART 2: CUE CARD SIMULATOR */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'part2' && (
        <div className="space-y-6">
          {/* Card Selection */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {cueCards.map((card) => (
              <button
                key={card.id}
                onClick={() => openCueCard(card)}
                className={cx(
                  'min-h-[44px] rounded-lg px-3 sm:px-4 text-sm font-semibold transition-all cursor-pointer',
                  selectedCueCard.id === card.id
                    ? 'bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                    : 'border border-line bg-card text-muted hover:border-primary/60'
                )}
              >
                {card.title}
              </button>
            ))}
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none space-y-6">
            {/* Header & Status Indicator */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary uppercase tracking-wider">
                  <Mic size={13} />
                  <span>IELTS Speaking Part 2{tasks.some((t) => t.id === selectedCueCard.id) && ' · Đề của bạn'}</span>
                </div>
                <h3 className="mt-1 text-[22px] font-semibold leading-[30px] text-ink">
                  {selectedCueCard.title}
                </h3>
              </div>

              {/* Animated Countdown Dial */}
              <div className="flex items-center gap-3">
                <div className="relative flex h-28 w-28 items-center justify-center">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-surface-hover"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={cx(
                        'transition-all duration-300',
                        cuePhase === 'prep' && 'text-amber-500',
                        cuePhase === 'speaking' && (cueTimeLeft <= 15 ? 'text-rose-600' : 'text-primary'),
                        cuePhase === 'idle' && 'text-line'
                      )}
                      strokeDasharray={`${timerProgressPct}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center font-mono">
                    <span className="text-2xl font-semibold tabular-nums text-ink">
                      {Math.floor(cueTimeLeft / 60)}:{(cueTimeLeft % 60).toString().padStart(2, '0')}
                    </span>
                    <span className="text-[10px] font-semibold uppercase text-muted">
                      {cuePhase === 'prep' ? 'Chuẩn bị' : cuePhase === 'speaking' ? 'Đang nói' : 'Chờ'}
                    </span>
                  </div>
                </div>

                {/* Primary Action Button */}
                {cuePhase === 'idle' && (
                  <button
                    type="button"
                    onClick={startCuePrep}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg bg-primary hover:opacity-90 px-5 text-sm font-semibold text-white dark:text-indigo-950 transition-opacity cursor-pointer"
                  >
                    <Play size={15} fill="white" />
                    <span>Bắt đầu 1 phút chuẩn bị</span>
                  </button>
                )}

                {(cuePhase === 'prep' || cuePhase === 'speaking') && (
                  <button
                    type="button"
                    onClick={resetCueCard}
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-surface-hover text-muted transition-colors cursor-pointer"
                    title="Đặt lại phiên thi" aria-label="Đặt lại phiên thi"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Authentic Cambridge Candidate Cue Card Frame */}
            <div className="rounded-2xl border border-line bg-card p-6 space-y-4 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-primary">
                  CANDIDATE CUE CARD
                </span>
                <span className="text-[10px] text-muted">Part 2 Long Turn</span>
              </div>

              <h4 className="text-base sm:text-lg font-bold text-ink leading-snug">
                {selectedCueCard.cuePrompt}
              </h4>

              <div hidden={!selectedCueCard.bulletPoints.length} className="text-xs font-semibold text-muted">You should say:</div>

              <div className="space-y-2">
                {selectedCueCard.bulletPoints.map((bp, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-ink font-medium">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-mono text-[10px] font-semibold mt-0.5">
                      {i + 1}
                    </span>
                    <span>{bp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prep Scratchpad (Active during prep or speaking) */}
            {(cuePhase === 'prep' || cuePhase === 'speaking') && (
              <div className="space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-ink flex items-center gap-1.5">
                    <Sparkles size={14} className="text-amber-500" />
                    <span>Sổ ghi chú nháp (Ghi từ khóa chuẩn bị):</span>
                  </span>
                  {cuePhase === 'prep' && (
                    <button
                      type="button"
                      onClick={startCueSpeaking}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Bỏ qua chuẩn bị, bắt đầu nói ngay »
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={prepNotes}
                  onChange={(e) => setPrepNotes(e.target.value)}
                  placeholder="Ghi nhanh từ khóa theo sườn: Mở đầu -> Hoàn cảnh -> Chi tiết chính -> Cảm xúc..."
                  className="w-full rounded-2xl border border-line bg-card p-4 text-xs font-mono text-ink outline-none focus:border-primary shadow-inner"
                />
              </div>
            )}

            <VoiceRecorder key={selectedCueCard.id} onRecorded={() => practised(selectedCueCard.title)} />
            <AskAiReview
              key={`ai-${selectedCueCard.id}`}
              kind="Speaking Part 2"
              task={[selectedCueCard.cuePrompt, ...selectedCueCard.bulletPoints.map((b) => `- ${b}`)].join('\n')}
            />

            {part3 && (
              <Button onClick={() => openPart3(part3)}>
                <MessagesSquare size={15} /> Nói tiếp Part 3: {part3.topic}
              </Button>
            )}

            {/* Speaking Framework Guide */}
            <div hidden={!selectedCueCard.frameworkGuide.length} className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">
                Khung sườn phát triển ý:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedCueCard.frameworkGuide.map((f, i) => (
                  <div key={i} className="rounded-2xl border border-line bg-surface-low p-3.5 text-xs space-y-1">
                    <div className="font-bold text-primary">{f.part}</div>
                    <div className="text-muted leading-relaxed">{f.prompt}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Model Answer & Lexical Inspector */}
            <div hidden={!selectedCueCard.modelAnswer} className="border-t border-line pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <Award size={15} className="text-amber-500" />
                  <span>Bài nói mẫu</span>
                </span>
                <SpokenButton
                  spoken={cueSpoken}
                  label="Nghe audio mẫu (UK)"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-surface-hover hover:bg-primary/10 min-h-[44px] px-3 text-sm font-semibold text-primary transition-colors cursor-pointer"
                />
              </div>

              <p className="text-xs sm:text-sm text-ink leading-relaxed italic bg-surface-low p-4 rounded-2xl border border-line font-serif">
                <SpokenText spoken={cueSpoken} />
              </p>
              {selectedCueCard.translation && (
                <details className="text-sm text-muted">
                  <summary className="min-h-[44px] cursor-pointer py-3 font-semibold text-primary">Xem bản dịch</summary>
                  <p className="leading-relaxed">{selectedCueCard.translation}</p>
                </details>
              )}

              {/* Interactive Lexical Highlights Chips */}
              <div hidden={!selectedCueCard.lexicalHighlights.length} className="space-y-2">
                <div className="text-[11px] font-bold text-muted flex items-center gap-1">
                  <Info size={12} />
                  <span>Bấm vào từ vựng để nghe phát âm riêng:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedCueCard.lexicalHighlights.map((w, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSelectedVocabHighlight(w)
                        speakEnglish(w, { accent: 'UK' })
                      }}
                      className={cx(
                        'rounded-xl border px-3 py-1 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                        selectedVocabHighlight === w
                          ? 'border-primary bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                          : 'border-line bg-surface-low text-ink hover:border-primary/60'
                      )}
                    >
                      <Volume2 size={12} />
                      <span>{w}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SHADOWING WITH MIC SPEECH RECOGNITION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'shadowing' && (
        <div className="space-y-5">
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="border-b border-line pb-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Speech Recognition & Shadowing Lab
              </span>
              <h3 className="text-lg font-bold text-ink mt-0.5">
                Luyện phát âm & Đo độ chính xác qua Micro
              </h3>
              <p className="text-xs text-muted mt-1">
                Nghe câu mẫu chuẩn bản ngữ, sau đó bấm Microphone và đọc to câu tiếng Anh để hệ thống phân tích phát âm trực tiếp.
              </p>
            </div>

            <label className="block text-sm font-semibold text-ink">
              Câu của bạn
              <textarea
                rows={3}
                value={shadowText}
                onChange={(e) => {
                  setShadowText(e.target.value)
                  setShadowIndex(0)
                  saveShadowText(e.target.value)
                }}
                placeholder="Dán câu hoặc đoạn tiếng Anh bạn muốn luyện. Đoạn dài được tách thành từng câu."
                className="mt-1.5 w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary"
              />
            </label>

            {/* Target Sentence Card */}
            <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-primary">
                  Câu cần đọc{shadowSentences.length > 1 && ` (${shadowAt + 1}/${shadowSentences.length})`}:
                </span>
                <button
                  type="button"
                  onClick={() => speakEnglish(targetShadowSentence, { accent: 'US', rate: 0.9 })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  <Volume2 size={14} />
                  <span>Nghe mẫu</span>
                </button>
              </div>

              <div className="text-base sm:text-lg font-bold text-ink leading-relaxed">
                "{targetShadowSentence}"
              </div>
              {shadowSentences.length > 1 && (
                <div className="flex justify-between gap-2">
                  <Button disabled={shadowAt === 0} onClick={() => setShadowIndex(shadowAt - 1)}>
                    <ChevronLeft size={15} /> Câu trước
                  </Button>
                  <Button disabled={shadowAt === shadowSentences.length - 1} onClick={() => setShadowIndex(shadowAt + 1)}>
                    Câu sau <ChevronRight size={15} />
                  </Button>
                </div>
              )}
            </div>

            {/* Microphone Action */}
            <div className="py-4 text-center space-y-3">
              {micSupported ? (
                <div>
                  <div className="relative inline-flex items-center justify-center">
                    {isRecording && (
                      <div className="absolute -inset-3 rounded-full bg-rose-500/30 blur-md animate-ping" />
                    )}
                    <button
                      type="button"
                      onClick={isRecording ? stopMicRecording : startMicRecording}
                      className={cx(
                        'relative inline-flex h-20 w-20 items-center justify-center rounded-2xl text-white shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer',
                        isRecording
                          ? 'bg-[#ba1a1a] animate-pulse'
                          : 'bg-primary text-white dark:text-indigo-950 shadow-indigo-500/25'
                      )}
                      title={isRecording ? 'Bấm để dừng ghi âm' : 'Bấm để nói'}
                    >
                      {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
                    </button>
                  </div>
                  <div className="text-xs text-muted font-medium mt-3">
                    {isRecording ? 'Đang lắng nghe... Hãy đọc to câu trên vào Micro' : 'Bấm vào Micro và đọc to câu mẫu'}
                  </div>
                  <p className="mx-auto mt-2 max-w-md text-xs text-muted">
                    Nhận diện giọng nói là chức năng của trình duyệt: Chrome và Edge có thể gửi đoạn ghi âm lên máy chủ của họ để xử lý. Muốn nghe lại giọng mình, dùng nút "Ghi âm để nghe lại" bên dưới.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-line bg-[#ffdea5] text-[#5d4200] dark:bg-[#5d4200] dark:text-[#ffdea5] p-4 text-sm">
                  Trình duyệt hiện tại chưa hỗ trợ Web Speech Recognition API. Bạn vẫn có thể bấm nút loa nghe câu mẫu và luyện đọc Shadowing thành tiếng!
                </div>
              )}
            </div>

            <VoiceRecorder key={targetShadowSentence} onRecorded={() => practised(targetShadowSentence)} />

            {/* Transcript & Scoring */}
            {spokenTranscript && (
              <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-muted">Âm thanh máy nhận diện được:</span>
                  {recognitionScore && (
                    <span
                      className={cx(
                        'font-bold font-mono text-sm',
                        recognitionScore.accuracy >= 75
                          ? 'text-[#1b6d24] dark:text-[#7edc83]'
                          : 'text-[#8a6100] dark:text-[#ffdea5]'
                      )}
                    >
                      Độ chính xác: {recognitionScore.accuracy}%
                    </span>
                  )}
                </div>

                <p className="text-sm font-medium text-ink italic">
                  "{spokenTranscript}"
                </p>

                {recognitionScore && recognitionScore.missingWords.length > 0 && (
                  <div className="text-xs text-muted pt-1 border-t border-line/60">
                    <span className="text-[#ba1a1a] dark:text-[#ffb4ab] font-semibold">Từ chưa nhận diện rõ: </span>
                    <span className="font-mono">{recognitionScore.missingWords.join(', ')}</span>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* PART 1 AND PART 3: TOPICS & MODEL ANSWERS */}
      {/* ------------------------------------------------------------- */}
      {(activeTab === 'part1' || inPart3) && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {(inPart3 ? SPEAKING_PART3_TOPICS : topics).map((t) => (
              <button
                key={t.id}
                onClick={() => (inPart3 ? openPart3(t) : openTopic(t))}
                className={cx(
                  'min-h-[44px] rounded-lg px-3 sm:px-4 text-sm font-semibold transition-all cursor-pointer',
                  curTopic.id === t.id
                    ? 'bg-primary text-white dark:text-indigo-950 shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none'
                    : 'border border-line bg-card text-muted hover:border-primary/60'
                )}
              >
                {t.topic}
              </button>
            ))}
          </div>

          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Chủ đề: {curTopic.topic}
                </span>
                <h3 className="text-lg font-bold text-ink">
                  Câu hỏi {p1QuestionIdx + 1} / {curTopic.questions.length}
                </h3>
              </div>

              <div className="flex items-center gap-1">
                {curTopic.questions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setP1QuestionIdx(i)
                      setShowP1Model(false)
                    }}
                    className={cx(
                      'h-7 w-7 rounded-lg text-xs font-bold transition-all cursor-pointer',
                      p1QuestionIdx === i
                        ? 'bg-primary text-white dark:text-indigo-950'
                        : 'border border-line bg-card text-muted hover:text-ink'
                    )}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Question */}
            <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-2">
              <div className="text-[10px] font-bold uppercase text-primary">
                Examiner:
              </div>
              <div className="text-base sm:text-lg font-bold text-ink">
                "{curP1Q.question}"
              </div>
            </div>

            <VoiceRecorder key={curP1Q.question} onRecorded={() => practised(curP1Q.question)} />
            <AskAiReview key={`ai-${curP1Q.question}`} kind={activeTab === 'part3' ? 'Speaking Part 3' : 'Speaking Part 1'} task={curP1Q.question} />

            {/* Examiner Tip */}
            <div hidden={!curTopic.examinerTip} className="rounded-xl border border-line bg-[#ffdea5] text-[#5d4200] dark:bg-[#5d4200] dark:text-[#ffdea5] p-3 text-sm">
              <b>Lời khuyên thi cử:</b> {curTopic.examinerTip}
            </div>

            {/* Model Answer Toggle */}
            <div hidden={!curP1Q.modelAnswer} className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowP1Model((m) => !m)}
                  className="rounded-xl bg-primary hover:opacity-90 px-4 py-2 text-xs font-bold text-white shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none transition-all cursor-pointer"
                >
                  {showP1Model ? 'Ẩn câu trả lời mẫu' : 'Xem câu trả lời mẫu'}
                </button>

                {showP1Model && (
                  <SpokenButton
                    spoken={p1Spoken}
                    label="Nghe audio US"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                  />
                )}
              </div>

              {showP1Model && (
                <div className="rounded-2xl border border-line bg-surface-low p-5 space-y-3 animate-in fade-in">
                  <div className="text-xs font-semibold text-primary uppercase tracking-wider">
                    Model Answer:
                  </div>
                  <p className="text-xs sm:text-sm text-ink leading-relaxed font-medium">
                    <SpokenText spoken={p1Spoken} />
                  </p>
                  <p hidden={!curP1Q.translation} className="text-xs text-muted italic border-t border-line/60 pt-2">
                    Dịch nghĩa: {curP1Q.translation}
                  </p>
                  <div className={curP1Q.keyVocab.length ? 'flex flex-wrap items-center gap-1.5 pt-1' : 'hidden'}>
                    <span className="text-[11px] font-bold text-muted">Cụm từ ghi điểm:</span>
                    {curP1Q.keyVocab.map((v, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
                      >
                        {v}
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
