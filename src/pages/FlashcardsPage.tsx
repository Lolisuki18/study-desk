import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { entriesFor, getCollection } from '../data'
import CollectionPicker from '../components/dashboard/CollectionPicker'
import FlashcardSession from '../components/flashcards/FlashcardSession'
import { Empty, PageHeader } from '../components/ui'

export default function FlashcardsPage() {
  const { id } = useParams()
  const entries = useMemo(() => (id ? entriesFor(id) : []), [id])
  if (!id)
    return (
      <div>
        <PageHeader title="Chọn bộ Thẻ ghi nhớ" subtitle="Chọn bộ thẻ trước khi vào phiên lật thẻ" />
        <CollectionPicker base="/flashcards" />
      </div>
    )
  return (
    <div className="mx-auto max-w-3xl">
      {/* one row on a phone, so the card stays high */}
      <div className="flex items-start sm:block">
        <Link to="/flashcards" className="inline-flex shrink-0 items-center gap-1 text-sm text-muted hover:text-ink max-sm:-my-1.5 max-sm:-ml-3 max-sm:p-[13px] sm:mb-3">
          <ArrowLeft size={14} /> <span className="max-sm:sr-only">Chọn bộ khác</span>
        </Link>
        <PageHeader title={id === 'all' ? 'Thẻ ghi nhớ · Tất cả' : getCollection(id)?.title ?? 'Thẻ ghi nhớ'} />
      </div>
      {entries.length ? <FlashcardSession key={id} entries={entries} resumeKey={id} /> : <Empty>Không tìm thấy bộ học.</Empty>}
    </div>
  )
}
