// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { getLessons, saveLessons } from '../services/english/listeningLessons'
import { getTasks, saveTasks } from '../services/english/englishTasks'
import { SAMPLES } from '../services/english/englishFiles'
import { getCustomCollections, saveCustomCollections } from '../services/storage/customCollections'
import { fixtureDecks } from '../test/fixtures'
import ImportPage from './ImportPage'

beforeEach(() => void saveLessons([]))
afterEach(cleanup)

const paste = (data: unknown) => fireEvent.change(screen.getByPlaceholderText('Dán nội dung JSON vào đây...'), { target: { value: JSON.stringify(data) } })

it('adds, lists and deletes a listening lesson', () => {
  render(
    <MemoryRouter>
      <ToastProvider>
        <ImportPage />
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByText('Tải lên file JSON'))
  paste({ title: 'Của tôi', dictation: [{ text: '' }] })
  expect(screen.getByText(/dictation, câu 1: thiếu "text"/)).toBeTruthy()
  expect(screen.queryByText('Lưu bài nghe')).toBeNull()

  paste({ title: 'Của tôi', dictation: [{ text: 'Hello there.' }] })
  fireEvent.click(screen.getByText('Lưu bài nghe'))
  expect(getLessons().map((l) => l.title)).toEqual(['Của tôi'])
  expect(screen.getByText(/Bộ tự tải lên \(1\)/)).toBeTruthy()
  expect(screen.getByText('Học ngay')).toBeTruthy()

  fireEvent.click(screen.getByLabelText('Xóa bài nghe Của tôi'))
  fireEvent.click(screen.getByText('Xóa vĩnh viễn'))
  expect(getLessons()).toEqual([])
})

it('asks before a file replaces an uploaded deck, and can keep both', () => {
  const [first, second] = fixtureDecks()
  const other = { ...second, id: first.id }
  saveCustomCollections([first])
  render(
    <MemoryRouter>
      <ToastProvider>
        <ImportPage />
      </ToastProvider>
    </MemoryRouter>,
  )
  const upload = () => {
    fireEvent.click(screen.getByText('Tải lên file JSON'))
    paste(other)
    expect(screen.queryByText(/Lưu vào bộ học/)).toBeNull()
  }
  upload()
  expect(getCustomCollections()).toEqual([first])
  fireEvent.click(screen.getByRole('button', { name: 'Lưu thành bộ mới' }))
  expect(getCustomCollections().map((c) => [c.id, c.title])).toEqual([[`${first.id}-2`, second.title], [first.id, first.title]])
  upload()
  fireEvent.click(screen.getByRole('button', { name: 'Lưu thành bộ mới' }))
  expect(getCustomCollections()[0]).toMatchObject({ id: `${first.id}-3`, title: `${second.title} (3)` })
  upload()
  fireEvent.click(screen.getByRole('button', { name: 'Cập nhật bộ cũ' }))
  expect(getCustomCollections().find((c) => c.id === first.id)).toEqual(other)
  saveCustomCollections([])
})

it('recognises a reading task, saves, lists and deletes it', () => {
  saveTasks([])
  render(
    <MemoryRouter>
      <ToastProvider>
        <ImportPage />
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByText('Tải lên file JSON'))
  paste(SAMPLES.reading)
  fireEvent.click(screen.getByText('Lưu bài đọc'))
  expect(screen.getByText(/Bộ tự tải lên \(1\)/)).toBeTruthy()
  fireEvent.click(screen.getByLabelText(/^Xóa bài đọc/))
  fireEvent.click(screen.getByText('Xóa vĩnh viễn'))
  expect(getTasks()).toEqual([])
})
