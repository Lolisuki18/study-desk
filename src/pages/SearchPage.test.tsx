// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProgressProvider } from '../features/learning/ProgressContext'
import { ToastProvider } from '../components/ui'
import SearchPage from './SearchPage'
import CollectionDetail from './CollectionDetail'

afterEach(cleanup)
const mount = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <ToastProvider>
          <Routes>
            <Route path="/search" element={<SearchPage />} />
            <Route path="/collections/:id" element={<CollectionDetail />} />
          </Routes>
        </ToastProvider>
      </ProgressProvider>
    </MemoryRouter>,
  )

it('only suggests words that the bundled decks contain', async () => {
  mount('/search')
  const tags = within((await screen.findByText('Gợi ý:')).closest('div')!).getAllByRole('button')
  expect(tags.length).toBeGreaterThan(0)
  for (const tag of tags) {
    fireEvent.click(tag)
    expect(screen.queryByText(/Không tìm thấy/), tag.textContent!).toBeNull()
    expect(screen.getByText(/Tìm thấy/)).toBeTruthy()
  }
})

it('shows the meaning of each word of a deck, and finds a word by it', async () => {
  mount('/collections/topic-city')
  expect(await screen.findByText('sự tắc nghẽn')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Tìm trong bộ học này'), { target: { value: 'tac nghen' } })
  expect(screen.getByText('congestion')).toBeTruthy()
  expect(screen.queryByText('commute')).toBeNull()
})
