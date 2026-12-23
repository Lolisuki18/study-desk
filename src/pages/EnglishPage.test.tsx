// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { ProgressProvider } from '../features/learning/ProgressContext'
import { getMyWords } from '../services/english/myWords'
import { saveCustomCollections } from '../services/storage/customCollections'
import EnglishPage from './EnglishPage'

vi.mock('../utils/confetti', () => ({ fireConfetti: () => {} }))
beforeEach(() => {
  localStorage.clear()
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
  saveCustomCollections([])
})
afterEach(cleanup)

let address = ''
function Address() {
  const l = useLocation()
  address = l.pathname + l.search
  return null
}
const mount = async (url: string) => {
  render(
    <MemoryRouter initialEntries={[url]}>
      <ToastProvider>
        <ProgressProvider>
          <EnglishPage />
          <Address />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  await act(async () => {})
}

it('opens the room named in the address, and the word list for an unknown one', async () => {
  await mount('/english?tab=reading')
  expect(screen.getByText('Phòng Đọc IELTS')).toBeTruthy()
  cleanup()
  await mount('/english?tab=khong-co')
  expect(screen.getByText('Bộ từ').getAttribute('aria-current')).toBe('true')
})

it('saves a word selected in a passage, with its sentence, and lists it', async () => {
  await mount('/english?tab=reading')
  const p = [...document.querySelectorAll('p')].find((x) => x.textContent!.length > 200)!
  const word = /[a-z]{8,}/.exec(p.textContent!)!
  const range = document.createRange()
  range.setStart(p.firstChild!, word.index)
  range.setEnd(p.firstChild!, word.index + word[0].length)
  range.getBoundingClientRect = () => new DOMRect(10, 10, 50, 10)
  window.getSelection()!.removeAllRanges()
  window.getSelection()!.addRange(range)
  fireEvent.click(await waitFor(() => screen.getByRole('button', { name: 'Lưu từ' }), { timeout: 4000 }))
  fireEvent.change(screen.getByLabelText('Nghĩa'), { target: { value: 'nghĩa thử' } })
  fireEvent.click(screen.getByRole('button', { name: 'Lưu từ' }))
  expect(getMyWords()[0].content).toMatchObject({ term: word[0], meaning: 'nghĩa thử' })
  expect(getMyWords()[0].content.example).toContain(word[0])
  fireEvent.click(screen.getByText('Từ vựng', { selector: 'nav button' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sổ từ của tôi (1)' }))
  expect(screen.getByText('Học 1 từ')).toBeTruthy()
  fireEvent.click(screen.getByLabelText(`Xoá ${word[0]}`))
  fireEvent.click(screen.getByText('Xoá'))
  expect(screen.getByText('Sổ từ còn trống.')).toBeTruthy()
})

it('keeps the open exercise in the address, so a reload opens it again', async () => {
  await mount('/english?tab=reading')
  fireEvent.click(screen.getByRole('button', { name: /^Passage 2/ }))
  const title = screen.getByRole('heading', { level: 3 }).textContent
  cleanup()
  await mount(address)
  expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(title)
  cleanup()

  await mount('/english?tab=speaking')
  fireEvent.click(screen.getByRole('button', { name: 'Shadowing' }))
  cleanup()
  await mount(address)
  expect(screen.getByLabelText('Câu của bạn')).toBeTruthy()
  cleanup()

  await mount('/english?tab=writing&bai=da-xoa') // a deleted one: the first exercise
  expect(address).not.toContain('da-xoa')
})
