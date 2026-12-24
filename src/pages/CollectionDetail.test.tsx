// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { ProgressProvider } from '../features/learning/ProgressContext'
import * as db from '../services/storage/db'
import { applyResult, emptyProgress } from '../services/review/srs'
import CollectionDetail from './CollectionDetail'

afterEach(cleanup)

it('"Học lại từ đầu" asks, clears the cards of this deck only, and keeps the log the streak is built on', async () => {
  await db.putProgress([applyResult(emptyProgress('topic-city', 'city-001'), true), applyResult(emptyProgress('topic-health', 'x'), true)])
  await db.addActivity([{ ts: new Date().toISOString(), collectionId: 'topic-city', itemId: 'city-001', kind: 'flashcard', result: 'correct' }])
  await db.addExam({ ts: new Date().toISOString(), collectionId: 'topic-city', title: 'T', total: 10, correct: 5, score10: 5, durationSec: 60 })
  render(
    <MemoryRouter initialEntries={['/collections/topic-city']}>
      <ToastProvider><ProgressProvider><Routes><Route path="/collections/:id" element={<CollectionDetail />} /></Routes></ProgressProvider></ToastProvider>
    </MemoryRouter>,
  )
  await screen.findByText('Đã biết')
  fireEvent.click(screen.getByRole('button', { name: 'Học lại từ đầu' }))
  const dialog = screen.getByRole('dialog')
  expect(dialog.textContent).toContain('Chuỗi ngày học')
  expect((await db.loadAll()).progress).toHaveLength(2)
  fireEvent.click([...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Học lại từ đầu')!)
  await waitFor(() => expect(screen.queryByText('Đã biết')).toBeNull())
  await waitFor(async () => expect((await db.loadAll()).progress.map((p) => p.collectionId)).toEqual(['topic-health']))
  const saved = await db.loadAll()
  expect([saved.activity.length, saved.exams.length]).toEqual([1, 1])
})
