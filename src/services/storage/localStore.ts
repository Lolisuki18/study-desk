import { useSyncExternalStore } from 'react'
import { extrasChanged } from './extras'
import { onOtherTab } from './otherTab'

/**
 * One localStorage entry kept parsed in memory. `clean` turns whatever is stored (possibly damaged, or nothing: null)
 * into a usable value. The key must also be listed in extras.ts, or it is missing from the backup.
 */
export function localStore<T>(key: string, clean: (raw: unknown) => T) {
  let cache: { value: T } | undefined
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((l) => l())
  onOtherTab(key, () => {
    cache = undefined
    notify()
  })

  const get = (): T => {
    if (!cache) {
      let raw: unknown = null
      try {
        raw = JSON.parse(localStorage.getItem(key) ?? 'null')
      } catch {
        /* damaged or blocked: start empty */
      }
      cache = { value: clean(raw) }
    }
    return cache.value
  }
  /** Returns false, and changes nothing, when the browser refuses to store it. */
  const set = (value: T): boolean => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      return false
    }
    cache = { value }
    notify()
    extrasChanged()
    return true
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }
  const use = () => useSyncExternalStore(subscribe, get)
  return { get, set, use }
}
