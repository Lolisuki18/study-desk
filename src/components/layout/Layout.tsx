import { Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import {
  BarChart3,
  FileCheck2,
  Flame,
  GraduationCap,
  Languages,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import Pomodoro from './Pomodoro'
import PageSkeleton from '../ui/PageSkeleton'
import ThemeToggle from './ThemeToggle'
import CommandPalette from './CommandPalette'
import ShortcutsModal from './ShortcutsModal'
import ScrollToTop from './ScrollToTop'
import ErrorBoundary from '../ErrorBoundary'
import StorageErrorWatcher from './StorageErrorWatcher'
import { BadgeWatcher } from '../../features/learning/useBadges'
import { ItemEditHost } from '../ui/ItemEditDialog'
import { Modal, ToastProvider } from '../ui'
import telegramQr from '../../assets/telegram-qr.svg'
import { FEEDBACK_TELEGRAM, TELEGRAM_URL } from '../../config'
import { useProgress } from '../../features/learning/ProgressContext'
import { cx } from '../../utils'
import { Keyboard } from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
  badge?: boolean
}

interface NavGroup {
  groupName: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    groupName: 'Học hàng ngày',
    items: [
      { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
      { to: '/today', label: 'Học hôm nay', icon: Sparkles },
      { to: '/review', label: 'Ôn tập SRS', icon: RefreshCw, badge: true },
    ],
  },
  {
    groupName: 'Luyện tập & Thi',
    items: [
      { to: '/english', label: 'IELTS & Tiếng Anh', icon: Languages },
      { to: '/collections', label: 'Bộ học', icon: Library },
      { to: '/flashcards', label: 'Thẻ ghi nhớ', icon: Layers },
      { to: '/quiz', label: 'Trắc nghiệm', icon: ListChecks },
      { to: '/survival', label: 'Sinh tồn 3 mạng', icon: Flame },
      { to: '/exam', label: 'Thi thử', icon: FileCheck2 },
      { to: '/mistakes', label: 'Sổ câu sai', icon: NotebookPen },
      { to: '/import', label: 'Tải lên & Mẫu', icon: Upload },
    ],
  },
  {
    groupName: 'Hệ thống',
    items: [
      { to: '/search', label: 'Tìm kiếm', icon: Search },
      { to: '/statistics', label: 'Thống kê', icon: BarChart3 },
      { to: '/settings', label: 'Cài đặt', icon: Settings },
      { to: '/feedback', label: 'Góp ý', icon: MessageSquareText },
    ],
  },
]

export default function Layout() {
  const { summary, loaded } = useProgress()

  // the number on the icon of the installed app; browsers without it have no setAppBadge
  useEffect(() => {
    if (loaded) navigator.setAppBadge?.(summary.needReview).catch(() => {})
  }, [loaded, summary.needReview])
  const [cmdOpen, setCmdOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [telegramOpen, setTelegramOpen] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('psh.sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('psh.sidebar_collapsed', String(next))
      } catch {}
      return next
    })
  }

  const location = useLocation()
  const navigationType = useNavigationType()

  // a new page opens at its top; going back or forward ("POP") is left to the browser, which returns to the old place
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
    // only when the page changes: an exercise or filter kept in the address must not move the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  useEffect(() => {
    setMobileDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isInput = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      } else if (!isInput && e.key === '?') {
        e.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <ToastProvider>
      <StorageErrorWatcher />
      <BadgeWatcher />
      <ItemEditHost />
      <div className="flex min-h-full flex-col md:flex-row bg-bg text-ink transition-colors duration-150">
        {/* Global Command Palette */}
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

        {/* Global Shortcuts Modal */}
        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        <Modal open={telegramOpen} onClose={() => setTelegramOpen(false)} title="Liên hệ qua Telegram" className="max-w-xs">
          <div className="space-y-4 text-center">
            {/* white behind the code in both themes, or a phone cannot read it */}
            <img src={telegramQr} alt={`Mã QR mở Telegram @${FEEDBACK_TELEGRAM}`} className="mx-auto h-56 w-56 rounded-xl bg-white p-2" />
            <p className="text-sm text-muted">Quét bằng camera điện thoại để nhắn @{FEEDBACK_TELEGRAM}</p>
            <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white dark:text-indigo-950">
              Mở Telegram
            </a>
          </div>
        </Modal>

        {/* Smooth Scroll To Top */}
        <ScrollToTop />

        {/* Top bar on Mobile */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface-low px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] md:hidden print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white dark:text-indigo-950">
              <GraduationCap size={18} />
            </div>
            <span className="font-semibold tracking-tight text-ink">Study Hub</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCmdOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-slate-600 dark:text-muted hover:text-slate-900 dark:hover:text-ink active:scale-95 transition-all cursor-pointer"
              aria-label="Tìm kiếm nhanh"
              title="Tìm kiếm nhanh (Ctrl + K)"
            >
              <Search size={17} />
            </button>
            <Pomodoro compact />
            {/* no due count here: the bottom bar shows it, and a fifth item makes the page wider than a phone */}
            <ThemeToggle className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-slate-600 dark:text-muted hover:text-slate-900 dark:hover:text-ink" />
          </div>
        </header>

        {/* Desktop Sidebar */}
        <aside
          className={cx(
            'sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-line bg-surface-low py-5 md:flex print:hidden transition-all duration-200',
            collapsed ? 'w-20 px-2.5 items-center' : 'w-60 px-4',
          )}
        >
          {/* Brand Header */}
          {collapsed ? (
            <div className="mb-4 flex flex-col items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white dark:text-indigo-950"
                title="Study Hub"
              >
                <GraduationCap size={20} />
              </div>
              <button
                onClick={toggleCollapsed}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-ink cursor-pointer transition-colors"
                title="Mở rộng thanh điều hướng"
                aria-label="Mở rộng thanh điều hướng"
              >
                <PanelLeftOpen size={15} />
              </button>
            </div>
          ) : (
            <div className="mb-4 flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white dark:text-indigo-950">
                  <GraduationCap size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-base font-semibold leading-tight text-ink whitespace-nowrap">Study Hub</div>
                  <div className="text-xs font-medium text-muted whitespace-nowrap">Lưu cục bộ • An toàn</div>
                </div>
              </div>

              <button
                onClick={toggleCollapsed}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-ink transition-colors cursor-pointer"
                title="Thu gọn thanh điều hướng"
                aria-label="Thu gọn thanh điều hướng"
              >
                <PanelLeftClose size={15} />
              </button>
            </div>
          )}

          {/* Quick Search Button */}
          {collapsed ? (
            <button
              onClick={() => setCmdOpen(true)}
              className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-muted hover:border-indigo-400 hover:text-ink cursor-pointer transition-all"
              title="Tìm kiếm nhanh (Ctrl + K)"
              aria-label="Tìm kiếm nhanh"
            >
              <Search size={16} />
            </button>
          ) : (
            <button
              onClick={() => setCmdOpen(true)}
              className="mb-5 flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-card px-3 py-2 text-sm font-medium text-muted transition-colors hover:border-primary/50 hover:text-ink cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Search size={14} className="text-slate-500 dark:text-slate-400" />
                <span className="whitespace-nowrap">Tìm kiếm…</span>
              </div>
              <kbd className="whitespace-nowrap rounded-md border border-line bg-surface-low px-1.5 py-0.5 font-mono text-xs text-muted">
                Ctrl K
              </kbd>
            </button>
          )}

          {/* Navigation Groups */}
          <nav className={cx('flex flex-col gap-4 flex-1 min-h-0 overflow-y-auto pr-1', collapsed && 'items-center')}>
            {navGroups.map((group) => (
              <div key={group.groupName} className={collapsed ? 'w-full flex flex-col items-center' : ''}>
                {!collapsed && (
                  <div className="px-3 mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                    {group.groupName}
                  </div>
                )}
                <div className={cx('flex flex-col gap-1', collapsed && 'items-center w-full')}>
                  {group.items.map(({ to, label, icon: Icon, end, badge }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      title={collapsed ? label : undefined}
                      className={({ isActive }) =>
                        cx(
                          'group relative flex items-center transition-colors duration-[120ms] ease-out',
                          collapsed
                            ? 'h-11 w-11 justify-center rounded-xl'
                            : 'min-h-[44px] gap-3 rounded-xl px-3 py-2 text-[15px] font-semibold',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted hover:bg-surface-hover hover:text-ink',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon size={collapsed ? 19 : 17} strokeWidth={isActive ? 2.3 : 1.9} className={isActive ? 'text-primary' : 'text-muted'} />
                          {!collapsed && <span className="flex-1 truncate">{label}</span>}
                          {badge && summary.needReview > 0 && (
                            collapsed ? (
                              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow-xs">
                                {summary.needReview > 99 ? '99+' : summary.needReview}
                              </span>
                            ) : (
                              <span
                                className={cx(
                                  'rounded-full px-2 py-0.5 text-xs font-bold leading-none transition-colors',
                                  isActive ? 'bg-indigo-600 text-white' : 'bg-rose-500 text-white shadow-2xs',
                                )}
                              >
                                {summary.needReview}
                              </span>
                            )
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar Footer: Pomodoro */}
          <div className="mt-auto pt-3 shrink-0 w-full">
            <Pomodoro compact={collapsed} />
          </div>
          {!collapsed ? (
            <>
              {/* Utility action footer */}
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 dark:border-line/60 pt-2 px-1">
                <div className="flex items-center gap-1">
                  <ThemeToggle className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-ink transition-colors cursor-pointer" />
                  <button
                    onClick={() => setShortcutsOpen(true)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-ink transition-colors cursor-pointer"
                    title="Phím tắt học tập (?)"
                    aria-label="Phím tắt học tập"
                  >
                    <Keyboard size={15} />
                  </button>
                  <button
                    onClick={() => setTelegramOpen(true)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-ink transition-colors cursor-pointer"
                    title="Liên hệ qua Telegram (mã QR)"
                    aria-label="Mở mã QR Telegram"
                  >
                    <Send size={15} />
                  </button>
                </div>
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 select-none">
                  v1.2 · Offline
                </span>
              </div>
            </>
          ) : (
            <div className="mt-2 flex flex-col items-center gap-1.5">
              <ThemeToggle className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line text-slate-600 dark:text-muted hover:text-ink cursor-pointer" />
              <button
                onClick={() => setShortcutsOpen(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line text-slate-600 dark:text-muted hover:text-ink cursor-pointer"
                title="Phím tắt học tập (?)"
                aria-label="Phím tắt học tập"
              >
                <Keyboard size={15} />
              </button>
              <button
                onClick={() => setTelegramOpen(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line text-slate-600 dark:text-muted hover:text-ink cursor-pointer"
                title="Liên hệ qua Telegram (mã QR)"
                aria-label="Mở mã QR Telegram"
              >
                <Send size={15} />
              </button>
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 px-4 pt-4 pb-[calc(var(--bottom-nav-h)+1.25rem)] md:px-8 md:py-8 lg:px-8 md:pb-8">
          <div className="mx-auto max-w-[1160px]">
            {/* a page that crashes shows an error card here; the menu stays usable and another page clears it */}
            <ErrorBoundary resetKey={location.pathname}>
              {loaded ? (
                <Suspense fallback={<PageSkeleton />}>
                  <Outlet />
                </Suspense>
              ) : (
                <p className="text-sm text-slate-500 dark:text-muted">Đang nạp dữ liệu…</p>
              )}
            </ErrorBoundary>
          </div>
        </main>

        {/* Modern Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-stretch justify-around border-t border-line bg-card px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom,0px))] md:hidden print:hidden" aria-label="Điều hướng chính">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cx(
                'flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors active:bg-slate-100 dark:active:bg-slate-800',
                isActive ? 'text-primary' : 'text-slate-500 dark:text-muted hover:text-slate-900 dark:hover:text-ink',
              )
            }
          >
            <LayoutDashboard size={20} strokeWidth={2} />
            <span>Tổng quan</span>
          </NavLink>

          <NavLink
            to="/today"
            className={({ isActive }) =>
              cx(
                'relative flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors active:bg-slate-100 dark:active:bg-slate-800',
                isActive ? 'text-primary' : 'text-slate-500 dark:text-muted hover:text-slate-900 dark:hover:text-ink',
              )
            }
          >
            <Sparkles size={20} strokeWidth={2} />
            <span>Học ngay</span>
            {summary.needReview > 0 && (
              <span className="absolute right-[18%] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {summary.needReview > 99 ? '99+' : summary.needReview}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/collections"
            className={({ isActive }) =>
              cx(
                'flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors active:bg-slate-100 dark:active:bg-slate-800',
                isActive ? 'text-primary' : 'text-slate-500 dark:text-muted hover:text-slate-900 dark:hover:text-ink',
              )
            }
          >
            <Library size={20} strokeWidth={2} />
            <span>Bộ học</span>
          </NavLink>

          <NavLink
            to="/mistakes"
            className={({ isActive }) =>
              cx(
                'flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors active:bg-slate-100 dark:active:bg-slate-800',
                isActive ? 'text-primary' : 'text-slate-500 dark:text-muted hover:text-slate-900 dark:hover:text-ink',
              )
            }
          >
            <NotebookPen size={20} strokeWidth={2} />
            <span>Sổ sai</span>
          </NavLink>

          <button
            onClick={() => setMobileDrawerOpen(true)}
            className={cx(
              'flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors text-slate-500 dark:text-muted hover:text-slate-900 dark:hover:text-ink cursor-pointer',
              mobileDrawerOpen && 'text-primary',
            )}
          >
            <MoreHorizontal size={20} strokeWidth={2} />
            <span>Thêm</span>
          </button>
        </nav>

        {/* Mobile Full Action Sheet / Drawer */}
        {mobileDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/50 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tất cả các mục"
              className="max-h-[85dvh] overflow-y-auto rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-line bg-card p-5 shadow-2xl animate-in slide-in-from-bottom duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 dark:border-line pb-3">
                <div className="flex items-center gap-2">
                  <Menu size={18} className="text-slate-500 dark:text-slate-400" />
                  <span className="font-extrabold text-slate-900 dark:text-ink text-base">Tính năng & Chế độ học</span>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label="Đóng"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Grid of Other Features */}
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                <NavLink
                  to="/english"
                  className="flex items-center gap-3 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 p-3 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors col-span-2"
                >
                  <Languages size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div className="flex items-center justify-between flex-1">
                    <span>Luyện IELTS & Tiếng Anh</span>
                    <span className="rounded-full bg-indigo-600 text-white px-2 py-0.5 text-[9px] font-bold">Mới</span>
                  </div>
                </NavLink>

                <NavLink
                  to="/flashcards"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Layers size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Thẻ ghi nhớ</span>
                </NavLink>

                <NavLink
                  to="/quiz"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ListChecks size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Trắc nghiệm</span>
                </NavLink>

                <NavLink
                  to="/survival"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Flame size={18} className="text-orange-500 shrink-0" />
                  <span>Sinh tồn 3 mạng</span>
                </NavLink>


                <NavLink
                  to="/exam"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <FileCheck2 size={18} className="text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>Thi thử</span>
                </NavLink>

                <NavLink
                  to="/review"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <RefreshCw size={18} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Ôn tập SRS</span>
                </NavLink>

                <NavLink
                  to="/statistics"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <BarChart3 size={18} className="text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Thống kê</span>
                </NavLink>

                <NavLink
                  to="/settings"
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Settings size={18} className="text-slate-600 dark:text-slate-300 shrink-0" />
                  <span>Cài đặt</span>
                </NavLink>

                <button
                  onClick={() => {
                    setMobileDrawerOpen(false)
                    setShortcutsOpen(true)
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 dark:bg-slate-800/40 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-colors col-span-2 cursor-pointer"
                >
                  <Keyboard size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Bảng phím tắt học tập (?)</span>
                </button>
              </div>

              {/* Pomodoro Mobile Container */}
              <div className="pt-2">
                <Pomodoro />
              </div>
            </div>
          </div>
        )}
      </div>
    </ToastProvider>
  )
}
