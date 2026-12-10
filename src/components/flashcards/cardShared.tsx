import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import type { Item } from '../../types'

/** badge colour per option letter */
export const KEY_TONE: Record<string, string> = {
  A: 'bg-sky-100 text-sky-700',
  B: 'bg-violet-100 text-violet-700',
  C: 'bg-amber-100 text-amber-700',
  D: 'bg-teal-100 text-teal-700',
  E: 'bg-rose-100 text-rose-700',
}

export const Label = ({ children }: { children: ReactNode }) => (
  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
    {children}
  </div>
)

export function Enrichment({ item }: { item: Item }) {
  if (!item.enrichment) return null
  return (
    <div className="mt-3 rounded-2xl bg-indigo-50/60 p-4 text-sm text-slate-800">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
        <Sparkles size={14} />
        <span>{item.enrichment.confidence === 'uncertain' ? 'Bổ sung (tham khảo)' : 'Bối cảnh lịch sử / Kiến thức mở rộng'}</span>
      </div>
      <p className="leading-relaxed text-[14.5px] text-slate-700">{item.enrichment.text}</p>
      {item.enrichment.reference && (
        <p className="mt-2 text-xs italic text-slate-500">Nguồn: {item.enrichment.reference}</p>
      )}
    </div>
  )
}
