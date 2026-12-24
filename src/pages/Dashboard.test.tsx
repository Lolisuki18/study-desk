// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { collections, recentDecks, refreshDataCollections, uploadedFirst } from '../data'
import { ProgressProvider } from '../features/learning/ProgressContext'
import { saveCustomCollections } from '../services/storage/customCollections'
import { fixtureDecks } from '../test/fixtures'
import Dashboard from './Dashboard'

afterEach(cleanup)
// made-up decks, so that there are always more than four
saveCustomCollections(fixtureDecks().flatMap((d) => [d, { ...d, id: `${d.id}-2` }]))
refreshDataCollections()

it('puts the decks studied last first, each once, and skips decks that are gone', () => {
  const [a, b] = [collections[collections.length - 1], collections[collections.length - 2]]
  const ids = recentDecks([a.id, b.id, a.id, b.id, 'deleted'].map((collectionId) => ({ collectionId }))).map((c) => c.id)
  expect(ids.slice(0, 2)).toEqual([b.id, a.id])
  expect(new Set(ids).size).toBe(4)
  expect(recentDecks([])).toEqual(uploadedFirst().slice(0, 4))
})

it('shows four decks and the way to all of them', async () => {
  render(<MemoryRouter><ToastProvider><ProgressProvider><Dashboard /></ProgressProvider></ToastProvider></MemoryRouter>)
  expect((await screen.findByText(`Xem tất cả (${collections.length})`)).getAttribute('href')).toBe('/collections')
  const decks = screen.getByText('Bộ học gần đây').closest('section')!
  expect(decks.querySelectorAll('h3')).toHaveLength(4)
})
