// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Item } from '../../types'
import { DeckPrint, usePrintSheet } from './DeckPrint'

afterEach(cleanup)

const items: Item[] = [
  { id: '1', type: 'multiple-choice', content: { question: 'Thủ đô?', options: [{ key: 'A', text: 'Huế' }, { key: 'B', text: 'Hà Nội' }], answer: 'B' } },
  { id: '2', type: 'true-false', content: { statement: 'Nước sôi ở 100 độ.', answer: true } },
  { id: '3', type: 'vocabulary', content: { term: 'tall', meaning: 'cao' } },
]
function Host() {
  const [open, setOpen] = useState(true)
  return <DeckPrint open={open} title="Bộ thử" items={items} onClose={() => setOpen(false)} />
}

it('prints the test without its answers; they are on the last page', () => {
  let paper = ''
  let dialog = true
  window.print = vi.fn(() => {
    paper = screen.getByTestId('print-sheet').textContent!
    dialog = !!screen.queryByRole('dialog')
  })
  render(<Host />)
  fireEvent.click(screen.getByText('In hoặc lưu PDF'))
  expect(dialog).toBe(false) // the dialog is not on the paper
  const [test, answers] = paper.split('Đáp án: ')
  expect(test).toContain('Câu 1. Thủ đô?')
  expect(test).toContain('tall')
  expect(test).not.toContain('cao')
  expect(answers).toMatch(/1\. B2\. Đúng1\. tall: cao/)
})

it('can print the meanings beside the words', () => {
  window.print = vi.fn()
  render(<Host />)
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByText('In hoặc lưu PDF'))
  expect(screen.getByRole('table').textContent).toContain('cao')
})

it('prints the new paper each time, never the one before', () => {
  const papers: string[] = []
  window.print = vi.fn(() => void papers.push(screen.getByTestId('print-sheet').querySelector('ol')!.textContent!))
  function Exam() {
    const { print, sheet } = usePrintSheet()
    return <>{sheet}{[0, 1].map((n) => <button key={n} onClick={() => print({ title: 'Đề', items: [items[n]], blank: true })}>{`đề ${n}`}</button>)}</>
  }
  render(<Exam />)
  fireEvent.click(screen.getByText('đề 0'))
  fireEvent.click(screen.getByText('đề 1'))
  expect(papers[0]).toContain('Thủ đô?')
  expect(papers[1]).toContain('Nước sôi')
  expect(papers[1]).not.toContain('Thủ đô?')
})
