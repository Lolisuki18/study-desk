import { useEffect, useRef, useState } from 'react'
import { shuffle } from '../../utils'
import { playSound } from '../../utils/sound'
import { playMechSound } from '../../utils/mechSound'
import { haptic } from '../../utils/haptic'
import { fireConfetti } from '../../utils/confetti'
import type { VocabularyContent } from '../../types'
import type { getEnglishEntries } from '../../services/english/ielts'
type Entries = ReturnType<typeof getEnglishEntries>

/** 60-second vocabulary sprint: state and actions, moved out of EnglishPage unchanged. */
export function useVocabSprint(englishEntries: Entries, onAnswer: (entry: Entries[number], correct: boolean) => void) {
  /** words already recorded in this run: one that comes up twice in a minute counts once */
  const recorded = useRef(new Set<Entries[number]>())
  const [sprintRunning, setSprintRunning] = useState(false)
  const [sprintTimeLeft, setSprintTimeLeft] = useState(60)
  const [sprintScore, setSprintScore] = useState(0)
  const [sprintStreak, setSprintStreak] = useState(0)
  const [sprintHigh, setSprintHigh] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('psh.ielts.sprint_high') || 0)
    } catch {
      return 0
    }
  })
  const [sprintCur, setSprintCur] = useState<{
    entry: Entries[number]
    word: string
    pronunciation?: string
    correct: string
    options: string[]
  } | null>(null)

  const sprintTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const generateSprintQuestion = () => {
    if (englishEntries.length < 4) return
    const chosen = englishEntries[Math.floor(Math.random() * englishEntries.length)]
    const it = chosen.item.content as VocabularyContent
    const distractors = shuffle(englishEntries.filter((e) => e.item.id !== chosen.item.id))
      .slice(0, 3)
      .map((e) => (e.item.content as VocabularyContent).meaning)

    const options = shuffle([it.meaning, ...distractors])

    setSprintCur({
      entry: chosen,
      word: it.term,
      pronunciation: it.pronunciation,
      correct: it.meaning,
      options,
    })
  }

  const startSprint = () => {
    recorded.current.clear()
    setSprintScore(0)
    setSprintStreak(0)
    setSprintTimeLeft(60)
    setSprintRunning(true)
    generateSprintQuestion()

    if (sprintTimerRef.current) clearInterval(sprintTimerRef.current)
    sprintTimerRef.current = setInterval(() => {
      setSprintTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(sprintTimerRef.current!)
          setSprintRunning(false)
          playSound('fanfare')
          fireConfetti()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const handleSprintPick = (chosenMeaning: string) => {
    if (!sprintCur || !sprintRunning) return
    if (!recorded.current.has(sprintCur.entry)) {
      recorded.current.add(sprintCur.entry)
      onAnswer(sprintCur.entry, chosenMeaning === sprintCur.correct)
    }
    if (chosenMeaning === sprintCur.correct) {
      playSound('correct')
      playMechSound('keydown')
      setSprintScore((s) => {
        const next = s + 1
        if (next > sprintHigh) {
          setSprintHigh(next)
          try {
            localStorage.setItem('psh.ielts.sprint_high', String(next))
          } catch {}
        }
        return next
      })
      setSprintStreak((s) => s + 1)
      generateSprintQuestion()
    } else {
      playSound('wrong')
      haptic('error')
      setSprintStreak(0)
      generateSprintQuestion()
    }
  }

  useEffect(() => {
    return () => {
      if (sprintTimerRef.current) clearInterval(sprintTimerRef.current)
    }
  }, [])

  return { sprintRunning, sprintTimeLeft, sprintScore, sprintStreak, sprintHigh, sprintCur, startSprint, handleSprintPick }
}
