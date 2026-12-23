const DAY = 86_400_000

/** After a restore or merge every screen must read the restored settings again; the pause lets the message be read. */
export const reloadSoon = () => void setTimeout(() => location.reload(), 1500)
export const STALE_DAYS = 7

export type BackupNotice =
  | { kind: 'permission'; fileName?: string }
  | { kind: 'stale'; /** whole days since the last backup, null if never */ age: number | null }
  | null

/**
 * What to tell the learner about backups: nothing when there is no progress yet or a backup is
 * running and fresh enough; a permission prompt when automatic backup was paused by the browser;
 * a nudge when there has been no backup for a week (or ever).
 */
export function backupNotice(opts: {
  hasProgress: boolean
  enabled: boolean
  needsPermission: boolean
  fileName?: string
  lastAt?: string
  now?: Date
}): BackupNotice {
  if (!opts.hasProgress) return null
  if (opts.enabled && opts.needsPermission) return { kind: 'permission', fileName: opts.fileName }
  if (opts.enabled) return null
  const age = opts.lastAt ? Math.floor(((opts.now ?? new Date()).getTime() - new Date(opts.lastAt).getTime()) / DAY) : null
  if (age !== null && age < STALE_DAYS) return null
  return { kind: 'stale', age }
}

/** Slack for the clock difference between devices and for the moment between exporting and saving. */
const CLOCK_SLACK_MS = 60_000

/**
 * Is the backup file newer than anything this device wrote? Then writing to it would erase the other device's
 * work. With no known last backup, any file that exists counts as newer (it came from somewhere else).
 */
export function remoteIsNewer(remoteExportedAt: string, lastAt?: string): boolean {
  const remote = Date.parse(remoteExportedAt)
  if (!Number.isFinite(remote)) return false
  if (!lastAt) return true
  return remote > Date.parse(lastAt) + CLOCK_SLACK_MS
}
