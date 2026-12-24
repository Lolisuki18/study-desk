import { useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BookA,
  BookOpen,
  CheckCircle2,
  Flame,
  Headphones,
  Layers,
  Lightbulb,
  Mic,
  PenTool,
  Play,
  Search,
  Sparkles,
  Target,
  Trash2,
  Volume2,
  FileText,
} from 'lucide-react'
import { useProgress } from '../features/learning/ProgressContext'
import { Card } from '../components/ui'
import { VoiceDownload } from '../components/ui/VoiceDownload'
import { cx, pct } from '../utils'
import { speakEnglish } from '../utils/speech'
import {
  getEnglishCollections,
  getEnglishEntries,
  getAllCollocations,
  getIeltsTargetBand,
  setIeltsTargetBand,
  getSpellingMistakes,
  removeSpellingMistake,
  type IeltsBandTarget,
  type SpellingMistakeRecord,
} from '../services/english/ielts'
import { ListeningLab } from '../components/english/ListeningLab'
import { VoiceGate } from '../components/english/VoiceGate'
import { SpeakingLab } from '../components/english/SpeakingLab'
import { ReadingLab } from '../components/english/ReadingLab'
import { WritingLab } from '../components/english/WritingLab'
import { EssayBankViewer } from '../components/english/EssayBankViewer'
import { CambridgeBankViewer } from '../components/english/CambridgeBankViewer'
import { ForecastBankViewer } from '../components/english/ForecastBankViewer'
import { MyWords } from '../components/english/MyWords'
import { WordDialog, type WordDraft } from '../components/english/WordDialog'
import { WordPicker } from '../components/english/WordPicker'
import { MY_WORDS_ID, useCustomCollections } from '../services/storage/customCollections'
import { DictionaryModal } from '../components/english/DictionaryModal'
import { ESSAY_BANK } from '../services/english/essayBank'
import { CAMBRIDGE_READING_TESTS } from '../services/english/cambridgeBank'
import { FORECAST_TOPICS } from '../services/english/forecastBank'
import { isMastered } from '../services/review/srs'
import type { Entry } from '../types'
import { useDictation } from './english/useDictation'
import { useVocabSprint } from './english/useVocabSprint'

type HubTab =
  | 'overview'
  | 'my-words'
  | 'listening'
  | 'speaking'
  | 'reading'
  | 'writing'
  | 'essay-bank'
  | 'cambridge-bank'
  | 'forecast-bank'
  | 'dictation'
  | 'collocations'
  | 'speed'
  | 'mistakes'

const SECTIONS: { label: string; icon: typeof Mic; tabs: { id: HubTab; label: string }[] }[] = [
  {
    label: 'Từ vựng',
    icon: Layers,
    tabs: [
      { id: 'overview', label: 'Bộ từ' },
      { id: 'my-words', label: 'Sổ từ của tôi' },
      { id: 'dictation', label: 'Chính tả' },
      { id: 'speed', label: 'Phản xạ 60s' },
      { id: 'collocations', label: 'Collocations' },
      { id: 'mistakes', label: 'Sổ từ bẫy' },
    ],
  },
  { label: 'Nghe', icon: Headphones, tabs: [{ id: 'listening', label: 'Nghe' }] },
  { label: 'Nói', icon: Mic, tabs: [{ id: 'speaking', label: 'Nói' }] },
  { label: 'Đọc', icon: BookOpen, tabs: [{ id: 'reading', label: 'Đọc' }] },
  { label: 'Viết', icon: PenTool, tabs: [{ id: 'writing', label: 'Viết' }] },
  {
    label: 'Bài mẫu',
    icon: FileText,
    tabs: [
      { id: 'essay-bank', label: `Bài viết mẫu (${ESSAY_BANK.length})` },
      { id: 'cambridge-bank', label: `Bài đọc song ngữ (${CAMBRIDGE_READING_TESTS.length})` },
      { id: 'forecast-bank', label: `Chủ đề Nói & Viết (${FORECAST_TOPICS.length})` },
    ],
  },
]

export default function EnglishPage() {
  const { get, progress, record } = useProgress()
  const recordWord = (e: Entry, correct: boolean) => record([{ collectionId: e.collection.id, itemId: e.item.id, correct }], 'quiz')
  // set by "Học ngay" on an uploaded lesson or task (/import) and by the listening review link (/today)
  const { lessonId, taskId, review } = (useLocation().state ?? {}) as { lessonId?: string; taskId?: string; review?: boolean }
  // the room is in the address, so reloading, going back and bookmarks keep it
  const [params, setParams] = useSearchParams()
  const activeTab = SECTIONS.flatMap((s) => s.tabs).find((t) => t.id === params.get('tab'))?.id ?? 'overview'
  // so is the open exercise; replacing the entry keeps "back" going to the page before
  const openId = params.get('bai') ?? undefined
  const keepOpen = (id: string) => {
    if (id !== (openId ?? '')) setParams(id ? { tab: activeTab, bai: id } : { tab: activeTab }, { replace: true })
  }
  const [wordDraft, setWordDraft] = useState<WordDraft | null>(null)
  const { customCollections } = useCustomCollections()
  const [targetBand, setTargetBandState] = useState<IeltsBandTarget>(() => getIeltsTargetBand())
  const [isDictOpen, setIsDictOpen] = useState(false)
  const [dictInitialWord, setDictInitialWord] = useState('')

  const handleBandChange = (b: IeltsBandTarget) => {
    setTargetBandState(b)
    setIeltsTargetBand(b)
  }

  // Collections & Entries
  /* eslint-disable react-hooks/exhaustive-deps -- the uploaded decks (a word just saved) are the invalidation key */
  const englishCols = useMemo(() => getEnglishCollections(), [customCollections])
  const englishEntries = useMemo(() => getEnglishEntries(), [customCollections])
  const collocations = useMemo(() => getAllCollocations(), [customCollections])
  /* eslint-enable react-hooks/exhaustive-deps */
  const myWordCount = customCollections.find((c) => c.id === MY_WORDS_ID)?.items.length ?? 0

  // Mastered count for English
  const masteredCount = useMemo(() => {
    let count = 0
    for (const e of englishEntries) {
      if (isMastered(get(e.collection.id, e.item.id))) count++
    }
    return count
    // `get` never changes identity: `progress` is what tells that an answer was recorded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [englishEntries, progress])

  const masteryPct = pct(masteredCount, Math.max(1, englishEntries.length))

  const {
    dictationPool, dictIndex, dictInput, setDictInput, dictRate, setDictRate, dictAccent, setDictAccent, dictStatus,
    dictDiff, dictStreak, dictShowHint, setDictShowHint, dictCompletedCount, curVocab, playDictWord, checkDictation, nextDictation, setDictStatus,
  } = useDictation(englishEntries, activeTab === 'dictation', recordWord)
  const { sprintRunning, sprintTimeLeft, sprintScore, sprintStreak, sprintHigh, sprintCur, startSprint, handleSprintPick } =
    useVocabSprint(englishEntries, recordWord)

  // ---------------------------------------------------------------------------------------------
  // COLLOCATIONS STATE
  // ---------------------------------------------------------------------------------------------
  const [collocSearch, setCollocSearch] = useState('')
  const filteredCollocations = useMemo(() => {
    if (!collocSearch.trim()) return collocations
    const q = collocSearch.toLowerCase()
    return collocations.filter(
      (c) =>
        c.collocation.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q) ||
        c.term.toLowerCase().includes(q)
    )
  }, [collocations, collocSearch])

  // ---------------------------------------------------------------------------------------------
  // SPELLING MISTAKES LIST
  // ---------------------------------------------------------------------------------------------
  const [mistakesList, setMistakesList] = useState<SpellingMistakeRecord[]>(() =>
    getSpellingMistakes()
  )

  const section = SECTIONS.find((s) => s.tabs.some((t) => t.id === activeTab))!
  // in these rooms the exercise comes first: the rest gives way on a phone
  const inRoom = ['listening', 'speaking', 'reading', 'writing'].includes(activeTab)
  const openTab = (id: HubTab) => {
    if (id === 'mistakes') setMistakesList(getSpellingMistakes())
    if (id !== activeTab) setParams({ tab: id })
  }

  const handleRemoveMistake = (term: string) => {
    removeSpellingMistake(term)
    setMistakesList(getSpellingMistakes())
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Header */}
      <header className={cx('rounded-2xl border border-line bg-card sm:p-6', inRoom ? 'flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:block' : 'p-4')}>
        <div className={cx('flex-wrap items-start justify-between gap-3 sm:flex', inRoom ? 'contents' : 'flex')}>
          <div className={cx('min-w-0', inRoom && 'flex-1 sm:flex-none')}>
            <h1 className={cx('font-bold tracking-tight text-ink sm:text-2xl', inRoom ? 'text-base' : 'text-xl')}>IELTS & Tiếng Anh</h1>
            <p className={cx('mt-1 text-sm text-muted', inRoom && 'hidden sm:block')}>
              {englishEntries.length} từ vựng (đã thuộc {masteredCount}, {masteryPct}%) · {collocations.length} collocations
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDictInitialWord('')
              setIsDictOpen(true)
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-card px-3 text-sm font-semibold text-primary hover:border-primary/60"
            title="Mở từ điển tra cứu offline có phiên âm IPA và ví dụ"
          >
            <BookA size={16} /> <span className={cx(inRoom && 'sr-only sm:not-sr-only')}>Tra từ điển</span>
          </button>
        </div>

        <label className={cx('inline-flex items-center gap-2 text-sm font-medium text-ink', inRoom ? 'sm:mt-2' : 'mt-2')}>
          <Target size={15} className={cx('text-primary', inRoom && 'hidden sm:block')} /> <span className={cx(inRoom && 'sr-only sm:not-sr-only')}>Mục tiêu</span>
          <select
            value={targetBand}
            onChange={(e) => handleBandChange(e.target.value as IeltsBandTarget)}
            className="min-h-[40px] cursor-pointer rounded-xl border border-line bg-card px-3 text-sm text-ink outline-none focus:border-primary"
          >
            {(['6.0', '6.5', '7.0', '7.5', '8.0+'] as const).map((b) => (
              <option key={b} value={b}>
                Band {b}
              </option>
            ))}
          </select>
        </label>
      </header>

      {/* the listening room has its own download screen */}
      {!inRoom && <VoiceDownload suggestion />}

      {/* 2. Sections, then the parts of the open section */}
      <nav aria-label="Các phần luyện tiếng Anh" className="space-y-3 border-b border-line pb-3">
        <div className="grid grid-cols-6 gap-1 sm:gap-2">
          {SECTIONS.map(({ label, icon: Icon, tabs }) => {
            const active = tabs.some((t) => t.id === activeTab)
            return (
              <button
                key={label}
                onClick={() => openTab(tabs[0].id)}
                aria-current={active ? 'true' : undefined}
                className={cx(
                  'flex min-h-[56px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-2 text-xs font-semibold sm:px-2 sm:text-sm transition-colors',
                  active ? 'border-primary bg-primary text-white dark:text-indigo-950' : 'border-line bg-card text-muted hover:border-primary/60 hover:text-ink',
                )}
              >
                <Icon size={18} />
                {label}
              </button>
            )
          })}
        </div>
        {section.tabs.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {section.tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => openTab(t.id)}
                aria-current={t.id === activeTab ? 'true' : undefined}
                className={cx(
                  'min-h-[40px] cursor-pointer rounded-lg px-3 text-sm font-semibold transition-colors',
                  t.id === activeTab ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-surface-hover hover:text-ink',
                )}
              >
                {t.label}
                {t.id === 'mistakes' && ` (${mistakesList.length})`}
                {t.id === 'my-words' && ` (${myWordCount})`}
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* ----------------------------------------------------------------------------------------- */}
      {/* 4 CORE SKILL LABS */}
      {/* ----------------------------------------------------------------------------------------- */}
      {activeTab === 'my-words' && <MyWords onEdit={setWordDraft} />}
      <WordPicker onPick={setWordDraft}>
      {activeTab === 'listening' && (
        <VoiceGate>
          <ListeningLab lessonId={openId ?? lessonId} review={review} onOpen={keepOpen} />
        </VoiceGate>
      )}
      {activeTab === 'speaking' && <SpeakingLab taskId={openId ?? taskId} onOpen={keepOpen} />}
      {activeTab === 'reading' && <ReadingLab taskId={openId ?? taskId} review={review} onOpen={keepOpen} />}
      {activeTab === 'writing' && <WritingLab taskId={openId ?? taskId} onOpen={keepOpen} />}

      {/* ----------------------------------------------------------------------------------------- */}
      {/* PREMIUM RESOURCE BANKS */}
      {/* ----------------------------------------------------------------------------------------- */}
      {activeTab === 'essay-bank' && <EssayBankViewer />}
      {activeTab === 'cambridge-bank' && <CambridgeBankViewer />}
      {activeTab === 'forecast-bank' && <ForecastBankViewer />}
      </WordPicker>
      {inRoom && activeTab !== 'listening' && <VoiceDownload suggestion />}

      {/* ----------------------------------------------------------------------------------------- */}
      {/* TAB: VOCABULARY DECKS */}
      {/* ----------------------------------------------------------------------------------------- */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick Flashcard Link for All English */}
          <Link to="/flashcards/oxford-ielts-core" className="block group">
            <div className="relative overflow-hidden rounded-2xl border border-line bg-card p-5 sm:p-6 shadow-[0_4px_20px_rgba(99,102,241,0.06)] dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-primary/60">
              <div className="relative z-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white dark:text-indigo-950 text-white group-hover:scale-105 transition-transform">
                    <Sparkles size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-ink">
                      Ôn luyện Thẻ ghi nhớ Tiếng Anh ngay
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-muted leading-relaxed max-w-xl">
                      Lật thẻ từ vựng với đầy đủ phiên âm IPA, giọng đọc chuẩn US/UK, câu ví dụ thực tế và chế độ gõ kiểm tra chính tả trực tiếp.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center shrink-0 rounded-2xl bg-primary text-white dark:text-indigo-950 text-white px-5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold transition-all group-hover:translate-x-0.5">
                  <span>Học Flashcards</span>
                  <ArrowRight size={15} />
                </div>
              </div>
            </div>
          </Link>

          {/* IELTS Collections Grid */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <Layers size={18} className="text-primary" />
              <span>Kho Bộ đề Từ vựng & Collocations:</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {englishCols.map((c) => (
                <Card
                  key={c.id}
                  className="flex flex-col justify-between p-5 hover:border-primary/60 transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        {c.contentType === 'vocabulary' ? 'Từ vựng' : 'Trắc nghiệm'}
                      </span>
                      <span className="text-xs font-mono font-semibold text-muted">
                        {c.items.length} mục
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-ink leading-snug">
                      {c.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-muted leading-relaxed line-clamp-3">
                      {c.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-line/60 flex items-center justify-between gap-2">
                    <Link
                      to={`/flashcards/${c.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <span>Lật thẻ</span>
                      <ArrowRight size={13} />
                    </Link>

                    <Link
                      to={`/quiz/${c.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <span>Trắc nghiệm</span>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB: VOCABULARY DICTATION */}
      {/* ------------------------------------------------------------- */}
      {(activeTab === 'dictation' || activeTab === 'speed' || activeTab === 'mistakes') && (
        <header>
          <h2 className="text-[22px] font-semibold leading-[30px] text-ink">Chính tả, Phản xạ 60s &amp; Sổ từ bẫy</h2>
          <p className="text-sm text-muted">Ba bài luyện tốc độ giúp khắc phục lỗi chính tả và phản xạ nghĩa từ vựng</p>
        </header>
      )}
      {activeTab === 'dictation' && (
        <div className="max-w-3xl mx-auto space-y-5">
          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary/10 font-mono text-xs font-bold text-primary">
                  {dictIndex + 1}
                </span>
                <span className="text-xs font-bold text-ink">
                  / {dictationPool.length} từ (Đã đúng: {dictCompletedCount})
                </span>
                {dictStreak > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 dark:bg-orange-950/60 px-2 py-0.5 text-[10px] font-bold text-[#5d4200] dark:text-[#ffdea5] animate-bounce">
                    <Flame size={12} className="fill-[#8a6100]" />
                    <span>Chuỗi {dictStreak}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDictAccent((a) => (a === 'US' ? 'UK' : 'US'))}
                  className="rounded-xl border border-line bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-ink hover:border-primary/60 transition-colors cursor-pointer"
                  title="Đổi giọng đọc US / UK"
                >
                  Giọng {dictAccent}
                </button>

                <button
                  onClick={() => setDictRate((r) => (r === 1.0 ? 0.8 : 1.0))}
                  className={cx(
                    'rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer',
                    dictRate === 0.8
                      ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                      : 'border-line bg-slate-50 dark:bg-slate-800 text-ink'
                  )}
                  title="Tốc độ đọc (1.0x chuẩn, 0.8x chậm)"
                >
                  {dictRate}x {dictRate === 0.8 ? '(Chậm)' : ''}
                </button>
              </div>
            </div>

            <div className="py-4 text-center space-y-3">
              <button
                type="button"
                onClick={() => playDictWord(dictAccent, dictRate)}
                className="group relative inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-white dark:text-indigo-950 text-white transition-all hover:scale-105 active:scale-95 cursor-pointer"
                title="Bấm để nghe phát âm từ vựng"
              >
                <Volume2 size={32} className="group-hover:animate-pulse" />
                <span className="sr-only">Nghe phát âm</span>
              </button>
              <div className="text-xs text-muted font-medium">
                Bấm nút loa để nghe lại âm thanh (Phím tắt: Enter sau khi gõ)
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 dark:border-line bg-surface-low p-4 space-y-1.5 text-center">
              <div className="text-xs font-bold uppercase tracking-wider text-primary">
                Nghĩa từ vựng
              </div>
              <div className="text-base sm:text-lg font-bold text-ink">
                {curVocab?.meaning}
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {curVocab?.partOfSpeech && (
                  <span className="rounded-full bg-slate-200/80 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-ink uppercase">
                    {curVocab.partOfSpeech}
                  </span>
                )}
                <span className="text-xs font-mono text-muted">
                  Độ dài: {curVocab?.term.length} ký tự
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  autoFocus
                  value={dictInput}
                  onChange={(e) => {
                    setDictInput(e.target.value)
                    if (dictStatus !== 'unsubmitted') setDictStatus('unsubmitted')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      if (dictStatus === 'unsubmitted' && dictInput.trim()) checkDictation()
                      else if (dictStatus !== 'unsubmitted') nextDictation()
                    }
                  }}
                  placeholder="Gõ từ tiếng Anh bạn nghe được…"
                  className={cx(
                    'flex-1 rounded-2xl border-2 px-4 py-3.5 text-base sm:text-lg font-bold outline-none transition-all shadow-[0_1px_3px_rgba(11,28,48,0.05)] dark:shadow-none',
                    dictStatus === 'correct' &&
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100',
                    dictStatus === 'wrong' &&
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100',
                    dictStatus === 'unsubmitted' && 'border-line bg-card focus:border-primary text-ink'
                  )}
                />
                <button
                  type="button"
                  onClick={dictStatus === 'unsubmitted' ? checkDictation : nextDictation}
                  className="rounded-2xl bg-primary hover:opacity-90 active:scale-95 px-6 py-3.5 text-sm font-bold text-white dark:text-indigo-950 shadow-md transition-all cursor-pointer whitespace-nowrap"
                >
                  {dictStatus === 'unsubmitted' ? 'Kiểm tra' : 'Từ tiếp'}
                </button>
              </div>

              {dictStatus === 'correct' && (
                <div className="rounded-2xl border border-line bg-emerald-50 dark:bg-emerald-950/40 p-4 text-center animate-in fade-in">
                  <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={18} />
                    <span>Chính xác 100%!</span>
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-950 dark:text-emerald-100">
                    {curVocab?.term} {curVocab?.pronunciation ? `· ${curVocab.pronunciation}` : ''}
                  </div>
                </div>
              )}

              {dictStatus === 'wrong' && (
                <div className="rounded-2xl border border-line bg-rose-50 dark:bg-rose-950/40 p-4 space-y-2 animate-in fade-in">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-between">
                    <span>So sánh chi tiết ký tự bị sai / thiếu:</span>
                    <span className="font-mono text-[10px]">Đáp án: {curVocab?.term}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5 py-1">
                    {dictDiff.map((part, i) => (
                      <span
                        key={i}
                        className={cx(
                          'inline-flex h-8 min-w-8 items-center justify-center rounded-lg font-mono text-sm font-bold px-1.5 border',
                          part.status === 'correct' &&
                            'border-emerald-300 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100',
                          part.status === 'missing' &&
                            'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100 underline decoration-2',
                          part.status === 'extra' &&
                            'border-rose-400 bg-rose-100 text-rose-900 line-through dark:bg-rose-900/60 dark:text-rose-100',
                          part.status === 'wrong' &&
                            'border-rose-500 bg-rose-200 text-rose-950 font-bold dark:bg-rose-900 dark:text-rose-100'
                        )}
                        title={`Ký tự: ${part.char} (${part.status})`}
                      >
                        {part.char}
                      </span>
                    ))}
                  </div>

                  <p className="text-[11px] text-rose-700 dark:text-rose-400 text-center">
                    Từ này đã được lưu vào <b>Sổ từ bẫy chính tả</b> để ôn lại. Nhấn <b>Enter</b> để sang câu tiếp theo.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setDictShowHint((h) => !h)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Lightbulb size={13} className={dictShowHint ? 'text-amber-500' : ''} />
                  <span>{dictShowHint ? 'Ẩn gợi ý ký tự' : 'Gợi ý chữ cái đầu & cuối'}</span>
                </button>

                {dictShowHint && curVocab && (
                  <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                    {curVocab.term[0]}
                    {'_ '.repeat(Math.max(1, curVocab.term.length - 2))}
                    {curVocab.term[curVocab.term.length - 1]}
                  </span>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB: COLLOCATIONS BROWSER */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'collocations' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={collocSearch}
                onChange={(e) => setCollocSearch(e.target.value)}
                placeholder="Tìm cụm Collocations theo từ hoặc nghĩa..."
                className="w-full rounded-2xl border border-line bg-card py-2 pl-10 pr-3 text-xs text-ink outline-none focus:border-primary"
              />
            </div>
            <div className="text-xs text-muted font-medium">
              Tìm thấy {filteredCollocations.length} cụm từ học thuật
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredCollocations.map((c) => (
              <Card
                key={c.id}
                className="p-4 hover:border-primary/60 transition-all flex flex-col justify-between gap-3 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-base sm:text-lg font-bold text-indigo-700 dark:text-indigo-300 leading-snug group-hover:text-primary transition-colors">
                      {c.collocation}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakEnglish(c.collocation, { accent: 'US' })}
                      className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                      title="Nghe phát âm cụm từ"
                    >
                      <Volume2 size={16} />
                    </button>
                  </div>

                  <p className="mt-1 text-xs text-ink leading-relaxed">
                    {c.meaning}
                  </p>

                  {c.example && (
                    <p className="mt-2 text-[11px] font-serif italic text-muted border-t border-line/60 pt-1.5 leading-relaxed">
                      "{c.example}"
                    </p>
                  )}
                </div>

                <div className="text-[10px] font-semibold text-muted flex items-center justify-between">
                  <span>
                    Gốc từ: <b>{c.term}</b>
                  </span>
                  <span>{c.collectionTitle.replace('IELTS ', '')}</span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB: 60-SECOND VOCABULARY SPRINT */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'speed' && (
        <div className="max-w-xl mx-auto space-y-6">
          <Card className="p-6 sm:p-8 space-y-6 text-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-[#ffdea5] dark:bg-[#5d4200] px-3 py-1 text-xs font-bold text-[#5d4200] dark:text-[#ffdea5]">
                <Flame size={14} className="fill-[#8a6100]" />
                <span>Thử thách phản xạ nhanh 60 giây</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-ink">
                IELTS Vocabulary Sprint
              </h2>
              <p className="mt-1 text-xs text-muted">
                Nhận diện nhanh nghĩa của từ vựng học thuật trong vòng 60 giây. Càng đúng nhanh, điểm combo càng cao!
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-line bg-slate-50 dark:bg-slate-800 p-3">
                <div className="text-[10px] font-bold uppercase text-muted">Thời gian</div>
                <div
                  className={cx(
                    'text-2xl font-bold font-mono',
                    sprintTimeLeft <= 10
                      ? 'text-rose-600 animate-pulse'
                      : 'text-primary'
                  )}
                >
                  {sprintTimeLeft}s
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-slate-50 dark:bg-slate-800 p-3">
                <div className="text-[10px] font-bold uppercase text-muted">Điểm số</div>
                <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {sprintScore}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-slate-50 dark:bg-slate-800 p-3">
                <div className="text-[10px] font-bold uppercase text-muted">Chuỗi đúng</div>
                <div className="text-2xl font-bold font-mono text-primary">
                  {sprintStreak}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-slate-50 dark:bg-slate-800 p-3">
                <div className="text-[10px] font-bold uppercase text-muted">Kỷ lục</div>
                <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  {sprintHigh}
                </div>
              </div>
            </div>

            {!sprintRunning ? (
              <div className="py-6 space-y-4">
                <button
                  type="button"
                  onClick={startSprint}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary text-white dark:text-indigo-950 text-white px-8 py-4 text-base font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Play size={18} fill="white" />
                  <span>{sprintScore > 0 ? 'Thử lại lần nữa' : 'Bắt đầu 60 giây'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5 animate-in fade-in">
                <div className="py-3">
                  <div className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                    {sprintCur?.word}
                  </div>
                  {sprintCur?.pronunciation && (
                    <div className="mt-1 font-mono text-sm text-muted">
                      {sprintCur.pronunciation}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sprintCur?.options.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSprintPick(opt)}
                      className="rounded-2xl border border-line bg-card hover:border-primary/60 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 p-3.5 text-left text-sm font-bold text-slate-800 dark:text-slate-100 transition-all active:scale-95 cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB: SPELLING MISTAKES LIST */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'mistakes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">
              Danh sách từ hay bị gõ sai chính tả
            </h2>
            <span className="text-xs text-muted">
              {mistakesList.length} từ cần khắc phục
            </span>
          </div>

          {!mistakesList.length ? (
            <Card className="p-8 text-center space-y-2">
              <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
              <div className="text-base font-bold text-ink">
                Chưa có lỗi chính tả nào!
              </div>
              <p className="text-xs text-muted max-w-sm mx-auto">
                Khi bạn làm bài trong Trạm Chép chính tả (Dictation Lab), mọi từ gõ sai sẽ tự động được ghi lại vào đây để bạn dễ dàng ôn luyện.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {mistakesList.map((m) => (
                <Card key={m.term} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-rose-600 dark:text-rose-400">
                        {m.term}
                      </span>
                      <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                        Sai {m.failCount} lần
                      </span>
                    </div>

                    <div className="text-xs text-ink font-medium">
                      {m.meaning}
                    </div>

                    {m.wrongAttempts.length > 0 && (
                      <div className="text-[11px] text-muted">
                        Từng gõ nhầm: <span className="line-through font-mono">{m.wrongAttempts.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(m.term, { accent: 'US' })}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-surface-hover rounded-lg transition-colors cursor-pointer"
                      title="Nghe phát âm chuẩn"
                    >
                      <Volume2 size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveMistake(m.term)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-surface-hover rounded-lg transition-colors cursor-pointer"
                      title="Đã thuộc, xóa khỏi danh sách sai"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* OFFLINE DICTIONARY MODAL */}
      {/* ------------------------------------------------------------- */}
      <DictionaryModal
        isOpen={isDictOpen}
        onClose={() => setIsDictOpen(false)}
        initialQuery={dictInitialWord}
        onSave={(term) => {
          setIsDictOpen(false)
          setWordDraft({ term })
        }}
      />
      {wordDraft && <WordDialog draft={wordDraft} onClose={() => setWordDraft(null)} />}
    </div>
  )
}
