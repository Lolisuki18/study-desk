import { useSyncExternalStore } from 'react'
import type { BackupFile } from '../../types'
import { kvDel, kvGet, kvSet } from './db'
import { mergeBackups } from './backupMerge'
import { remoteIsNewer } from './backupStatus'

/**
 * Automatic backup to a file the user picks once (File System Access API, Chromium browsers only).
 * The file handle lives in IndexedDB; every change to the study data rewrites the file a few seconds later.
 * Browsers may ask for the write permission again in a new session: `needsPermission` then stays true
 * until the user clicks a button (the permission prompt needs a user gesture).
 */
const HANDLE_KEY = 'backupHandle'
const LAST_KEY = 'psh.lastBackupAt'
const DELAY_MS = 4000

export interface AutoBackupState {
  supported: boolean
  enabled: boolean
  fileName?: string
  needsPermission: boolean
  /** last successful backup of any kind (automatic or manual export), ISO */
  lastAt?: string
  /**
   * The backup file holds newer data than this device last wrote (another device saved to the same file, e.g. through
   * OneDrive or Google Drive). Automatic writes are paused until the learner merges or chooses to overwrite it.
   */
  remoteNewerAt?: string
  error?: string
}

type Handle = {
  name: string
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>
  getFile(): Promise<{ text(): Promise<string> }>
}

const readLast = () => {
  try {
    return localStorage.getItem(LAST_KEY) ?? undefined
  } catch {
    return undefined
  }
}

let handle: Handle | null = null
/** The newer file contents found on disk, kept so the learner can merge them. */
let remoteBackup: BackupFile | null = null
/** Set when the learner chose to overwrite the file with this device's data. */
let allowOverwrite = false
let timer: ReturnType<typeof setTimeout> | undefined
let state: AutoBackupState = {
  supported: typeof window !== 'undefined' && 'showSaveFilePicker' in window,
  enabled: false,
  needsPermission: false,
  lastAt: typeof localStorage !== 'undefined' ? readLast() : undefined,
}
const listeners = new Set<() => void>()
const set = (patch: Partial<AutoBackupState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

/** Record that a backup was just made (also called after a manual export). */
export function markBackedUp() {
  const lastAt = new Date().toISOString()
  try {
    localStorage.setItem(LAST_KEY, lastAt)
  } catch {
    /* ignore */
  }
  set({ lastAt, error: undefined })
}

/** The backup currently in the file, or null when it is empty or not one of ours. */
async function readRemote(): Promise<BackupFile | null> {
  try {
    const b = JSON.parse(await (await handle!.getFile()).text()) as BackupFile
    return b?.app === 'personal-study-hub' && Array.isArray(b.progress) && typeof b.exportedAt === 'string' ? b : null
  } catch {
    return null
  }
}

async function write(data: BackupFile) {
  if (!handle) return
  try {
    if ((await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') {
      set({ needsPermission: true })
      return
    }
    if (!allowOverwrite) {
      const remote = await readRemote()
      // once a newer file was found, nothing is written until the learner has chosen
      if (remote && (state.remoteNewerAt || remoteIsNewer(remote.exportedAt, state.lastAt))) {
        remoteBackup = remote
        set({ remoteNewerAt: remote.exportedAt })
        return
      }
    }
    const w = await handle.createWritable()
    await w.write(JSON.stringify(data, null, 2))
    await w.close()
    markBackedUp()
  } catch (e) {
    set({ error: (e as Error).message })
  }
}

/** Restore the saved file handle (if any) when the app starts. */
export async function initAutoBackup() {
  if (!state.supported) return
  try {
    handle = (await kvGet<Handle>(HANDLE_KEY)) ?? null
    if (!handle) return
    const perm = await handle.queryPermission({ mode: 'readwrite' })
    set({ enabled: true, fileName: handle.name, needsPermission: perm !== 'granted' })
  } catch (e) {
    set({ error: (e as Error).message })
  }
}

/** Ask the user for a backup file and write the first backup. Must be called from a click. */
export async function enableAutoBackup(data: BackupFile) {
  handle = await (window as unknown as { showSaveFilePicker(o: unknown): Promise<Handle> }).showSaveFilePicker({
    suggestedName: 'study-hub-backup.json',
    types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
  })
  await kvSet(HANDLE_KEY, handle)
  set({ enabled: true, fileName: handle.name, needsPermission: false, error: undefined })
  await write(data)
}

/**
 * Use a backup file that already exists. The "save" dialog of enableAutoBackup empties the chosen file at once, so an
 * existing file must come through the "open" dialog. Its contents are never overwritten here: the learner is asked to merge.
 */
export async function connectAutoBackup(data: BackupFile) {
  const [picked] = await (window as unknown as { showOpenFilePicker(o: unknown): Promise<Handle[]> }).showOpenFilePicker({
    types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
  })
  const empty = !(await (await picked.getFile()).text()).trim()
  const previous = handle
  handle = picked
  const remote = await readRemote()
  if (!remote && !empty) {
    handle = previous
    throw new Error('File này không phải file sao lưu của ứng dụng nên không được dùng, để tránh ghi đè lên nó.')
  }
  const perm = await picked.requestPermission({ mode: 'readwrite' })
  await kvSet(HANDLE_KEY, picked)
  if (remote) {
    // forget the last backup time: until the merge, the file counts as newer than this device, also after a reload
    localStorage.removeItem(LAST_KEY)
    remoteBackup = remote
  }
  set({
    enabled: true,
    fileName: picked.name,
    needsPermission: perm !== 'granted',
    error: undefined,
    ...(remote ? { lastAt: undefined, remoteNewerAt: remote.exportedAt } : {}),
  })
  if (!remote && perm === 'granted') await write(data)
}

export async function disableAutoBackup() {
  clearTimeout(timer)
  handle = null
  remoteBackup = null
  await kvDel(HANDLE_KEY)
  set({ enabled: false, fileName: undefined, needsPermission: false, error: undefined, remoteNewerAt: undefined })
}

/** Re-request the write permission. Must be called from a click. */
export async function grantAutoBackup(data: BackupFile) {
  if (!handle) return
  const perm = await handle.requestPermission({ mode: 'readwrite' })
  set({ needsPermission: perm !== 'granted' })
  if (perm === 'granted') await write(data)
}

/** Debounced write; a no-op unless auto-backup is on and permitted. */
export function scheduleAutoBackup(getData: () => BackupFile) {
  if (!handle || state.needsPermission) return
  clearTimeout(timer)
  timer = setTimeout(() => void write(getData()), DELAY_MS)
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
export const useAutoBackup = () => useSyncExternalStore(subscribe, () => state)

/** Merge the newer file with this device's data. Returns the merged backup to import, or null when there is nothing to merge. */
export function mergeWithRemote(local: BackupFile): BackupFile | null {
  return remoteBackup ? mergeBackups(local, remoteBackup) : null
}

/** After the merged data is imported: resume automatic backups and write the merged result to the file. */
export async function finishMerge(merged: BackupFile) {
  remoteBackup = null
  allowOverwrite = true
  set({ remoteNewerAt: undefined })
  await write(merged)
  allowOverwrite = false
}

/** The learner decided this device's data is the one to keep: overwrite the file from now on. */
export async function overwriteRemote(local: BackupFile) {
  remoteBackup = null
  allowOverwrite = true
  set({ remoteNewerAt: undefined })
  await write(local)
  allowOverwrite = false
}
