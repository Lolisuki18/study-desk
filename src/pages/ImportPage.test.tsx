// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../components/ui'
import { getLessons, saveLessons } from '../services/english/listeningLessons'
import { getTasks, saveTasks } from '../services/english/englishTasks'
import { SAMPLES } from '../services/english/englishFiles'
import { getCustomCollections, saveCustomCollections } from '../services/storage/customCollections'
import { fixtureDecks } from '../test/fixtures'
import { ProgressProvider, useProgress } from '../features/learning/ProgressContext'
import { liveProgress, refreshDataCollections } from '../data'
import { loadAll } from '../services/storage/db'
import ImportPage from './ImportPage'

beforeEach(() => void saveLessons([]))
afterEach(cleanup)

const paste = (data: unknown) => fireEvent.change(screen.getByPlaceholderText('Dán nội dung JSON vào đây...'), { target: { value: JSON.stringify(data) } })

it('adds, lists and deletes a listening lesson', () => {
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <ImportPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByText('Tải lên file'))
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
        <ProgressProvider>
          <ImportPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  const upload = () => {
    fireEvent.click(screen.getByText('Tải lên file'))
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

it('deleting a deck deletes its progress, and only its own; the study days stay', async () => {
  const [first, second] = fixtureDecks()
  saveCustomCollections([first, second])
  refreshDataCollections()
  let api!: ReturnType<typeof useProgress>
  const Probe = () => {
    api = useProgress()
    return null
  }
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <Probe />
          <ImportPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  await waitFor(() => expect(api.loaded).toBe(true))
  act(() => {
    for (const c of [first, second]) api.record([{ collectionId: c.id, itemId: c.items[0].id, correct: true }], 'quiz')
  })
  await waitFor(() => expect(api.activity).toHaveLength(2))
  fireEvent.click(screen.getByText(/Bộ tự tải lên/))
  fireEvent.click(screen.getByLabelText(`Xóa bộ ${first.title}`))
  fireEvent.click(screen.getByText('Xóa vĩnh viễn'))
  expect([...api.progress.values()].map((p) => p.collectionId)).toEqual([second.id])
  await waitFor(async () => expect((await loadAll()).progress.map((p) => p.collectionId)).toEqual([second.id]))
  expect((await loadAll()).activity).toHaveLength(2)

  // a record left behind by an old backup is not counted
  act(() => void saveCustomCollections([]))
  refreshDataCollections()
  expect(api.progress.size).toBe(1)
  expect(liveProgress(api.progress)).toEqual([])
})

it('recognises a reading task, saves, lists and deletes it', () => {
  saveTasks([])
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <ImportPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByText('Tải lên file'))
  paste(SAMPLES.reading)
  fireEvent.click(screen.getByText('Lưu bài đọc'))
  expect(screen.getByText(/Bộ tự tải lên \(1\)/)).toBeTruthy()
  fireEvent.click(screen.getByLabelText(/^Xóa bài đọc/))
  fireEvent.click(screen.getByText('Xóa vĩnh viễn'))
  expect(getTasks()).toEqual([])
})

it('adds a spreadsheet to an uploaded deck and keeps the ids of the words already there', async () => {
  const deck = { id: 'tu-cua-toi', title: 'Từ của tôi', subject: 'Anh', description: '-', contentType: 'vocabulary' as const, items: [{ id: 'cu', type: 'vocabulary' as const, content: { term: 'tall', meaning: 'cao', example: 'He is tall.' } }] }
  saveCustomCollections([deck])
  render(
    <MemoryRouter>
      <ToastProvider>
        <ProgressProvider>
          <ImportPage />
        </ProgressProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByText('Tải lên file'))
  const upload = (name: string, text: string) => {
    const file = new File([text], name)
    file.arrayBuffer = async () => new TextEncoder().encode(text).buffer as ArrayBuffer // jsdom may lack it
    fireEvent.change(screen.getByLabelText('Chọn file Excel, CSV hoặc JSON'), { target: { files: [file] } })
  }
  // another name: a new deck unless the learner says otherwise
  upload('tuan 2.csv', 'Từ,Nghĩa\ntall,cao lớn\nthin,gầy')
  await screen.findByText('Lưu thành bộ học mới')
  // the name the download gave it, with the browser's " (1)"
  upload('tu-cua-toi (1).csv', 'Từ,Nghĩa\ntall,cao lớn\nthin,gầy')
  fireEvent.click(await screen.findByText('Lưu vào bộ này'))
  const saved = getCustomCollections()
  expect(saved).toHaveLength(1)
  expect(saved[0].items.map((i) => i.content)).toEqual([
    { term: 'tall', meaning: 'cao lớn', example: 'He is tall.' },
    { term: 'thin', meaning: 'gầy' },
  ])
  expect(saved[0].items[0].id).toBe('cu')
  saveCustomCollections([])
})
