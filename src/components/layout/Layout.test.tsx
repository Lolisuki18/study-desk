// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { ProgressProvider } from '../../features/learning/ProgressContext'
import Layout from './Layout'

afterEach(cleanup)

function Page() {
  const navigate = useNavigate()
  return (
    <>
      <Link to="/two">to two</Link>
      <Link to="/two?bai=x">same page</Link>
      <button onClick={() => navigate(-1)}>back</button>
    </>
  )
}

it('opens a new page at its top, but leaves the place alone within a page and when going back', async () => {
  const scrollTo = vi.fn()
  window.scrollTo = scrollTo as never
  render(
    <MemoryRouter initialEntries={['/one']}>
      <ProgressProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="*" element={<Page />} />
          </Route>
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
  const link = await screen.findByText('to two', {}, { timeout: 10000 }) // the saved data loads first, slowly on a busy machine
  expect(scrollTo).not.toHaveBeenCalled()
  fireEvent.click(link)
  expect(scrollTo).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByText('same page'))
  fireEvent.click(screen.getByText('back'))
  fireEvent.click(screen.getByText('back'))
  expect(scrollTo).toHaveBeenCalledTimes(1)
})
