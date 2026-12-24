import type { Collection, Item } from '../../types'
import { itemTitle } from '../../data'

export interface MergeResult {
  deck: Collection
  added: number
  updated: number
  /** already in the deck, word for word */
  same: number
}

const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
const nameOf = (i: Item) => `${i.type}|${plain(itemTitle(i))}`
/** name plus what tells two of the same name apart: the options, or the meaning ("bank" is on two cards) */
const fullOf = (i: Item) => {
  if (i.type === 'multiple-choice') return `${nameOf(i)}|${i.content.options.map((o) => plain(o.text)).sort().join('|')}`
  if (i.type === 'true-false') return nameOf(i)
  return `${nameOf(i)}|${plain(i.type === 'vocabulary' ? i.content.meaning : i.content.definition)}`
}

const group = (items: Item[], key: (i: Item) => string) => {
  const map = new Map<string, Item[]>()
  for (const i of items) map.set(key(i), [...(map.get(key(i)) ?? []), i])
  return map
}

/**
 * Puts items into a deck. One that is already there (same word or question) keeps its id, so its progress stays, and takes the new
 * content; what the new version leaves empty is kept. Nothing is removed. Cards of the same name but with other options or another meaning
 * ("Chọn câu đúng", "bank") are matched only when there is no doubt which one is meant.
 */
export function mergeDeck(deck: Collection, incoming: Item[], stamp = Date.now().toString(36)): MergeResult {
  const byFull = group(deck.items, fullOf)
  const byName = group(deck.items, nameOf)
  const newByName = group(incoming, nameOf)
  const taken = new Set<string>()
  const changed = new Map<string, Item>()
  const fresh: Item[] = []
  let same = 0
  incoming.forEach((item, n) => {
    const name = nameOf(item)
    const only = byName.get(name)?.length === 1 && newByName.get(name)?.length === 1 ? byName.get(name) : undefined
    const old = (byFull.get(fullOf(item)) ?? only)?.find((i) => !taken.has(i.id))
    if (!old) return void fresh.push({ ...item, id: `them-${stamp}-${n + 1}` })
    taken.add(old.id)
    const filled = Object.fromEntries(Object.entries(item.content).filter(([, v]) => v !== undefined))
    const next = { ...old, content: { ...old.content, ...filled } } as Item
    if (JSON.stringify(next) === JSON.stringify(old)) same++
    else changed.set(old.id, next)
  })
  const items = [...deck.items.map((i) => changed.get(i.id) ?? i), ...fresh]
  const types = new Set(items.map((i) => i.type))
  return { deck: { ...deck, items, contentType: types.size === 1 ? items[0].type : 'mixed' }, added: fresh.length, updated: changed.size, same }
}
