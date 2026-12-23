import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BookmarkPlus } from 'lucide-react'
import { selectedWord } from '../../services/english/myWords'
import { splitSentences } from '../../utils/speech'
import type { WordDraft } from './WordDialog'

/** Select an English word anywhere inside to get a "Lưu từ" button; the sentence around it becomes the example. */
export function WordPicker({ onPick, children }: { onPick: (d: WordDraft) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [found, setFound] = useState<(WordDraft & { x: number; y: number }) | null>(null)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const read = () => {
      const sel = window.getSelection()
      const range = sel && !sel.isCollapsed && sel.rangeCount ? sel.getRangeAt(0) : null
      const term = range && box.current?.contains(range.commonAncestorContainer) ? selectedWord(range.toString()) : undefined
      if (!range || !term) return setFound(null)
      const start = range.startContainer.parentElement
      const text = (start?.closest('p, li') ?? start)?.textContent ?? ''
      const example = splitSentences(text).find((s) => s.includes(term))?.replace(/^["“]|["”]$/g, '')
      const r = range.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return setFound(null) // scrolled out of sight
      setFound({
        term,
        example: example && example !== term && example.length <= 400 ? example : undefined,
        x: Math.min(Math.max(r.left + r.width / 2, 60), window.innerWidth - 60),
        // under the selection: phones show their own copy menu above it
        y: Math.min(r.bottom + 10, window.innerHeight - 120),
      })
    }
    // wait until the selection stops growing
    const onSelection = () => {
      clearTimeout(timer)
      timer = setTimeout(read, 250)
    }
    // the button does not move with the page: hide it, and put it back beside the selection when scrolling ends
    const onScroll = () => {
      setFound(null)
      onSelection()
    }
    document.addEventListener('selectionchange', onSelection)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('selectionchange', onSelection)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [])

  return (
    <div ref={box}>
      {children}
      {found && (
        <button
          type="button"
          onPointerDown={(e) => e.preventDefault()} // keeps the selection until the click arrives
          onClick={() => {
            window.getSelection()?.removeAllRanges()
            setFound(null)
            onPick({ term: found.term, example: found.example })
          }}
          style={{ left: found.x, top: found.y }}
          className="fixed z-40 inline-flex min-h-[40px] -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-white shadow-lg dark:text-indigo-950"
        >
          <BookmarkPlus size={16} /> Lưu từ
        </button>
      )}
    </div>
  )
}
