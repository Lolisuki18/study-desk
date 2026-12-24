import { chosenVoice, kokoroReady, kokoroSpeaking, prefetchKokoro, secondVoice, speakKokoro, stopKokoro, warmUpKokoro } from '../services/tts/kokoro'

/**
 * Text-to-speech helper: the browser's own voices (Web Speech API), or the Kokoro voice for English once the learner
 * has downloaded it (services/tts/kokoro.ts).
 * Supports English (US / UK accents) and Vietnamese with speed controls.
 */

export interface SpeakOptions {
  lang?: string
  rate?: number
  pitch?: number
  voiceName?: string
  accent?: 'US' | 'UK'
  onEnd?: () => void
}

export function isSpeaking(): boolean {
  if (kokoroSpeaking()) return true
  return typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking
}

/** counts every start and stop, so a sequence can tell the end of its text from being cut off */
let run = 0

export function stopSpeaking() {
  run++
  stopKokoro()
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

/** Check if text contains typical Vietnamese diacritics */
export function isVietnameseText(text: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text)
}

const CHOSEN_KEY = 'psh.browser_voices'
const chosenNames = (): Partial<Record<'US' | 'UK', string>> => {
  try {
    return JSON.parse(localStorage.getItem(CHOSEN_KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}
/** Per device, like the Kokoro voice: another browser has other voices, so it is not in the backup. */
export function chooseBrowserVoice(accent: 'US' | 'UK', name: string) {
  try {
    localStorage.setItem(CHOSEN_KEY, JSON.stringify({ ...chosenNames(), [accent]: name }))
  } catch {
    /* the usual voice reads */
  }
}
export function browserVoices(accent: 'US' | 'UK'): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  const lang = accent === 'UK' ? 'en-gb' : 'en-us'
  return window.speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase() === lang)
}
export const currentBrowserVoice = (accent: 'US' | 'UK') => findBestVoice('en', accent)?.name

function findBestVoice(lang: string, accent?: 'US' | 'UK', voiceName?: string, offline = !navigator.onLine): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return undefined

  if (voiceName) {
    const match = voices.find((v) => v.name.toLowerCase().includes(voiceName.toLowerCase()))
    if (match) return match
  }

  if (lang.startsWith('en')) {
    // by language first: Edge also has "Welsh (United Kingdom)" and "Spanish (United States)" voices
    const all = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
    // Edge's "Online (Natural)" voices sound far better but need the network: without it, only voices on this computer can speak
    const local = all.filter((v) => v.localService)
    const natural = (v: SpeechSynthesisVoice) => Number(v.name.includes('Natural'))
    const english = offline && local.length ? local : all.sort((a, b) => natural(b) - natural(a))
    const chosenName = chosenNames()[accent ?? 'US']
    const chosen = english.find((v) => v.name === chosenName)
    if (chosen) return chosen
    if (accent === 'UK') {
      const ukVoice = english.find(
        (v) =>
          v.lang.replace('_', '-').toLowerCase() === 'en-gb' ||
          v.name.includes('UK') ||
          v.name.includes('British') ||
          v.name.includes('United Kingdom') ||
          v.name.includes('George') ||
          v.name.includes('Daniel')
      )
      if (ukVoice) return ukVoice
    }
    // Default or US accent
    const usVoice = english.find(
      (v) =>
        v.lang.replace('_', '-').toLowerCase() === 'en-us' ||
        v.name.includes('US') ||
        v.name.includes('United States') ||
        v.name.includes('Samantha') ||
        v.name.includes('Zira') ||
        v.name.includes('Google US English')
    )
    if (usVoice) return usVoice

    // Any English voice
    if (english.length) return english[0]
  }

  if (lang.startsWith('vi')) {
    const viVoice = voices.find((v) => v.lang.startsWith('vi') || v.lang.includes('VIE'))
    if (viVoice) return viVoice
  }

  return undefined
}

// browsers do not tell the gender of a voice; these are the usual English ones of Windows, Edge, Chrome and Apple
const FEMALE = /\b(Female|Sonia|Libby|Ava|Emma|Jenny|Aria|Michelle|Zira|Hazel|Susan|Samantha|Kate|Serena|Maisie|Ana)\b/
const MALE = /\b(Male|Ryan|Thomas|Andrew|Brian|Guy|Christopher|Eric|Roger|Steffan|David|Mark|George|Daniel|Alex)\b/

/** The other person of a dialogue: same accent, other gender. The same voice when this browser has no such pair. */
function otherVoice(first: SpeechSynthesisVoice, offline = !navigator.onLine): SpeechSynthesisVoice {
  const wanted = FEMALE.test(first.name) ? MALE : MALE.test(first.name) ? FEMALE : null
  const same = window.speechSynthesis.getVoices().filter((v) => v.lang === first.lang && wanted?.test(v.name) && (v.localService || !offline))
  return same.find((v) => v.name.includes('Natural')) ?? same[0] ?? first
}

export function speakText(
  text: string,
  optionsOrOnEnd?: SpeakOptions | (() => void),
  legacyOnEnd?: () => void
) {
  const options: SpeakOptions =
    typeof optionsOrOnEnd === 'function'
      ? { onEnd: optionsOrOnEnd }
      : optionsOrOnEnd ?? (legacyOnEnd ? { onEnd: legacyOnEnd } : {})

  speakParts(splitSentences(cleanText(text)).map((t) => ({ text: t })), options)
}

/** Texts in different languages, one after the other. Stopping, or starting to read something else, ends the sequence. */
export function speakSequence(texts: { text: string; lang?: 'en' | 'vi' }[], onEnd: () => void) {
  const step = (i: number) => {
    if (i === texts.length) return onEnd()
    const { text, lang } = texts[i]
    const mine = run + 1 // the start below counts once
    const next = () => (run === mine ? step(i + 1) : onEnd())
    if (lang === 'en') speakEnglish(text, { accent: 'US', onEnd: next })
    else speakText(text, { lang: lang && 'vi-VN', onEnd: next })
  }
  step(0)
}

export interface SpeechPart {
  text: string
  /** read by the other person of a dialogue */
  second?: boolean
}

/** Plain text: without markdown symbols or repeated spaces. */
const cleanText = (text: string) =>
  text
    .replace(/[*_#`~[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Letters spelled out ("F. E. A.") and titles ("Mr. Lee") stay in one piece instead of being read as separate sentences. */
export function splitSentences(text: string): string[] {
  const out: string[] = []
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
    const s = segment.trim()
    if (!s) continue
    const last = out.length - 1
    if (last >= 0 && (/^\w\.$/.test(s) || /(^|\s)(\w|Mr|Mrs|Ms|Dr|Prof)\.$/.test(out[last]))) out[last] += ` ${s}`
    else out.push(s)
  }
  return out
}

/** Speak several pieces in order. `onPart` tells which one is being read. */
export function speakParts(parts: SpeechPart[], options: SpeakOptions & { onPart?: (i: number) => void } = {}) {
  try {
    stopSpeaking()
    const clean = parts.map((p) => ({ ...p, text: cleanText(p.text) }))
    if (!clean.some((p) => p.text)) {
      options.onEnd?.()
      return
    }

    // Determine language if not explicitly specified
    const targetLang = options.lang ?? (clean.some((p) => isVietnameseText(p.text)) ? 'vi-VN' : 'en-US')

    if (targetLang.startsWith('en')) {
      if (kokoroReady()) {
        const accent = options.accent ?? 'US'
        void speakKokoro(
          clean.map((p) => ({ text: p.text, voice: p.second ? secondVoice(accent) : chosenVoice(accent) })),
          { rate: options.rate ?? 0.95, onPart: options.onPart, onEnd: options.onEnd },
          (from) => speakNative(clean, targetLang, options, from),
        )
        return
      }
      // the model takes a few seconds to load: this text uses the browser voice, later ones use Kokoro
      void warmUpKokoro()
    }
    speakNative(clean, targetLang, options)
  } catch {
    options.onEnd?.()
  }
}

function speakNative(parts: SpeechPart[], targetLang: string, options: SpeakOptions & { onPart?: (i: number) => void }, from = 0, offline?: boolean) {
  let ended = false
  const end = () => {
    if (ended) return
    ended = true
    options.onEnd?.()
  }
  try {
    const main = findBestVoice(targetLang, options.accent, options.voiceName, offline)
    const second = main && parts.some((p) => p.second) ? otherVoice(main, offline) : main
    for (let i = from; i < parts.length; i++) {
      const voice = parts[i].second ? second : main
      const u = new SpeechSynthesisUtterance(parts[i].text)
      u.rate = options.rate ?? 0.95
      u.pitch = options.pitch ?? 1.0
      if (voice) {
        u.voice = voice
        u.lang = voice.lang
      } else {
        u.lang = targetLang
      }
      u.onstart = () => options.onPart?.(i)
      if (i === parts.length - 1) u.onend = end
      u.onerror = (e) => {
        // an online voice fails now and then: read on with a voice of this computer (being stopped is not a failure)
        if (ended || offline || !voice || voice.localService || e.error === 'interrupted' || e.error === 'canceled' || e.error === 'not-allowed') return end()
        ended = true
        window.speechSynthesis.cancel()
        speakNative(parts, targetLang, options, i, true)
      }
      window.speechSynthesis.speak(u)
    }
  } catch {
    end()
  }
}

type EnglishOptions = { accent?: 'US' | 'UK'; rate?: number; onEnd?: () => void }

const DEFAULT_RATE = 0.9
const englishOptions = (o?: EnglishOptions) => ({
  lang: o?.accent === 'UK' ? 'en-GB' : 'en-US',
  accent: o?.accent ?? ('US' as const),
  rate: o?.rate ?? DEFAULT_RATE,
  onEnd: o?.onEnd,
})

/** Specialized helper to speak English words or sentences with selected accent */
export function speakEnglish(text: string, options?: EnglishOptions) {
  speakText(text, englishOptions(options))
}

/** Same as `speakEnglish` for text already split into pieces: a dialogue, or sentences to highlight while reading. */
export function speakEnglishParts(parts: SpeechPart[], options?: EnglishOptions & { onPart?: (i: number) => void }) {
  speakParts(parts, { ...englishOptions(options), onPart: options?.onPart })
}

/** Prepare a word that is likely to be played next, so it starts at once. Does nothing without the Kokoro voice. */
export function prefetchEnglish(text: string, options?: Pick<EnglishOptions, 'accent' | 'rate'>) {
  const [first] = splitSentences(cleanText(text))
  if (first) prefetchKokoro({ text: first, voice: chosenVoice(options?.accent ?? 'US') }, options?.rate ?? DEFAULT_RATE)
}
