import { useEffect, useRef, useState } from 'react'

/** Countdown against the real clock, so a tab left in the background does not make it run slow. */
export function useCountdown(seconds: number, onEnd: () => void, autoStart = false) {
  const [left, setLeft] = useState(seconds)
  const [deadline, setDeadline] = useState<number | null>(() => (autoStart ? Date.now() + seconds * 1000 : null))
  const end = useRef(onEnd)
  useEffect(() => {
    end.current = onEnd
  })
  useEffect(() => {
    if (deadline === null) return
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setLeft(s)
      if (s > 0) return
      setDeadline(null)
      end.current()
    }, 500)
    return () => clearInterval(t)
  }, [deadline])
  const toggle = () => setDeadline(deadline === null && left > 0 ? Date.now() + left * 1000 : null)
  return { left, running: deadline !== null, toggle }
}
