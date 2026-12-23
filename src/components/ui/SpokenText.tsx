import { useEffect, useMemo, useRef, useState } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { cx } from '../../utils'
import { speakEnglishParts, splitSentences, stopSpeaking } from '../../utils/speech'

/** Reads a passage aloud sentence by sentence and remembers which one is being read. */
export function useSpokenText(text: string, options: { accent: 'US' | 'UK'; rate?: number }) {
  const sentences = useMemo(() => splitSentences(text), [text])
  const [active, setActive] = useState<number | null>(null)
  const run = useRef(0)

  // another passage, or the screen is closed: stop reading the old one
  useEffect(
    () => () => {
      if (!run.current) return
      run.current++
      setActive(null)
      stopSpeaking()
    },
    [text],
  )

  const playFrom = (from: number) => {
    const mine = ++run.current
    setActive(from)
    speakEnglishParts(
      sentences.slice(from).map((s) => ({ text: s })),
      {
        ...options,
        // the end of a run that was replaced must not clear the highlight of the new one
        onPart: (i) => run.current === mine && setActive(from + i),
        onEnd: () => run.current === mine && setActive(null),
      },
    )
  }
  const toggle = () => (active === null ? playFrom(0) : stopSpeaking())
  return { sentences, active, playFrom, toggle }
}

type Spoken = ReturnType<typeof useSpokenText>

export function SpokenButton({ spoken, label, className }: { spoken: Spoken; label: string; className: string }) {
  const playing = spoken.active !== null
  return (
    <button type="button" onClick={spoken.toggle} className={className}>
      {playing ? <Square size={14} /> : <Volume2 size={15} />}
      <span>{playing ? 'Dừng đọc' : label}</span>
    </button>
  )
}

/** The passage itself: the sentence being read is highlighted, a click reads on from that sentence. */
export function SpokenText({ spoken: { sentences, active, playFrom } }: { spoken: Spoken }) {
  return (
    <>
      {sentences.map((s, i) => (
        <span key={i}>
          <span
            role="button"
            tabIndex={0}
            title="Bấm để nghe từ câu này"
            aria-current={active === i || undefined}
            onClick={() => playFrom(i)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              playFrom(i)
            }}
            className={cx('cursor-pointer rounded transition-colors', active === i ? 'bg-primary/20' : 'hover:bg-primary/10')}
          >
            {s}
          </span>{' '}
        </span>
      ))}
    </>
  )
}
