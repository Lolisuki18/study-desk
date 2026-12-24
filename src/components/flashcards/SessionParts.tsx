import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeftRight, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Clock, Flame, Headphones, HelpCircle, LayoutGrid, List,
  Maximize2, Medal, Minimize2, Palette, PartyPopper, PauseCircle, PenLine, PlayCircle, Repeat, RotateCcw, Shuffle, SlidersHorizontal, Star, Type, Volume1,
  Volume2, VolumeX, X, type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Entry, Grade, ProgressRecord } from '../../types'
import { Button, Card, ProgressBar } from '../ui'
import { cx, dayKey } from '../../utils'
import { useProgress } from '../../features/learning/ProgressContext'
import { useBadges } from '../../features/learning/useBadges'
import { newlyReached, TIERS } from '../../services/badges'
import { dailyActivity, streaks } from '../../services/stats'
import { loadSettings } from '../../services/storage/settings'
import { toggleZen, useZen } from '../../utils/zen'
import { speakEnglish } from '../../utils/speech'
import { isLeech } from '../../services/review/srs'
import type { CardTheme } from './ContinuousFeedView'
import { FILTERS, GRADES, HOTKEY_LEARNED, getHotkeyUse, type Filter } from './sessionHelpers'

const ZOOM_LABEL: Record<string, string> = { normal: 'vừa', large: 'lớn', xl: 'rất lớn' }
const OPTION = 'flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors'

/** One short row; every other option sits under "Tuỳ chọn" with its name, so the card stays high on a phone screen. */
export function SessionToolbar({
  mode, filter, onFilter, shuffled, onShuffle, inverted, onInvert, learn, onToggleLearn, autoPlay, onToggleAutoPlay,
  isVocab, autoPronounce, onToggleAutoPronounce, spellingMode, onToggleSpellingMode, onToggleViewMode,
  onThemeSettings, onSpeak, reading, onCardGrid, fontZoom, onCycleFontZoom, onCram, sound, onToggleSound, onHelp, position,
}: {
  mode: 'study' | 'review'
  filter: Filter
  onFilter: (f: Filter) => void
  shuffled: boolean
  onShuffle: () => void
  inverted: boolean
  onInvert: () => void
  learn: boolean
  onToggleLearn: () => void
  autoPlay: boolean
  onToggleAutoPlay: () => void
  isVocab: boolean
  autoPronounce: boolean
  onToggleAutoPronounce: () => void
  spellingMode: boolean
  onToggleSpellingMode: () => void
  onToggleViewMode: () => void
  onThemeSettings: () => void
  onSpeak: () => void
  reading: boolean
  onCardGrid: () => void
  fontZoom: string
  onCycleFontZoom: () => void
  onCram: () => void
  sound: boolean
  onToggleSound: () => void
  onHelp: () => void
  position: string
}) {
  const zenMode = useZen()
  const [open, setOpen] = useState(false)

  /** a switch: the panel stays open, so several can be changed */
  const toggle = (label: string, Icon: LucideIcon, active: boolean, onClick: () => void, title?: string) => (
    <button type="button" aria-pressed={active} title={title} onClick={onClick} className={cx(OPTION, active ? 'bg-primary text-white dark:text-indigo-950' : 'bg-surface-low text-ink hover:bg-surface-hover')}>
      <Icon size={16} className="shrink-0" /> {label}
    </button>
  )
  /** opens something else: the panel gets out of the way */
  const action = (label: string, Icon: LucideIcon, onClick: () => void, title?: string) => (
    <button
      type="button"
      title={title}
      onClick={() => {
        setOpen(false)
        onClick()
      }}
      className={cx(OPTION, 'bg-surface-low text-ink hover:bg-surface-hover')}
    >
      <Icon size={16} className="shrink-0" /> {label}
    </button>
  )

  return (
    <div className="mb-3 rounded-2xl border border-line bg-card px-3 py-2 shadow-xs">
      <div className="flex items-center gap-2">
        {mode === 'study' && (
          <select
            value={filter}
            onChange={(e) => onFilter(e.target.value as Filter)}
            className="h-10 min-w-0 max-w-56 flex-1 cursor-pointer rounded-xl bg-surface-low px-2.5 text-sm font-semibold text-ink outline-none hover:bg-surface-hover"
            aria-label="Lọc theo trạng thái"
          >
            {FILTERS.map((f) => (
              <option key={f.v} value={f.v}>
                {f.label}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          onClick={onSpeak}
          className={cx('inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl', reading ? 'animate-pulse bg-primary text-white dark:text-indigo-950' : 'text-muted hover:bg-surface-hover hover:text-ink')}
          title={reading ? 'Dừng đọc' : 'Đọc to nội dung thẻ (phím S)'}
          aria-label={reading ? 'Dừng đọc' : 'Đọc to nội dung thẻ'}
        >
          <Volume1 size={18} />
        </button>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={cx('inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold', open ? 'bg-primary/10 text-primary' : 'text-ink hover:bg-surface-hover')}
        >
          <SlidersHorizontal size={16} /> Tuỳ chọn
        </button>
        <span className="ml-auto shrink-0 font-mono text-xs font-bold tabular-nums text-muted">{position}</span>
      </div>

      {open && (
        <div className="mt-2 space-y-3 border-t border-line pt-3">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-muted">Cách học</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {toggle('Học đến khi thuộc', Repeat, learn, onToggleLearn, 'Lặp lại thẻ sai đến khi nhớ mới hoàn thành phiên')}
              {mode === 'study' && toggle('Trộn thẻ', Shuffle, shuffled, onShuffle)}
              {mode === 'study' && toggle('Đảo mặt', ArrowLeftRight, inverted, onInvert, 'Đảo mặt trước / sau (phím F)')}
              {toggle('Tự động phát', autoPlay ? PauseCircle : PlayCircle, autoPlay, onToggleAutoPlay, 'Tự động lật và chuyển câu sau 4 giây')}
              {isVocab && toggle('Tự phát âm', Headphones, autoPronounce, onToggleAutoPronounce, 'Tự động phát âm tiếng Anh khi chuyển sang thẻ mới')}
              {isVocab && toggle('Gõ chính tả', PenLine, spellingMode, onToggleSpellingMode, 'Luyện gõ từ vựng / Chép chính tả (Dictation)')}
            </div>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-muted">Xem và hiển thị</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {action('Lướt nhanh', BookOpen, onCram, 'Chế độ lướt nhanh siêu tốc (Cram Mode)')}
              {action('Cuộn liên tục', List, onToggleViewMode, 'Xem các thẻ thành một danh sách dài')}
              {action('Danh sách thẻ', LayoutGrid, onCardGrid, 'Xem bảng danh sách thẻ trong phiên')}
              {action(zenMode ? 'Thoát tập trung' : 'Tập trung', zenMode ? Minimize2 : Maximize2, toggleZen, 'Ẩn mọi thứ ngoài thẻ (phím Z)')}
              {action('Màu và kiểu chữ', Palette, onThemeSettings, 'Giao diện nền thẻ & kiểu chữ')}
              {toggle(`Cỡ chữ: ${ZOOM_LABEL[fontZoom] ?? fontZoom}`, Type, false, onCycleFontZoom)}
              {toggle('Âm thanh', sound ? Volume2 : VolumeX, sound, onToggleSound, sound ? 'Tắt âm thanh' : 'Bật âm thanh')}
              {action('Phím tắt', HelpCircle, onHelp, 'Phím tắt (?)')}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** End of a session: how it went, where today stands, badges just earned and what to do next. */
export function SessionDone({ toolbar, total, repeats, known, again, badgesBefore, onRestart }: {
  toolbar: ReactNode
  total: number
  repeats: number
  /** grades given in this session, repeats included */
  known: number
  again: number
  badgesBefore: Record<string, number> | null
  onRestart: () => void
}) {
  const { activity, summary } = useProgress()
  const days = useMemo(() => dailyActivity(activity), [activity])
  const today = days.get(dayKey(new Date()))?.items.size ?? 0
  const goal = loadSettings().dailyGoal
  const fresh = newlyReached(useBadges(), badgesBefore)
  const title = again === 0 ? 'Hoàn thành xuất sắc!' : known >= again * 3 ? 'Làm tốt lắm!' : 'Xong một phiên khó!'
  const tiles = [
    { label: 'Lượt nhớ', value: known },
    { label: 'Lượt quên', value: again },
    { label: 'Mục tiêu hôm nay', value: `${today}/${goal}` },
    { label: 'Chuỗi ngày học', value: streaks(days.keys()).current },
  ]
  return (
    <div className="mx-auto w-full max-w-2xl py-4">
      {toolbar}
      <Card className="p-6 sm:p-10 text-center animate-in zoom-in-95 duration-200">
        <PartyPopper size={48} className="mx-auto text-amber-500" />
        <h2 className="mt-4 text-2xl font-extrabold text-ink">{title}</h2>
        <p className="mt-2 text-sm text-muted max-w-md mx-auto leading-relaxed">
          Bạn đã hoàn thành toàn bộ {total} thẻ trong phiên học
          {repeats > 0 ? `, trong đó có ${repeats} lượt ôn lặp lại để ghi nhớ chắc chắn.` : again > 0 ? '. Các thẻ đã quên sẽ có trong phần ôn tập.' : ', không trả lời sai thẻ nào.'}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.label} className="flex flex-col-reverse rounded-xl bg-surface-low px-2 py-3">
              <dt className="text-xs text-muted">{t.label}</dt>
              <dd className="text-xl font-bold tabular-nums text-ink">{t.value}</dd>
            </div>
          ))}
        </dl>
        {today >= goal && <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">Bạn đã đạt mục tiêu hôm nay.</p>}
        {fresh.map((b) => (
          <p key={b.id} className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
            <Medal size={16} /> Huy hiệu mới: {b.title} ({TIERS[b.tier]})
          </p>
        ))}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            onClick={onRestart}
            className="py-2.5 px-5"
          >
            <RotateCcw size={15} /> Học lại bộ thẻ này
          </Button>
          {summary.needReview > 0 && (
            <Link to="/">
              <Button className="py-2.5 px-6">Về Tổng quan</Button>
            </Link>
          )}
          <Link to={summary.needReview > 0 ? '/review' : '/'}>
            <Button variant="primary" className="py-2.5 px-6">
              {summary.needReview > 0 ? `Ôn tiếp ${summary.needReview} thẻ` : 'Về Tổng quan'}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  )
}

export function SessionHud({ known, again, streak, idx, total }: { known: number; again: number; streak: number; idx: number; total: number }) {
  return (
    <>
    {/* Live Session HUD; on a phone the counts sit in CardMeta */}
    <div className="mb-2.5 hidden sm:flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-card px-3.5 py-2 text-[13px] font-medium">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400" title="Số thẻ đã đánh giá thuộc trong phiên này">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
          <span>{known} Thuộc</span>
        </div>
        <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400" title="Số thẻ cần ôn lại trong phiên này">
          <span className="flex h-2 w-2 rounded-full bg-rose-500" />
          <span>{again} Cần ôn</span>
        </div>
        <div className="flex items-center gap-1.5 text-muted" title="Số thẻ còn lại trong cọc">
          <span className="flex h-2 w-2 rounded-full bg-slate-400" />
          <span>{Math.max(0, total - idx)} Còn lại</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {streak > 1 && (
          <div className="flex items-center gap-1 text-amber-500 font-bold animate-in fade-in">
            <Flame size={14} className="fill-amber-500" />
            <span>Chuỗi {streak}</span>
          </div>
        )}
        <div className="flex items-center gap-1 text-muted font-mono text-[11px]" title="Ước tính thời gian học còn lại">
          <Clock size={12} />
          <span>~{Math.max(1, Math.ceil((total - idx) * 0.15))} phút</span>
        </div>
      </div>
    </div>

    {/* Thanh tiến độ */}
    <div className="mb-3 px-1">
      <ProgressBar value={((idx + 1) / total) * 100} className="h-2" />
    </div>
    </>
  )
}

/** `oneDeck`: every card is from the same deck, whose name the page already shows; a phone screen has no room to repeat it. */
export function CardMeta({ known, again, cur, oneDeck, isRepeat, p, starred, onToggleStar, onToggleBookmark }: { known: number; again: number; cur: Entry; oneDeck: boolean; isRepeat: boolean; p: ProgressRecord | undefined; starred: boolean; onToggleStar: () => void; onToggleBookmark: () => void }) {
  const statusLabel = p?.status === 'known' ? 'Đã thuộc' : p?.status === 'unknown' ? 'Chưa nhớ' : 'Mới'
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-1 text-xs text-muted">
      <span className={cx('min-w-0 basis-full truncate font-bold text-ink sm:block sm:flex-1 sm:basis-auto sm:pr-2', oneDeck && 'hidden')}>{cur.collection.title}</span>
      <span className="flex items-center gap-2.5 text-[13px] font-semibold sm:hidden">
        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><Check size={14} aria-hidden="true" /> {known}<span className="sr-only"> Thuộc</span></span>
        <span className="flex items-center gap-1 text-rose-700 dark:text-rose-400"><RotateCcw size={13} aria-hidden="true" /> {again}<span className="sr-only"> Cần ôn</span></span>
      </span>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        {isRepeat && <span className="rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-2.5 py-0.5 font-bold text-rose-700 dark:text-rose-400">Ôn lại</span>}
        {isLeech(p) && (
          <span
            className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            title={`Bạn đã sai thẻ này ${p!.incorrect} lần. Thử đặt một mẹo nhớ riêng bằng nút Thêm ghi chú.`}
          >
            Ngoan cố ({p!.incorrect} lần sai)
          </span>
        )}
        {p && p.level > 0 && (
          <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 px-2.5 py-0.5 font-bold text-indigo-700 dark:text-indigo-300">
            Hộp {p.level}/5
          </span>
        )}
        <span
          className={cx(
            'rounded-full px-2.5 py-0.5 font-bold border',
            p?.status === 'known' && 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300',
            p?.status === 'unknown' && 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300',
            p?.status !== 'known' && p?.status !== 'unknown' && 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300',
          )}
        >
          {statusLabel}
        </span>
        <button
          onClick={onToggleStar}
          className={cx(
            'inline-flex h-9 items-center justify-center gap-1 rounded-full px-3 font-bold transition-colors cursor-pointer border sm:h-auto sm:px-2.5 sm:py-0.5',
            starred
              ? 'bg-amber-500 border-amber-600 text-amber-950'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-100',
          )}
          title="Đánh dấu sao câu hỏi trọng tâm (Ôn tủ)"
        >
          <Star size={13} className={cx(starred && 'fill-white')} />
          <span className="hidden sm:inline">{starred ? 'Đã gắn sao' : 'Gắn sao'}</span>
        </button>
        <button
          onClick={onToggleBookmark}
          className={cx(
            'inline-flex h-9 items-center justify-center gap-1 rounded-full px-3 font-bold transition-colors cursor-pointer border sm:h-auto sm:px-2.5 sm:py-0.5',
            p?.review
              ? 'bg-rose-500 border-rose-600 text-white'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 hover:bg-rose-100',
          )}
          title="Đánh dấu cần ôn lại (phím R)"
        >
          <Bookmark size={13} className={cx(p?.review && 'fill-white')} /> <span className="hidden sm:inline">{p?.review ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
        </button>
      </div>
    </div>
  )
}

export function StackLayers({ remaining, cardTheme }: { remaining: number; cardTheme: CardTheme }) {
  return (
    <>
    {/* Layer 3 (farthest behind) */}
    {remaining > 3 && (
      <div
        className={cx(
          'absolute inset-x-6 -top-4 h-full rounded-3xl border opacity-30 shadow-xs pointer-events-none transition-all duration-300 transform scale-[0.96]',
          cardTheme === 'paper'
            ? 'bg-[#ede5d5] dark:bg-[#151413] border-[#ded3be] dark:border-[#242220]'
            : cardTheme === 'midnight'
            ? 'bg-[#02050b] border-slate-900'
            : 'bg-slate-200/60 dark:bg-slate-800/40 border-slate-300/40 dark:border-slate-700/40'
        )}
      />
    )}

    {/* Layer 2 (middle behind) */}
    {remaining > 2 && (
      <div
        className={cx(
          'absolute inset-x-4 -top-2.5 h-full rounded-3xl border opacity-55 shadow-xs pointer-events-none transition-all duration-300 transform scale-[0.98]',
          cardTheme === 'paper'
            ? 'bg-[#f4edd0] dark:bg-[#181715] border-[#e2d7c4] dark:border-[#2a2825]'
            : cardTheme === 'midnight'
            ? 'bg-[#050914] border-slate-800'
            : 'bg-slate-100/80 dark:bg-slate-800/60 border-slate-300/60 dark:border-slate-700/60'
        )}
      />
    )}

    {/* Layer 1 (immediately behind) */}
    {remaining > 1 && (
      <div
        className={cx(
          'absolute inset-x-2 -top-1 h-full rounded-3xl border opacity-80 shadow-sm pointer-events-none transition-all duration-300',
          cardTheme === 'paper'
            ? 'bg-[#f9f4ea] dark:bg-[#1a1917] border-[#e7dece] dark:border-[#2e2c28]'
            : cardTheme === 'midnight'
            ? 'bg-[#080d1a] border-slate-800'
            : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
        )}
      />
    )}
    </>
  )
}

export function DragStamps({ dragOffset }: { dragOffset: { x: number; y: number } }) {
  return (
    <>
    {/* Dynamic Drag Stamp Indicators */}
    {dragOffset.x > 45 && (
      <div
        style={{ opacity: Math.min(1, (dragOffset.x - 45) / 55) }}
        className="absolute top-5 left-5 z-40 rounded-2xl border-4 border-emerald-500 bg-emerald-500/25 px-4 py-1.5 text-lg font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 shadow-lg -rotate-12 pointer-events-none"
      >
        ĐÃ THUỘC ✓
      </div>
    )}
    {dragOffset.x < -45 && (
      <div
        style={{ opacity: Math.min(1, (-dragOffset.x - 45) / 55) }}
        className="absolute top-5 right-5 z-40 rounded-2xl border-4 border-rose-500 bg-rose-500/25 px-4 py-1.5 text-lg font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 shadow-lg rotate-12 pointer-events-none"
      >
        CẦN ÔN ✗
      </div>
    )}
    {dragOffset.y < -45 && Math.abs(dragOffset.x) < 45 && (
      <div
        style={{ opacity: Math.min(1, (-dragOffset.y - 45) / 45) }}
        className="absolute top-5 inset-x-0 mx-auto w-fit z-40 rounded-2xl border-4 border-sky-500 bg-sky-500/25 px-4 py-1.5 text-lg font-black uppercase tracking-wider text-sky-600 dark:text-sky-400 shadow-lg pointer-events-none"
      >
        RẤT DỄ
      </div>
    )}
    </>
  )
}

export function SpellingTray({ term, value, status, onChange, onCheck }: { term: string; value: string; status: 'idle' | 'correct' | 'incorrect'; onChange: (v: string) => void; onCheck: () => void }) {
  return (
    <div
      className="mt-3.5 rounded-2xl border border-indigo-200 dark:border-indigo-900/80 bg-white dark:bg-card p-3.5 sm:p-4 shadow-sm animate-in fade-in slide-in-from-bottom-2"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <PenLine size={14} />
          <span>Luyện gõ từ vựng (Dictation)</span>
        </span>
        <button
          type="button"
          onClick={() => speakEnglish(term, { accent: 'US' })}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-muted hover:text-indigo-600 transition-colors cursor-pointer"
        >
          <Volume2 size={13} />
          <span>Nghe phát âm</span>
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onCheck()
            }
          }}
          placeholder="Gõ từ tiếng Anh bạn nghe được hoặc muốn trả lời…"
          className={cx(
            'flex-1 rounded-xl border px-3.5 py-2 text-sm font-semibold outline-none transition-colors shadow-2xs',
            status === 'correct' && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100',
            status === 'incorrect' && 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100',
            status === 'idle' && 'border-line bg-slate-50 dark:bg-slate-800/60 focus:border-indigo-500'
          )}
        />
        <button
          type="button"
          onClick={onCheck}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          Kiểm tra
        </button>
      </div>

      {status === 'correct' && (
        <p className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 animate-in fade-in">
          <Check size={14} strokeWidth={3} /> Chính xác! Đang mở mặt sau thẻ…
        </p>
      )}
      {status === 'incorrect' && (
        <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-400 flex items-center gap-1 animate-in fade-in">
          <X size={14} strokeWidth={2.5} /> Chưa đúng chính tả. Hãy thử lại hoặc lật thẻ để xem từ chuẩn!
        </p>
      )}
    </div>
  )
}

export function ActionDock({ idx, total, go, grade }: { idx: number; total: number; go: (d: number) => void; grade: (g: Grade) => void }) {
  return (
    <div className="sticky bottom-[calc(var(--bottom-nav-h)+0.5rem)] z-20 mt-3.5 flex items-center gap-2 rounded-2xl border border-line bg-card p-2 shadow-lg md:bottom-3">
      <button
        onClick={() => go(-1)}
        disabled={idx === 0}
        aria-label="Thẻ trước"
        className="inline-flex h-12 items-center justify-center gap-1 rounded-xl bg-surface-low px-3 text-sm font-semibold text-ink transition hover:bg-surface-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 sm:px-4 cursor-pointer"
      >
        <ChevronLeft size={18} /> <span className="hidden sm:inline">Trước</span>
      </button>

      {/* 4 mức tự tin */}
      <div className="grid flex-1 grid-cols-4 gap-1.5 sm:gap-2">
        {GRADES.map(({ g, label, hint, k, cls, icon: Icon }) => (
          <button
            key={g}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              grade(g)
            }}
            title={`${hint} (phím ${k})`}
            className={cx(
              'inline-flex h-14 items-center justify-center gap-1 rounded-xl px-1 text-[15px] font-semibold transition active:scale-95 sm:gap-1.5 cursor-pointer select-none',
              cls,
            )}
          >
            {Icon && <Icon size={16} strokeWidth={2.75} className="hidden sm:block" />}
            <span>{label}</span>
            <kbd className="hidden rounded bg-black/10 dark:bg-white/15 px-1.5 font-mono text-[10px] md:inline">{k}</kbd>
          </button>
        ))}
      </div>

      <button
        onClick={() => go(1)}
        disabled={idx >= total - 1}
        aria-label="Thẻ sau"
        className="inline-flex h-12 items-center justify-center gap-1 rounded-xl bg-surface-low px-3 text-sm font-semibold text-ink transition hover:bg-surface-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 sm:px-4 cursor-pointer"
      >
        <span className="hidden sm:inline">Sau</span> <ChevronRight size={18} />
      </button>
    </div>
  )
}

export function HotkeysBar() {
  // a learner who already grades with the keys needs one quiet line, not the whole legend
  const [full, setFull] = useState(() => getHotkeyUse() < HOTKEY_LEARNED)
  if (!full)
    return (
      <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-muted">
        <span>
          Phím tắt: nhấn <kbd className="rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">?</kbd> để xem tất cả
        </span>
        <button type="button" onClick={() => setFull(true)} className="cursor-pointer font-semibold text-primary hover:underline">
          Hiện đầy đủ
        </button>
      </div>
    )
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-muted">
      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        Space
      </span>
      <span>Lật mặt</span>
      <span className="text-slate-300 dark:text-slate-700">·</span>

      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        1 Quên
      </span>
      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        2 Khó
      </span>
      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        3 Được
      </span>
      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        4 Dễ
      </span>
      <span className="text-slate-300 dark:text-slate-700">·</span>

      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        ← →
      </span>
      <span>Trước/Sau</span>
      <span className="text-slate-300 dark:text-slate-700">·</span>

      <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-hover px-1.5 py-0.5 font-mono font-medium text-ink">
        S
      </span>
      <span>Đọc to</span>
    </div>
  )
}
