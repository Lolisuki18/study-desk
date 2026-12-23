/**
 * Run `refresh` when another tab of the app changes a localStorage entry. Modules that keep a parsed copy in memory
 * need this: without it the next save here would write the old list back and erase what the other tab added.
 */
export function onOtherTab(key: string, refresh: () => void): void {
  if (typeof window === 'undefined') return
  window.addEventListener('storage', (e) => {
    // `key` is null when the whole storage was cleared
    if (e.key === key || e.key === null) refresh()
  })
}
