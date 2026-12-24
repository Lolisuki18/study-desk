import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { ActivityKind, ActivityRecord, BackupFile, ExamRecord, Grade, NoteRecord, ProgressRecord } from '../../types'
import * as db from '../../services/storage/db'
import LoadError from './LoadError'
import { EXTRAS_EVENT, getExtras, restoreExtras } from '../../services/storage/extras'
import { initAutoBackup, scheduleAutoBackup } from '../../services/storage/autoBackup'
import { getAllHighlights, replaceAllHighlights } from '../../services/storage/highlights'
import { getAllAnswerFlags, replaceAllAnswerFlags } from '../../services/storage/answerFlags'
import { getCustomCollections, saveCustomCollections } from '../../services/storage/customCollections'
import { getSavedHighScore, saveHighScore } from '../../services/survival'
import { getLessons, saveLessons, validLessons } from '../../services/english/listeningLessons'
import { validateCollection } from '../../utils/validate'
import { getTwinIndex, planTwinSync, refKey } from '../../services/twins'
import { requestPersistenceOnce } from '../../services/storage/persistence'
import { reportStorageError } from '../../services/storage/errors'
import { backupProblem } from '../../services/storage/backupValidate'
import { loadSettings } from '../../services/storage/settings'
import { findDoubles, planDoubleRepair } from '../../services/review/doubles'
import { badgeStore } from '../../services/badges'
import { applyResult, emptyProgress, isMastered, isStudied, reviewReasons } from '../../services/review/srs'
import { collections, isBundledId, progressKey, refreshDataCollections } from '../../data'

interface Ctx {
  loaded: boolean
  progress: Map<string, ProgressRecord>
  activity: ActivityRecord[]
  exams: ExamRecord[]
  /** personal notes, keyed like progress (`collectionId::itemId`) */
  notes: Map<string, NoteRecord>
  /** save a personal note; an empty text deletes it */
  setNote: (collectionId: string, itemId: string, text: string) => void
  addExam: (e: Omit<ExamRecord, 'id'>) => void
  /** wipe progress, activity and exam history of one collection (notes are kept) */
  resetCollection: (collectionId: string) => Promise<void>
  /** drop the progress of a deleted deck, or of one deleted question (activity, exam history and notes are kept) */
  forgetProgress: (collectionId: string, itemId?: string) => void
  get: (collectionId: string, itemId: string) => ProgressRecord | undefined
  /**
   * record a right/wrong outcome (SRS update + activity log); `grade` refines a self-rated flashcard.
   * Returns a function that takes the answer back; it does nothing and returns false when the card was answered again since (a bookmark set meanwhile is kept).
   */
  record: (
    results: { collectionId: string; itemId: string; correct: boolean; grade?: Grade }[],
    kind: ActivityKind,
    opts?: { clearReview?: boolean },
  ) => () => boolean
  toggleReview: (collectionId: string, itemId: string) => void
  /** give every twin of a studied question the schedule of the furthest-along copy; returns how many records changed */
  syncTwinProgress: () => Promise<number>
  /** take out answers that an old bug recorded twice (services/review/doubles.ts); returns how many */
  repairDoubles: () => Promise<number>
  exportBackup: () => BackupFile
  importBackup: (b: BackupFile) => Promise<void>
  resetAll: () => Promise<void>
  summary: Summary
}

export interface Summary {
  collections: number
  items: number
  studied: number
  mastered: number
  needReview: number
}

const ProgressCtx = createContext<Ctx | null>(null)

const noteMap = (list: NoteRecord[]) => new Map(list.map((n) => [n.key, n]))

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [progress, setProgress] = useState<Map<string, ProgressRecord>>(new Map())
  const [activity, setActivity] = useState<ActivityRecord[]>([])
  const [exams, setExams] = useState<ExamRecord[]>([])
  const [notes, setNotes] = useState<Map<string, NoteRecord>>(new Map())
  const ref = useRef(progress)
  ref.current = progress

  // a load or a save can end after the app was closed: the data is stored, but there is no screen left to update
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const loadFromDb = useCallback(() => {
    setLoadError(null)
    db.loadAll()
      .then((d) => {
        if (!mounted.current) return
        setProgress(new Map(d.progress.map((p) => [p.key, p])))
        setActivity(d.activity)
        setExams(d.exams)
        setNotes(noteMap(d.notes))
      })
      .then(() => (mounted.current ? initAutoBackup() : undefined))
      .then(() => mounted.current && setLoaded(true))
      .catch((e: unknown) => {
        if (!mounted.current) return
        console.error(e)
        setLoadError(e instanceof Error ? e.message : String(e))
      })
  }, [])
  useEffect(loadFromDb, [loadFromDb])

  const get = useCallback((c: string, i: string) => ref.current.get(progressKey(c, i)), [])

  const record: Ctx['record'] = useCallback((results, kind, opts) => {
    const next = new Map(ref.current)
    const changed: ProgressRecord[] = []
    const acts: ActivityRecord[] = []
    const ts = new Date().toISOString()
    // read at answer time, so a change in Settings applies from the next answer on
    const scheduler = loadSettings().scheduler
    // the same question in another deck (a "twin") is learned together with this one
    const twins = getTwinIndex(collections)
    const explicit = new Set(results.map((r) => progressKey(r.collectionId, r.itemId)))
    const touched = new Set<string>()
    for (const r of results) {
      // work in the English rooms is not a card: it counts for the daily goal and streak, but has nothing to schedule here
      if (kind === 'listening' || kind === 'reading' || kind === 'speaking' || kind === 'writing') {
        acts.push({ ts, collectionId: r.collectionId, itemId: r.itemId, kind, result: r.correct ? 'correct' : 'incorrect' })
        continue
      }
      const own = { collectionId: r.collectionId, itemId: r.itemId }
      const targets = [own, ...(twins.get(refKey(own)) ?? []).filter((t) => !explicit.has(refKey(t)))]
      targets.forEach((t, n) => {
        const k = refKey(t)
        if (n > 0 && touched.has(k)) return
        touched.add(k)
        // the bookmark flag is personal to one copy: only the copy that was answered is un-bookmarked
        const upd = applyResult(next.get(k) ?? emptyProgress(t.collectionId, t.itemId), r.correct, { ...opts, clearReview: n === 0 ? opts?.clearReview : false, grade: r.grade, scheduler })
        next.set(k, upd)
        changed.push(upd)
        if (n === 0) acts.push({ ts, collectionId: r.collectionId, itemId: r.itemId, kind, result: upd.lastResult ?? 'incorrect' })
      })
    }
    requestPersistenceOnce()
    const before = changed.map((c) => [c.key, ref.current.get(c.key)] as const)
    ref.current = next
    setProgress(next)
    db.putProgress(changed).catch(reportStorageError)
    const saved = db.addActivity(acts).then((s) => {
      if (mounted.current) setActivity((a) => [...a, ...s])
      return s
    })
    saved.catch(reportStorageError)

    return () => {
      const answers = (p?: ProgressRecord) => p && `${p.lastStudied} ${p.correct} ${p.incorrect}`
      if (changed.some((c) => answers(ref.current.get(c.key)) !== answers(c))) return false
      const back = new Map(ref.current)
      const restored = changed.map((c, n) => {
        const now = ref.current.get(c.key)!
        const p = before[n][1]
        if (now.review === c.review) return p
        return { ...(p ?? emptyProgress(c.collectionId, c.itemId)), review: now.review }
      })
      changed.forEach((c, n) => (restored[n] ? back.set(c.key, restored[n]) : back.delete(c.key)))
      ref.current = back
      setProgress(back)
      // the cards at once, so an answer given right after this is written later; the log entry once it has its id
      db.correctHistory(restored.flatMap((p) => p ?? []), [], changed.filter((_, n) => !restored[n]).map((c) => c.key)).catch(reportStorageError)
      saved
        .then(async (s) => {
          const ids = new Set(s.map((a) => a.id!))
          if (mounted.current) setActivity((a) => a.filter((x) => !ids.has(x.id!)))
          await db.correctHistory([], [...ids])
        })
        .catch(reportStorageError)
      return true
    }
  }, [])

  const syncTwinProgress = useCallback(async () => {
    const plan = planTwinSync(ref.current, getTwinIndex(collections))
    if (!plan.length) return 0
    const next = new Map(ref.current)
    plan.forEach((p) => next.set(p.key, p))
    ref.current = next
    setProgress(next)
    await db.putProgress(plan)
    return plan.length
  }, [])

  const toggleReview: Ctx['toggleReview'] = useCallback((c, i) => {
    const k = progressKey(c, i)
    const cur = ref.current.get(k) ?? emptyProgress(c, i)
    const upd = { ...cur, review: !cur.review }
    const next = new Map(ref.current).set(k, upd)
    ref.current = next
    setProgress(next)
    db.putProgress([upd]).catch(reportStorageError)
  }, [])

  const setNote: Ctx['setNote'] = useCallback((c, i, raw) => {
    const key = progressKey(c, i)
    const text = raw.trim()
    setNotes((m) => {
      if ((m.get(key)?.text ?? '') === text) return m
      const next = new Map(m)
      if (text) {
        const note: NoteRecord = { key, collectionId: c, itemId: i, text, updatedAt: new Date().toISOString() }
        next.set(key, note)
        db.putNote(note).catch(reportStorageError)
      } else {
        next.delete(key)
        db.putNote({ key }).catch(reportStorageError)
      }
      return next
    })
  }, [])

  const exportBackup = useCallback(
    (): BackupFile => ({
      app: 'personal-study-hub',
      version: 1,
      exportedAt: new Date().toISOString(),
      progress: [...ref.current.values()],
      activity,
      exams,
      notes: [...notes.values()],
      // everything else the learner made lives in localStorage: it belongs in the backup too
      highlights: getAllHighlights(),
      customCollections: getCustomCollections(),
      listeningLessons: getLessons(),
      survivalHighScore: getSavedHighScore(),
      answerFlags: getAllAnswerFlags(),
      extras: getExtras(),
    }),
    [activity, exams, notes],
  )

  // Keep the auto-backup file (if the user enabled one) in step with every change.
  const exportRef = useRef(exportBackup)
  exportRef.current = exportBackup
  useEffect(() => {
    if (loaded && (progress.size > 0 || notes.size > 0)) scheduleAutoBackup(() => exportRef.current())
  }, [loaded, progress, activity, exams, notes])

  // highlights, uploaded decks and the Survival record are not part of the progress state: they announce changes
  useEffect(() => {
    const events = ['highlights-changed', 'custom-collections-changed', 'listening-lessons-changed', 'survival-highscore-changed', 'answer-flags-changed', EXTRAS_EVENT]
    const onChange = () => {
      if (loaded) scheduleAutoBackup(() => exportRef.current())
    }
    events.forEach((e) => window.addEventListener(e, onChange))
    return () => events.forEach((e) => window.removeEventListener(e, onChange))
  }, [loaded])

  const reload = useCallback(async () => {
    const d = await db.loadAll()
    const m = new Map(d.progress.map((p) => [p.key, p]))
    ref.current = m
    setProgress(m)
    setActivity(d.activity)
    setExams(d.exams)
    setNotes(noteMap(d.notes))
  }, [])

  const repairDoubles = useCallback(async () => {
    // from the database, not from the screen's copy: another tab may have repaired them already
    const saved = await db.loadAll()
    const doubles = findDoubles(saved.activity)
    if (!doubles.length) return 0
    const twins = getTwinIndex(collections)
    const fixed = planDoubleRepair(new Map(saved.progress.map((p) => [p.key, p])), doubles, (k) => (twins.get(k) ?? []).map(refKey))
    await db.correctHistory(fixed, doubles.map((d) => d.id!))
    await reload()
    return doubles.length
  }, [reload])

  const importBackup = useCallback(
    async (b: BackupFile) => {
      const problem = backupProblem(b)
      if (problem) throw new Error(problem)
      // The decks go first: they are the part that may not fit, and nothing else has been replaced yet.
      const oldDecks = getCustomCollections()
      // same rules as an upload: valid, and never shadowing a bundled deck
      if (Array.isArray(b.customCollections) && !saveCustomCollections(b.customCollections.filter((c) => validateCollection(c).ok && !isBundledId(c.id)))) {
        saveCustomCollections(oldDecks)
        throw new Error('Trình duyệt không đủ chỗ cho các bộ tự tải lên trong file, nên chưa khôi phục gì và dữ liệu trên máy vẫn như cũ. Hãy giữ lại file sao lưu và thử trên trình duyệt khác.')
      }
      try {
        // older backups have no notes: keep the current ones in that case
        await db.replaceAll(b.progress, b.activity ?? [], b.exams ?? [], Array.isArray(b.notes) ? b.notes : undefined)
      } catch (e) {
        saveCustomCollections(oldDecks)
        throw e
      }
      refreshDataCollections()
      // older backups lack the sections below: leave what is on this device alone in that case
      if (b.highlights && typeof b.highlights === 'object') replaceAllHighlights(b.highlights as never)
      let complete = !Array.isArray(b.listeningLessons) || saveLessons(validLessons(b.listeningLessons))
      if (typeof b.survivalHighScore === 'number') saveHighScore(b.survivalHighScore)
      if (b.answerFlags && typeof b.answerFlags === 'object') replaceAllAnswerFlags(b.answerFlags)
      try {
        restoreExtras(b.extras)
      } catch {
        complete = false
      }
      await reload()
      if (!complete) throw new Error('Đã khôi phục tiến độ và bộ học, nhưng bộ nhớ trình duyệt đầy nên thiếu bài nghe hoặc cài đặt, bản nháp. Hãy giữ lại file sao lưu, xóa bớt bộ tự tải lên rồi khôi phục lại.')
    },
    [reload],
  )

  const resetAll = useCallback(async () => {
    await db.clearAll()
    badgeStore.set(null)
    ref.current = new Map()
    setProgress(new Map())
    setActivity([])
    setExams([])
  }, [])

  const addExam: Ctx['addExam'] = useCallback((e) => {
    db.addExam(e)
      .then((saved) => setExams((x) => [...x, saved]))
      .catch(reportStorageError)
  }, [])

  const resetCollection = useCallback(
    async (collectionId: string) => {
      await db.deleteCollectionData(collectionId)
      await reload()
    },
    [reload],
  )

  const forgetProgress = useCallback((collectionId: string, itemId?: string) => {
    const next = new Map([...ref.current].filter(([, p]) => p.collectionId !== collectionId || (itemId !== undefined && p.itemId !== itemId)))
    ref.current = next
    setProgress(next)
    db.deleteProgress(collectionId, itemId).catch(reportStorageError)
  }, [])

  const summary = useMemo<Summary>(() => {
    const now = new Date()
    let items = 0
    let studied = 0
    let mastered = 0
    let needReview = 0
    for (const c of collections)
      for (const it of c.items) {
        items++
        const p = progress.get(progressKey(c.id, it.id))
        if (isStudied(p)) studied++
        if (isMastered(p)) mastered++
        if (reviewReasons(p, now).length) needReview++
      }
    return { collections: collections.length, items, studied, mastered, needReview }
  }, [progress])

  const value = useMemo(
    () => ({ loaded, progress, activity, exams, notes, setNote, addExam, resetCollection, forgetProgress, get, record, toggleReview, syncTwinProgress, repairDoubles, exportBackup, importBackup, resetAll, summary }),
    [loaded, progress, activity, exams, notes, setNote, addExam, resetCollection, forgetProgress, get, record, toggleReview, syncTwinProgress, repairDoubles, exportBackup, importBackup, resetAll, summary],
  )
  return (
    <ProgressCtx.Provider value={value}>
      {loadError === null ? (
        children
      ) : (
        <LoadError
          message={loadError}
          onRetry={loadFromDb}
          onContinue={() => {
            db.refuseWrites()
            setLoadError(null)
            setLoaded(true)
          }}
        />
      )}
    </ProgressCtx.Provider>
  )
}

export function useProgress() {
  const c = useContext(ProgressCtx)
  if (!c) throw new Error('useProgress outside provider')
  return c
}

export function collectionStats(collectionId: string, itemIds: string[], progress: Map<string, ProgressRecord>) {
  let mastered = 0
  let studied = 0
  let need = 0
  const now = new Date()
  for (const id of itemIds) {
    const p = progress.get(progressKey(collectionId, id))
    if (isMastered(p)) mastered++
    if (isStudied(p)) studied++
    if (reviewReasons(p, now).length) need++
  }
  return { total: itemIds.length, mastered, studied, need }
}
