import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { cx } from '../../utils'
import { speakEnglishParts, splitSentences, stopSpeaking, type SpeechPart } from '../../utils/speech'

/** Reads a passage, or the turns of a dialogue, aloud sentence by sentence and remembers which one is being read. Pass a constant list, not a new one per render. */
export function useSpokenText(text: string | SpeechPart[], options: { accent: 'US' | 'UK'; rate?: number }) {
  const sentences = useMemo(
    () => (typeof text === 'string' ? [{ text }] : text).flatMap((p: SpeechPart, turn) => splitSentences(p.text).map((s) => ({ ...p, text: s, turn }))),
    [text],
  )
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
      sentences.slice(from),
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
        <Fragment key={i}>
          {i > 0 && s.turn !== sentences[i - 1].turn && <span className="mb-2 block" />}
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
            {s.text}
          </span>{' '}
        </Fragment>
      ))}
    </>
  )
}
