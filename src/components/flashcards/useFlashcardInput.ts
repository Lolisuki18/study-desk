import { bumpHotkeyUse } from './sessionHelpers'
import { useEffect, useRef, useState } from 'react'
import type { Entry, Grade } from '../../types'
import { exitZen, isZenMode, toggleZen } from '../../utils/zen'

/** Drag the card: right = known, left = again, up = easy, a tap flips it. */
export function useCardDrag(grade: (g: Grade) => void, handleFlip: () => void) {
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<{ x: number; y: number; onControl: boolean } | null>(null)
  const swipedRef = useRef(false)

  const handlePointerDown = (e: React.PointerEvent) => {
    swipedRef.current = false
    if (window.getSelection()?.toString()) return
    const target = e.target as HTMLElement | null
    if (target?.closest('a, input, textarea, select, [data-no-drag]')) return

    // a swipe may start on an answer option (they fill half the card); a tap there belongs to the option
    dragStartRef.current = { x: e.clientX, y: e.clientY, onControl: !!target?.closest('button, mark, [role="toolbar"]') }
    setIsDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current || !isDragging) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setDragOffset({ x: dx, y: dy })
  }

  /** The browser took the gesture over (the finger is scrolling the page): neither a tap nor a swipe. */
  const handlePointerCancel = () => {
    dragStartRef.current = null
    setIsDragging(false)
    setDragOffset({ x: 0, y: 0 })
  }

  const handlePointerUp = () => {
    if (!dragStartRef.current) return
    const dx = dragOffset.x
    const dy = dragOffset.y
    const { onControl } = dragStartRef.current
    handlePointerCancel()
    swipedRef.current = Math.abs(dx) >= 8 || Math.abs(dy) >= 8

    if (dx > 100) {
      grade('good')
    } else if (dx < -100) {
      grade('again')
    } else if (dy < -90) {
      grade('easy')
    } else if (!swipedRef.current && !onControl) {
      handleFlip()
    }
  }

  /** A mouse still sends a click after a swipe that began on a button: it must not pick an answer on the next card. */
  const handleClickCapture = (e: React.MouseEvent) => {
    if (swipedRef.current) e.stopPropagation()
    swipedRef.current = false
  }

  return { dragOffset, isDragging, handlePointerDown, handlePointerMove, handlePointerUp, handlePointerCancel, handleClickCapture }
}

interface HotkeyArgs {
  done: boolean
  showCram: boolean
  flipped: boolean
  cur: Entry | undefined
  picks: Record<string, string>
  pickKey: string
  go: (d: number) => void
  grade: (g: Grade) => void
  handleFlip: () => void
  handleToggleBookmark: () => void
  handleSpeak: () => void
  pick: (key: string) => void
  setInverted: (f: (v: boolean) => boolean) => void
  setShowHelp: (f: (v: boolean) => boolean) => void
  undo: () => void
}

/** Keyboard shortcuts of the flashcard session (see the "Phím tắt" dialog). */
export function useFlashcardHotkeys({
  done, showCram, flipped, cur, picks, pickKey, go, grade, handleFlip, handleToggleBookmark, handleSpeak, pick, setInverted, setShowHelp, undo,
}: HotkeyArgs) {
  const undoRef = useRef(undo)
  undoRef.current = undo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // while the Cram list is on screen the hidden card must not react (it would silently record answers)
      if (showCram || (e.target as HTMLElement | null)?.closest?.('input,textarea,select')) return
      // same for the card behind an open dialog; only "?" still closes the shortcuts dialog
      if (e.key !== '?' && document.querySelector('[role="dialog"]')) return

      // also on the closing screen: the last card can be graded by mistake too
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undoRef.current()
        return
      }
      if (done) return

      if (e.key === 'ArrowRight') {
        e.preventDefault()
        go(1)
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(-1)
        return
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        handleFlip()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const key = e.key
      const isNum1to4 = /^[1-4]$/.test(key) || /^Numpad[1-4]$/.test(e.code)
      const numVal = /^[1-4]$/.test(key) ? Number(key) : Number(e.code.replace('Numpad', ''))

      // Handle 1, 2, 3, 4 rating or answering:
      if (isNum1to4) {
        // If the card is flipped to back, OR if the question was already picked, OR if item is not multiple-choice:
        // Then 1, 2, 3, 4 MUST grade!
        if (flipped || picks[pickKey] !== undefined || cur?.item.type !== 'multiple-choice') {
          e.preventDefault()
          bumpHotkeyUse()
          if (numVal === 1) grade('again')
          else if (numVal === 2) grade('hard')
          else if (numVal === 3) grade('good')
          else if (numVal === 4) grade('easy')
          return
        }

        // If card is on front and is multiple choice and not yet answered: pick option 1, 2, 3, 4
        if (cur?.item.type === 'multiple-choice' && !flipped && picks[pickKey] === undefined) {
          e.preventDefault()
          const opts = cur.item.content.options
          if (opts[numVal - 1]) pick(opts[numVal - 1].key)
          return
        }
      }

      // Letter keys A, B, C, D for picking multiple-choice options on front:
      if (cur?.item.type === 'multiple-choice' && !flipped && picks[pickKey] === undefined && /^[a-dA-D]$/.test(key)) {
        e.preventDefault()
        pick(key.toUpperCase())
        return
      }

      // Semantic rating hotkeys:
      if (key === 'u' || key === 'U' || key === 'q' || key === 'Q') {
        e.preventDefault()
        grade('again')
      } else if (key === 'h' || key === 'H') {
        e.preventDefault()
        grade('hard')
      } else if (key === 'k' || key === 'K' || key === 'd' || key === 'D') {
        e.preventDefault()
        grade('good')
      } else if (key === 'e' || key === 'E') {
        e.preventDefault()
        grade('easy')
      } else if (key === 'r' || key === 'R') {
        handleToggleBookmark()
      } else if (key === 's' || key === 'S') {
        handleSpeak()
      } else if (key === 'f' || key === 'F') {
        setInverted((v) => !v)
      } else if (key === 'z' || key === 'Z') {
        toggleZen()
      } else if (e.key === 'Escape' && isZenMode()) {
        exitZen()
      } else if (key === '?') {
        setShowHelp((s) => !s)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, grade, cur, handleToggleBookmark, handleFlip, pick, done, flipped, showCram, picks, pickKey, handleSpeak, setInverted, setShowHelp])
}
