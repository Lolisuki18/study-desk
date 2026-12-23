// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../features/learning/ProgressContext'
import * as db from '../services/storage/db'
import { ToastProvider } from '../components/ui'
import StatsPage from './StatsPage'

afterEach(cleanup)
const mount = () => render(<MemoryRouter><ProgressProvider><ToastProvider><StatsPage /></ToastProvider></ProgressProvider></MemoryRouter>)

it('invites a new learner to start, and shows the figures (badges last) once there is something to count', async () => {
  mount()
  expect((await screen.findByRole('link', { name: 'Học ngay' })).getAttribute('href')).toBe('/today')
  expect(screen.queryByText('Đã thuộc')).toBeNull()
  cleanup()

  await db.addActivity([{ ts: new Date().toISOString(), collectionId: 'topic-city', itemId: 'urban', kind: 'quiz', result: 'correct' }])
  mount()
  const headings = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
  expect(headings.at(-1)).toContain('Huy hiệu')
  expect(screen.queryByRole('link', { name: 'Học ngay' })).toBeNull()
})
