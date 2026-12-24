import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Upload, X } from 'lucide-react'
import { collections } from '../data'
import CollectionCard, { CollectionsBySubject } from '../components/dashboard/CollectionCard'
import { ExercisePicker } from '../components/english/ExercisePicker'
import { Button, Card, PageHeader } from '../components/ui'
import { subjectsOf } from '../utils'
import { matcher } from '../utils/search'

export default function Collections() {
  const [q, setQ] = useState('')
  const [selectedSubject, setSelectedSubject] = useState<string>('all')

  const subjects = useMemo(() => subjectsOf(collections), [])

  // Đếm số lượng theo subject
  const subjectCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const c of collections) {
      map[c.subject] = (map[c.subject] ?? 0) + 1
    }
    return map
  }, [])

  const filteredList = useMemo(() => {
    return collections.filter((c) => {
      const matchQuery = !q.trim() || matcher(q)(`${c.title} ${c.subject} ${c.description}`)
      const matchSubject = selectedSubject === 'all' || c.subject === selectedSubject
      return matchQuery && matchSubject
    })
  }, [q, selectedSubject])

  const totalItems = collections.reduce((acc, c) => acc + c.items.length, 0)

  return (
    <div>
      <PageHeader
        title="Bộ học của tôi"
        subtitle={`Quản lý và ôn luyện ${collections.length} bộ học (${totalItems} câu hỏi / mục kiến thức)`}
        actions={
          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm bộ học…"
                aria-label="Tìm bộ học theo tên, môn, mô tả"
                className="w-full sm:w-60 rounded-xl border border-line bg-card pl-9 pr-8 py-2 text-xs sm:text-sm outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
              />
              {q && (
                <button
                  onClick={() => setQ('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-ink cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <Link to="/import">
              <Button variant="primary" className="py-2 px-3.5 text-xs font-bold shrink-0 cursor-pointer">
                <Upload size={14} /> Tải lên bộ học
              </Button>
            </Link>
          </div>
        }
      />

      {/* Subject Filter Pills */}
      <div className="mb-6">
        <ExercisePicker
          label="Chọn môn"
          items={[{ id: 'all', label: `Tất cả môn (${collections.length})` }, ...subjects.map((s) => ({ id: s, label: `${s} (${subjectCounts[s] ?? 0})` }))]}
          value={selectedSubject}
          onPick={setSelectedSubject}
        />
      </div>

      {/* Collections Grid or Grouped list */}
      {filteredList.length > 0 ? (
        selectedSubject === 'all' && !q ? (
          <CollectionsBySubject list={filteredList} />
        ) : (
          <div>
            <div className="mb-3 text-xs font-medium text-muted">
              Tìm thấy {filteredList.length} bộ học phù hợp:
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredList.map((c) => (
                <CollectionCard key={c.id} c={c} />
              ))}
            </div>
          </div>
        )
      ) : (
        <Card className="p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-muted">
            <Search size={22} />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-ink">Không tìm thấy bộ học nào</h3>
          <p className="mt-1 text-sm text-muted">
            Không có bộ học nào khớp với từ khoá "{q}" hoặc bộ lọc đang chọn.
          </p>
          <div className="mt-4 flex justify-center">
            <Button
              onClick={() => {
                setQ('')
                setSelectedSubject('all')
              }}
            >
              Xoá bộ lọc
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
