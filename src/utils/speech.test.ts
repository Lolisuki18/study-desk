// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { speakEnglishParts, splitSentences } from './speech'

afterEach(() => vi.unstubAllGlobals())

it('splits sentences but keeps spelled letters and titles together', () => {
  expect(splitSentences('It is Featherstone. That is spelled F. E. A. T.')).toEqual(['It is Featherstone.', 'That is spelled F. E. A. T.'])
  expect(splitSentences('I met Mr. Lee. He smiled.')).toEqual(['I met Mr. Lee.', 'He smiled.'])
  expect(splitSentences('apple')).toEqual(['apple'])
})

it('reports each part and one end with the browser voice, also when it is cut short', () => {
  const said: { text: string; onstart?: () => void; onend?: () => void; onerror?: () => void }[] = []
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
  said[1].onerror!()
  said[1].onend!()
  expect(onPart.mock.calls).toEqual([[0], [1]])
  expect(onEnd).toHaveBeenCalledTimes(1)
})
