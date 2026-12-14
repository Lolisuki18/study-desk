import { useMemo, useState } from 'react'
import { CalendarDays, Target, PartyPopper, X } from 'lucide-react'
import { collections, progressKey } from '../../data'
import { useProgress } from '../../features/learning/ProgressContext'
import { buildExamPlan } from '../../services/examPlan'
import { loadSettings, saveSettings } from '../../services/storage/settings'
import { dayKey } from '../../utils'
import { Card, ProgressBar } from '../ui'

const QUICK = [
  { label: '+1 tuần', days: 7 },
  { label: '+2 tuần', days: 14 },
  { label: '+1 tháng', days: 30 },
]
const addDaysKey = (n: number) => dayKey(new Date(Date.now() + n * 86_400_000))
/** "dd/mm/yyyy · còn N ngày" (the native date field follows the browser locale, so show it in Vietnamese order too). */
function describeDate(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  const left = Math.round((new Date(y, m - 1, d).getTime() - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime()) / 86_400_000)
  const when = left > 0 ? `còn ${left} ngày` : left === 0 ? 'hôm nay' : 'đã qua'
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y} · ${when}`
}

/** Study plan towards the exam date of each subject: how many items to learn per day and today's progress. */
export default function ExamPlan() {
  const { progress, activity } = useProgress()
  const [dates, setDates] = useState(() => loadSettings().examDates)
  const [editing, setEditing] = useState(false)
  const subjects = useMemo(() => [...new Set(collections.map((c) => c.subject))].sort(), [])

  const setDate = (subject: string, value: string) => {
    const next = { ...dates }
    if (value) next[subject] = value
    else delete next[subject]
    setDates(next)
    saveSettings({ ...loadSettings(), examDates: next })
  }

  const todayKey = dayKey(new Date())
  const rows = useMemo(() => {
    const doneToday = new Set(activity.filter((a) => dayKey(a.ts) === todayKey).map((a) => `${a.collectionId}::${a.itemId}`))
    return buildExamPlan({ collections, examDates: dates, progress: (c, i) => progress.get(progressKey(c, i)), doneToday })
  }, [dates, progress, activity, todayKey])

  return (
    <section>
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-ink">
          <Target size={18} className="text-indigo-600 dark:text-indigo-400" /> Kế hoạch ngày thi
        </h2>
        {(rows.length > 0 || editing) && (
        <button
          onClick={() => setEditing((e) => !e)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
        >
          <CalendarDays size={14} /> {editing ? 'Xong' : 'Sửa ngày thi'}
        </button>
        )}
      </div>

      {!rows.length && !editing && (
        <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="min-w-0 flex-1 text-xs text-slate-500 dark:text-muted">
            Chưa đặt ngày thi. Đặt ngày để app tính mỗi ngày cần học bao nhiêu câu và ưu tiên môn thi sớm nhất.
          </p>
          <button
            onClick={() => setEditing(true)}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-indigo-700 active:scale-95 cursor-pointer"
          >
            Đặt ngày thi
          </button>
        </Card>
      )}

      {editing && (
        <Card className="mb-4 p-5">
          <p className="mb-3 text-xs text-slate-500 dark:text-muted">Chọn ngày thi của từng môn để hệ thống tự tính số câu cần học mỗi ngày.</p>
          <div className="space-y-3">
            {subjects.map((s) => (
              <div key={s} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line/60 pb-3 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-slate-700 dark:text-slate-200">{s}</div>
                  <div className="text-[11px] text-slate-500 dark:text-muted">{dates[s] ? describeDate(dates[s]) : 'Chưa đặt'}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => setDate(s, addDaysKey(q.days))}
                      className="rounded-lg border border-line px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-muted transition-colors hover:border-indigo-400 hover:text-indigo-600 cursor-pointer"
                    >
                      {q.label}
                    </button>
                  ))}
                  <input
                    type="date"
                    value={dates[s] ?? ''}
                    min={dayKey(new Date())}
                    onChange={(e) => setDate(s, e.target.value)}
                    aria-label={`Ngày thi môn ${s}`}
                    className="rounded-xl border border-slate-200 dark:border-line bg-card px-2 py-1 text-xs text-ink outline-none focus:border-indigo-500 cursor-pointer"
                  />
                  {dates[s] && (
                    <button onClick={() => setDate(s, '')} className="text-slate-400 hover:text-rose-600 cursor-pointer" title="Xoá ngày thi" aria-label={`Xoá ngày thi môn ${s}`}>
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {rows.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {rows.map((r) => {
            const left = r.left
            const over = r.daysLeft < 0
            return (
              <Card key={r.subject} className="p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0 truncate font-bold text-slate-900 dark:text-white text-sm">{r.subject}</div>
                  <div className={`shrink-0 text-xs font-bold ${r.daysLeft <= 3 && !over ? 'text-rose-600' : 'text-slate-500 dark:text-muted'}`}>
                    {over ? 'Đã qua ngày thi' : r.daysLeft === 0 ? 'Thi hôm nay' : `Còn ${r.daysLeft} ngày`}
                  </div>
                </div>
                {over ? (
                  <p className="mt-2 text-xs text-muted">Hãy đặt lại ngày thi mới nếu cần.</p>
                ) : (
                  <>
                    <div className="mt-2.5 text-xs text-slate-600 dark:text-muted">
                      {left > 0 ? (
                        <>
                          Hôm nay cần học thêm <b className="text-sm font-black text-indigo-600 dark:text-indigo-400">{left}</b> câu.
                        </>
                      ) : (
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Đã đủ chỉ tiêu hôm nay <PartyPopper size={15} className="ml-1 inline" /></span>
                      )}
                    </div>
                    <ProgressBar value={r.perDay ? (r.doneToday / r.perDay) * 100 : 100} className="mt-2 h-2" />
                    <div className="mt-2 flex justify-between text-[11px] text-slate-500 dark:text-muted font-medium">
                      <span>
                        Chỉ tiêu {r.perDay}/ngày · đã làm {r.doneToday}
                      </span>
                      <span>
                        Chưa thuộc {r.notMastered}/{r.total}
                        {r.due > 0 ? ` · ${r.due} cần ôn` : ''}
                      </span>
                    </div>
                  </>
                )}
              </Card>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}
