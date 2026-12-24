// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProgressProvider } from '../features/learning/ProgressContext'
import { ToastProvider } from '../components/ui'
import { ItemEditHost } from '../components/ui/ItemEditDialog'
import { refreshDataCollections } from '../data'
import { saveCustomCollections } from '../services/storage/customCollections'
import { fixtureDecks } from '../test/fixtures'
import SearchPage from './SearchPage'
import CollectionDetail from './CollectionDetail'

afterEach(cleanup)
const mount = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <ToastProvider>
          <ItemEditHost />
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
  for (const word of tags.map((t) => t.textContent!)) {
    fireEvent.click(screen.getByRole('button', { name: word }))
    expect(screen.queryByText(/Không tìm thấy/), word).toBeNull()
    expect(screen.getByText(/Tìm thấy/)).toBeTruthy()
    expect(screen.queryByText('Gợi ý:')).toBeNull()
    fireEvent.click(screen.getByLabelText('Xoá từ khoá'))
  }
})

it('a question of an uploaded deck is corrected from its search result; a bundled one is not', async () => {
  const deck = fixtureDecks()[0]
  saveCustomCollections([deck])
  refreshDataCollections()
  mount(`/search?q=${encodeURIComponent('số 001')}`)
  fireEvent.click((await screen.findAllByLabelText('Mở rộng'))[0])
  fireEvent.click(screen.getByText('Sửa câu này'))
  fireEvent.change(screen.getByLabelText('Câu hỏi'), { target: { value: 'Câu số 001 đã sửa' } })
  fireEvent.click(screen.getByText('Lưu thay đổi'))
  expect(screen.getByText('Câu số 001 đã sửa')).toBeTruthy()
  cleanup()
  saveCustomCollections([])
  refreshDataCollections()

  mount('/search?q=congestion')
  fireEvent.click((await screen.findAllByLabelText('Mở rộng'))[0])
  expect(screen.getByText('Nghi đáp án sai')).toBeTruthy()
  expect(screen.queryByText('Sửa câu này')).toBeNull()
})

it('shows the meaning of each word of a deck, and finds a word by it', async () => {
  mount('/collections/topic-city')
  expect(await screen.findByText('sự tắc nghẽn')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Tìm trong bộ học này'), { target: { value: 'tac nghen' } })
  expect(screen.getByText('congestion')).toBeTruthy()
  expect(screen.queryByText('commute')).toBeNull()
})
