import type { ActivityRecord } from '../../types'
import { shuffle } from '../../utils'
import type { SpeakingPart1Topic, SpeakingPart2CueCard } from './speakingLab'

export interface SpeakingQuestion {
  part: 1 | 2 | 3
  /** what the examiner asks; for part 2 the task on the card */
  text: string
  bullets?: string[]
  /** name in the activity log, the same as in the speaking room */
  log: string
  modelAnswer: string
  /** seconds to answer */
  limit: number
}

export const PREP_SECONDS = 60
const TOPICS = 2
const PER_TOPIC = 3

/** Part 3 of a card: "sp2-trip" goes on with "sp3-trip"; the parts of an uploaded task share its id. */
export const part3Of = (card: { id: string }, topics: SpeakingPart1Topic[]) => topics.find((t) => t.id === card.id.replace(/^sp2-/, 'sp3-'))

/** The three parts in a row. Topics never practised come first, then the ones practised longest ago. */
export function buildSpeakingTest(part1: SpeakingPart1Topic[], cards: SpeakingPart2CueCard[], part3: SpeakingPart1Topic[], activity: ActivityRecord[] = []): SpeakingQuestion[] {
  const last = new Map<string, string>()
  for (const a of activity) if (a.kind === 'speaking' && a.ts > (last.get(a.itemId) ?? '')) last.set(a.itemId, a.ts)
  const pick = <T>(list: T[], names: (x: T) => string[]) => {
    const at = (x: T) => names(x).map((n) => last.get(n) ?? '').sort().at(-1) ?? ''
    return shuffle(list).sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0))
  }
  const ask = (part: 1 | 3, limit: number) => (q: SpeakingPart1Topic['questions'][number]) => ({ part, text: q.question, log: q.question, modelAnswer: q.modelAnswer, limit })
  const card = pick(cards.filter((c) => part3Of(c, part3)), (c) => [c.title])[0]
  return [
    ...pick(part1, (t) => t.questions.map((q) => q.question)).slice(0, TOPICS).flatMap((t) => t.questions.slice(0, PER_TOPIC)).map(ask(1, 30)),
    { part: 2 as const, text: card.cuePrompt, bullets: card.bulletPoints, log: card.title, modelAnswer: card.modelAnswer, limit: 120 },
    ...part3Of(card, part3)!.questions.map(ask(3, 60)),
  ]
}
