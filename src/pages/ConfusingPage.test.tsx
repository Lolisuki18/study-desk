// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const entry = (id: string) => ({ collection: { id: 'thu', title: 'Bộ thử' }, item: { id, type: 'true-false', content: { statement: `Câu ${id}`, answer: true } } })
vi.mock('../services/confusables', () => ({
  findConfusablePairs: () => Array.from({ length: 23 }, (_, i) => ({ a: entry(`${i}a`), b: entry(`${i}b`), similarity: 0.5 })),
  interleavePairs: () => [],
}))
const { default: ConfusingPage } = await import('./ConfusingPage')
const { ProgressProvider } = await import('../features/learning/ProgressContext')

afterEach(cleanup)

it('shows ten pairs at a time, down to the last one', async () => {
  render(<MemoryRouter><ProgressProvider><ConfusingPage /></ProgressProvider></MemoryRouter>)
  fireEvent.click(await screen.findByText('Hiện thêm 10 cặp (còn 13)'))
  expect(screen.queryByText('Câu 20a')).toBeNull()
  fireEvent.click(screen.getByText('Hiện thêm 3 cặp (còn 3)'))
  expect(screen.getByText('Câu 22b')).toBeTruthy()
  expect(screen.queryByText(/Hiện thêm/)).toBeNull()
})
