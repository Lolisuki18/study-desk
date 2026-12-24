import { isBundledId, uploadedFirst } from '../../data'
import { useProgress } from '../../features/learning/ProgressContext'
import { isStudied } from '../../services/review/srs'
import { loadSettings, saveSettings } from '../../services/storage/settings'

/** Which deck the new cards of "Học hôm nay" come from first. */
export default function NewFromSelect({ onChange }: { onChange: () => void }) {
  const { get } = useProgress()
  const value = loadSettings().newFrom
  const own = uploadedFirst()
  const decks = own
    .map((c) => ({ c, left: c.items.filter((i) => !isStudied(get(c.id, i.id))).length }))
    .filter(({ c, left }) => left > 0 || c.id === value)
  return (
    <select
      aria-label="Học từ mới của bộ nào trước"
      value={decks.some(({ c }) => c.id === value) ? value : ''}
      onChange={(e) => {
        saveSettings({ ...loadSettings(), newFrom: e.target.value })
        onChange()
      }}
      className="min-h-[44px] w-full min-w-0 cursor-pointer rounded-xl border border-line bg-card px-3 text-sm text-ink outline-none focus:border-primary"
    >
      <option value="">{own.some((c) => !isBundledId(c.id)) ? 'Tự động: bộ bạn tải lên trước' : 'Theo thứ tự có sẵn'}</option>
      {decks.map(({ c, left }) => (
        <option key={c.id} value={c.id}>
          {c.title} ({left > 0 ? `${left} thẻ mới` : 'đã học hết'})
        </option>
      ))}
    </select>
  )
}
