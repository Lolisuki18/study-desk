// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { Grade } from '../../types'
import { useCardDrag } from './useFlashcardInput'

const ev = (x: number, y: number, target: HTMLElement = document.createElement('div')) => ({ clientX: x, clientY: y, target }) as unknown as React.PointerEvent

/** Drag from (0,0) to (dx,dy) and release. */
function swipe(dx: number, dy: number, target?: HTMLElement) {
  const grade = vi.fn<(g: Grade) => void>()
  const flip = vi.fn()
  const { result } = renderHook(() => useCardDrag(grade, flip))
  act(() => result.current.handlePointerDown(ev(0, 0, target)))
  act(() => result.current.handlePointerMove(ev(dx, dy)))
  act(() => result.current.handlePointerUp())
  return { grade, flip, result }
}

describe('card swipe gestures', () => {
  it('swiping right grades "good"', () => {
    const { grade, flip } = swipe(150, 0)
    expect(grade).toHaveBeenCalledExactlyOnceWith('good')
    expect(flip).not.toHaveBeenCalled()
  })

  it('swiping left grades "again"', () => {
    expect(swipe(-150, 10).grade).toHaveBeenCalledExactlyOnceWith('again')
  })

  it('swiping up grades "easy"', () => {
    expect(swipe(10, -120).grade).toHaveBeenCalledExactlyOnceWith('easy')
  })

  it('a tap flips the card', () => {
    const { grade, flip } = swipe(2, 3)
    expect(flip).toHaveBeenCalledOnce()
    expect(grade).not.toHaveBeenCalled()
  })

  it('a short drag does nothing (neither grade nor flip)', () => {
    const { grade, flip } = swipe(60, 20)
    expect(grade).not.toHaveBeenCalled()
    expect(flip).not.toHaveBeenCalled()
  })

  it('follows the finger while dragging and snaps back on release', () => {
    const { result } = renderHook(() => useCardDrag(vi.fn(), vi.fn()))
    act(() => result.current.handlePointerDown(ev(0, 0)))
    act(() => result.current.handlePointerMove(ev(40, -5)))
    expect(result.current.isDragging).toBe(true)
    expect(result.current.dragOffset).toEqual({ x: 40, y: -5 })
    act(() => result.current.handlePointerUp())
    expect(result.current.isDragging).toBe(false)
    expect(result.current.dragOffset).toEqual({ x: 0, y: 0 })
  })

  it('a swipe may start on an answer option, and its click then picks nothing', () => {
    const { grade, result } = swipe(200, 0, document.createElement('button'))
    expect(grade).toHaveBeenCalledExactlyOnceWith('good')
    const stopPropagation = vi.fn()
    act(() => result.current.handleClickCapture({ stopPropagation } as never))
    expect(stopPropagation).toHaveBeenCalledOnce()
    act(() => result.current.handleClickCapture({ stopPropagation } as never)) // the next click is a real one
    expect(stopPropagation).toHaveBeenCalledOnce()
  })

  it.each(['button', 'mark'])('a tap on a <%s> is left to it: no flip, and the click goes through', (tag) => {
    const { grade, flip, result } = swipe(2, 1, document.createElement(tag))
    expect(grade).not.toHaveBeenCalled()
    expect(flip).not.toHaveBeenCalled()
    const stopPropagation = vi.fn()
    act(() => result.current.handleClickCapture({ stopPropagation } as never))
    expect(stopPropagation).not.toHaveBeenCalled()
  })

  it('a text field does not start a drag', () => {
    expect(swipe(200, 0, document.createElement('textarea')).grade).not.toHaveBeenCalled()
  })

  it('scrolling the page with a finger on the card neither flips nor grades it', () => {
    const grade = vi.fn()
    const flip = vi.fn()
    const { result } = renderHook(() => useCardDrag(grade, flip))
    act(() => result.current.handlePointerDown(ev(0, 0)))
    act(() => result.current.handlePointerCancel())
    act(() => result.current.handlePointerUp())
    expect(result.current.isDragging).toBe(false)
    expect(flip).not.toHaveBeenCalled()
    expect(grade).not.toHaveBeenCalled()
  })

  it('moving without pressing first is ignored', () => {
    const { result } = renderHook(() => useCardDrag(vi.fn(), vi.fn()))
    act(() => result.current.handlePointerMove(ev(80, 0)))
    expect(result.current.dragOffset).toEqual({ x: 0, y: 0 })
  })
})
