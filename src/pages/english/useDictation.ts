import { useEffect, useRef, useState } from 'react'
import { shuffle } from '../../utils'
import { prefetchEnglish, speakEnglish } from '../../utils/speech'
import { playSound } from '../../utils/sound'
import { playMechSound } from '../../utils/mechSound'
import { haptic } from '../../utils/haptic'
import { computeSpellingDiff, type DiffPart } from '../../services/english/diff'
import { recordSpellingMistake, removeSpellingMistake } from '../../services/english/ielts'
import type { VocabularyContent } from '../../types'
import type { getEnglishEntries } from '../../services/english/ielts'
type Entries = ReturnType<typeof getEnglishEntries>

/** Vocabulary dictation (spelling) lab: state and actions, moved out of EnglishPage unchanged. */
export function useDictation(englishEntries: Entries, active: boolean, onAnswer: (entry: Entries[number], correct: boolean) => void) {
  /** the word whose first try was already recorded: retyping it after seeing the answer proves nothing */
  const recorded = useRef<Entries[number] | null>(null)
  const nextTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(nextTimer.current), [])
  const activeTab = active ? 'dictation' : 'other'
  const [dictationPool, setDictationPool] = useState<typeof englishEntries>([])
  const [dictIndex, setDictIndex] = useState(0)
  const [dictInput, setDictInput] = useState('')
  const [dictRate, setDictRate] = useState<number>(1.0)
  const [dictAccent, setDictAccent] = useState<'US' | 'UK'>('US')
  const [dictStatus, setDictStatus] = useState<'unsubmitted' | 'correct' | 'wrong'>('unsubmitted')
  const [dictDiff, setDictDiff] = useState<DiffPart[]>([])
  const [dictStreak, setDictStreak] = useState(0)
  const [dictShowHint, setDictShowHint] = useState(false)
  const [dictCompletedCount, setDictCompletedCount] = useState(0)

  useEffect(() => {
    if (!dictationPool.length && englishEntries.length) {
      setDictationPool(shuffle(englishEntries))
      setDictIndex(0)
    }
  }, [englishEntries, dictationPool.length])

  const curDictEntry = dictationPool[dictIndex]
  const curVocab = curDictEntry?.item.content as VocabularyContent | undefined

  const playDictWord = (accent: 'US' | 'UK' = dictAccent, rate: number = dictRate) => {
    if (!curVocab) return
    speakEnglish(curVocab.term, { accent, rate })
    const next = dictationPool[dictIndex + 1]?.item.content as VocabularyContent | undefined
    if (next) prefetchEnglish(next.term, { accent, rate })
  }

  useEffect(() => {
    setDictInput('')
    setDictStatus('unsubmitted')
    setDictDiff([])
    setDictShowHint(false)
    if (activeTab === 'dictation' && curVocab) {
      const timer = setTimeout(() => {
        playDictWord(dictAccent, dictRate)
      }, 400)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictIndex, activeTab])

  const checkDictation = () => {
    if (!curVocab) return
    const expected = curVocab.term.trim().toLowerCase()
    const typed = dictInput.trim().toLowerCase()
    if (recorded.current !== curDictEntry) {
      recorded.current = curDictEntry
      onAnswer(curDictEntry, typed === expected)
    }

    if (typed === expected) {
      setDictStatus('correct')
      setDictStreak((s) => s + 1)
      setDictCompletedCount((c) => c + 1)
      playSound('correct')
      playMechSound('enter')
      haptic('success')

      removeSpellingMistake(curVocab.term)

      nextTimer.current = setTimeout(() => {
        nextDictation()
      }, 1200)
    } else {
      setDictStatus('wrong')
      setDictStreak(0)
      playSound('wrong')
      haptic('error')

      const diffResult = computeSpellingDiff(typed, expected)
      setDictDiff(diffResult.parts)

      recordSpellingMistake(curVocab.term, dictInput.trim(), curVocab.meaning)
    }
  }

  const nextDictation = () => {
    // moving on by hand must not be followed by the automatic step, which would skip a word
    clearTimeout(nextTimer.current)
    recorded.current = null
    if (dictIndex < dictationPool.length - 1) {
      setDictIndex((i) => i + 1)
    } else {
      setDictationPool(shuffle(englishEntries))
      setDictIndex(0)
    }
  }

  return {
    dictationPool, dictIndex, dictInput, setDictInput, dictRate, setDictRate, dictAccent, setDictAccent, dictStatus,
    dictDiff, dictStreak, dictShowHint, setDictShowHint, dictCompletedCount, curVocab, playDictWord, checkDictation, nextDictation, setDictStatus,
  }
}
