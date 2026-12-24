// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import type { ExamRecord } from '../../types'
import { ToastProvider } from '../../components/ui'
import { badgeStore, computeBadges } from '../../services/badges'
import { mergeExtras } from '../../services/storage/extras'
import { ProgressProvider, useProgress } from './ProgressContext'
import { BadgeWatcher } from './useBadges'

afterEach(cleanup)
const exam = (score10: number, total = 20): ExamRecord => ({ ts: '2026-01-10T08:00:00.000Z', collectionId: 'c', title: 'T', total, correct: 0, score10, durationSec: 60 })
const base = { progress: new Map(), activity: [], exams: [], studiedCount: 0, masteredCount: 0, starredCount: 0, dailyGoal: 10 }
const tierOf = (id: string, s: Partial<Parameters<typeof computeBadges>[0]>, reached?: Record<string, number>) => computeBadges({ ...base, ...s }, reached).find((b) => b.id === id)

it('gives a tier when its target is reached, aims at the next, and never takes one back', () => {
  expect(tierOf('master', { masteredCount: 49 })).toMatchObject({ tier: 0, target: 50 })
  expect(tierOf('master', { masteredCount: 50 })).toMatchObject({ tier: 1, target: 100 })
  expect(tierOf('master', { masteredCount: 500 })).toMatchObject({ tier: 3, target: 200 })
  expect(tierOf('master', { masteredCount: 40 }, { master: 2 })).toMatchObject({ tier: 2, target: 200 })
  // a three-question exam does not count
  expect(tierOf('perfect', { exams: [exam(10, 3)] })?.tier).toBe(0)
  expect(tierOf('perfect', { exams: [exam(10)] })?.tier).toBe(1)
  expect(JSON.parse(mergeExtras({ 'psh.badges': '{"a":1,"b":3}' }, { 'psh.badges': '{"a":2,"b":1,"c":1}' })['psh.badges'])).toEqual({ a: 2, b: 3, c: 1 })
})

it('takes stock silently the first time, then announces a new badge once', async () => {
  let api!: ReturnType<typeof useProgress>
  const Probe = () => ((api = useProgress()), null)
  render(<ToastProvider><ProgressProvider><Probe /><BadgeWatcher /></ProgressProvider></ToastProvider>)
  await waitFor(() => expect(badgeStore.get()).toMatchObject({ high_score: 0 }))
  expect(screen.queryByText(/Huy hiệu mới/)).toBeNull()
  act(() => api.addExam(exam(8.5)))
  expect(await screen.findByText('Huy hiệu mới: Phong độ đỉnh cao (Đồng)')).toBeTruthy()
  act(() => api.addExam(exam(9)))
  await waitFor(() => expect(api.exams).toHaveLength(2))
  expect(screen.getAllByText(/Huy hiệu mới/)).toHaveLength(1)
})
