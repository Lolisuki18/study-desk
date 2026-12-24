// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { browserVoices, chooseBrowserVoice, currentBrowserVoice, speakEnglishParts, speakSequence, splitSentences, stopSpeaking } from './speech'

afterEach(() => vi.unstubAllGlobals())

it('splits sentences but keeps spelled letters and titles together', () => {
  expect(splitSentences('It is Featherstone. That is spelled F. E. A. T.')).toEqual(['It is Featherstone.', 'That is spelled F. E. A. T.'])
  expect(splitSentences('I met Mr. Lee. He smiled.')).toEqual(['I met Mr. Lee.', 'He smiled.'])
  expect(splitSentences('apple')).toEqual(['apple'])
})

it('reports each part and one end with the browser voice, also when it is cut short', () => {
  const said: { text: string; onstart?: () => void; onend?: () => void; onerror?: (e: { error: string }) => void }[] = []
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} })
  vi.stubGlobal('speechSynthesis', { getVoices: () => [], cancel() {}, speak: (u: (typeof said)[0]) => said.push(u) })
  const onPart = vi.fn()
  const onEnd = vi.fn()
  speakEnglishParts([{ text: 'Who?', second: true }, { text: 'Me.' }], { onPart, onEnd })
  expect(said.map((u) => u.text)).toEqual(['Who?', 'Me.'])
  said[0].onstart!()
  said[0].onend?.()
  expect(onEnd).not.toHaveBeenCalled()
  said[1].onstart!()
  said[1].onerror!({ error: 'interrupted' })
  said[1].onend!()
  expect(onPart.mock.calls).toEqual([[0], [1]])
  expect(onEnd).toHaveBeenCalledTimes(1)
})

it('reads English with an English voice, not another language of the same country', () => {
  const said: { voice?: { name: string }; onend?: () => void; onerror?: (e: { error: string }) => void }[] = []
  const v = (name: string, lang: string) => ({ name, lang, localService: !name.includes('Online') })
  const speakBoth = () => {
    said.length = 0
    speakEnglishParts([{ text: 'Hi.' }], { accent: 'UK' })
    speakEnglishParts([{ text: 'Hi.' }], { accent: 'US' })
    return said.map((u) => u.voice!.name.split(' ')[0])
  }
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} })
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [v('David - English (United States)', 'en-US'), v('Paloma Online (Natural) - Spanish (United States)', 'es-US'), v('Nia Online (Natural) - Welsh (United Kingdom)', 'cy-GB'), v('Sonia Online (Natural) - English (United Kingdom)', 'en-GB'), v('Ryan Online (Natural) - English (United Kingdom)', 'en-GB'), v('Ava Online (Natural) - English (United States)', 'en-US')],
    cancel() {},
    speak: (u: (typeof said)[0]) => said.push(u),
  })
  expect(speakBoth()).toEqual(['Sonia', 'Ava'])
  // a dialogue: the other person has the other gender, or the same voice when there is no such pair
  const dialogue = (accent: 'UK' | 'US') => {
    said.length = 0
    speakEnglishParts([{ text: 'Who?', second: true }, { text: 'Me.' }], { accent })
    return said.map((u) => u.voice!.name.split(' ')[0])
  }
  expect(dialogue('UK')).toEqual(['Ryan', 'Sonia'])
  expect(dialogue('US')).toEqual(['David', 'Ava'])
  // an online voice that fails is replaced once; one that was stopped is not
  const onEnd = vi.fn()
  said.length = 0
  speakEnglishParts([{ text: 'Hi.' }, { text: 'Bye.' }], { accent: 'US', onEnd })
  said[0].onerror!({ error: 'synthesis-failed' })
  said[1].onerror!({ error: 'canceled' })
  expect(said.map((u) => u.voice!.name.split(' ')[0])).toEqual(['Ava', 'Ava', 'David', 'David'])
  expect(onEnd).not.toHaveBeenCalled()
  said[3].onend!()
  expect(onEnd).toHaveBeenCalledTimes(1)
  said.length = 0
  speakEnglishParts([{ text: 'Hi.' }], { accent: 'US', onEnd })
  said[0].onerror!({ error: 'interrupted' })
  expect(said).toHaveLength(1)
  // those voices need the network: offline, the one on the computer reads
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  expect(speakBoth()).toEqual(['David', 'David'])
  expect(dialogue('UK')).toEqual(['David', 'David'])
  online.mockRestore()
})

it('uses the browser voice the learner chose, while this browser has it', () => {
  const v = (name: string, lang: string) => ({ name, lang, localService: true })
  vi.stubGlobal('speechSynthesis', { getVoices: () => [v('David', 'en-US'), v('Zira', 'en-US'), v('Sonia', 'en-GB'), v('Nia', 'cy-GB')], cancel() {} })
  expect(browserVoices('UK').map((x) => x.name)).toEqual(['Sonia'])
  expect(currentBrowserVoice('US')).toBe('David')
  chooseBrowserVoice('US', 'Zira')
  expect([currentBrowserVoice('US'), currentBrowserVoice('UK')]).toEqual(['Zira', 'Sonia'])
  chooseBrowserVoice('US', 'Gone')
  expect(currentBrowserVoice('US')).toBe('David')
  localStorage.clear()
})

it('reads a sequence to its end, but does not go on after being stopped', () => {
  const said: { text: string; lang: string; onend?: () => void; onerror?: (e: { error: string }) => void }[] = []
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} })
  vi.stubGlobal('speechSynthesis', { getVoices: () => [], cancel() {}, speak: (u: (typeof said)[0]) => said.push(u) })
  const onEnd = vi.fn()
  const texts = [{ text: 'cao', lang: 'vi' as const }, { text: 'He is tall.', lang: 'en' as const }]
  speakSequence(texts, onEnd)
  said[0].onend!()
  expect(said.map((u) => [u.text, u.lang])).toEqual([['cao', 'vi-VN'], ['He is tall.', 'en-US']])
  said[1].onend!()
  expect(onEnd).toHaveBeenCalledTimes(1)
  speakSequence(texts, onEnd)
  stopSpeaking()
  said[2].onerror!({ error: 'interrupted' })
  expect(said).toHaveLength(3)
  expect(onEnd).toHaveBeenCalledTimes(2)
})
