import { useEffect, useRef, useState } from 'react'
import { playSound } from '../../utils/sound'
import { haptic } from '../../utils/haptic'
import { isSpeechRecognitionSupported, computePronunciationAccuracy } from '../../services/english/speakingLab'

/** The small part of the Web Speech API this screen uses (not in TypeScript's DOM types). */
interface SpeechRecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}
interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
interface IWindowSpeechRecognition extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

/** Shadowing with the microphone (Web Speech API): records the learner and compares with `targetShadowSentence`. */
export function useShadowing(targetShadowSentence: string, onScore: (good: boolean) => void) {
  const [micSupported] = useState<boolean>(() => isSpeechRecognitionSupported())
  const [isRecording, setIsRecording] = useState(false)
  const [spokenTranscript, setSpokenTranscript] = useState('')
  const [recognitionScore, setRecognitionScore] = useState<{
    accuracy: number
    matchedWords: string[]
    missingWords: string[]
  } | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  const startMicRecording = () => {
    const win = window as IWindowSpeechRecognition
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) return

    try {
      const recognition = new SpeechRec()
      recognition.lang = 'en-US'
      recognition.interimResults = false
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setIsRecording(true)
        setSpokenTranscript('')
        setRecognitionScore(null)
      }

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript
        setSpokenTranscript(transcript)
        const score = computePronunciationAccuracy(transcript, targetShadowSentence)
        setRecognitionScore(score)
        onScore(score.accuracy >= 75)
        if (score.accuracy >= 75) {
          playSound('correct')
          haptic('success')
        } else {
          playSound('wrong')
          haptic('error')
        }
      }

      recognition.onerror = () => {
        setIsRecording(false)
      }

      recognition.onend = () => {
        setIsRecording(false)
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setIsRecording(false)
    }
  }

  const stopMicRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
      setIsRecording(false)
    }
  }

  // another sentence, or the screen closes: drop the recording, its result would be scored against the wrong sentence
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {}
      setIsRecording(false)
      setSpokenTranscript('')
      setRecognitionScore(null)
    }
  }, [targetShadowSentence])

  return { micSupported, isRecording, spokenTranscript, recognitionScore, startMicRecording, stopMicRecording }
}
