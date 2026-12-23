// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { getLessons, saveLessons } from '../services/english/listeningLessons'
import { getTasks, saveTasks } from '../services/english/englishTasks'
import { SAMPLES } from '../services/english/englishFiles'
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
