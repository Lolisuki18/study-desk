// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Collection } from '../../types'
import { getCollection, refreshDataCollections } from '../../data'
import { getCustomCollections, saveCustomCollections } from '../../services/storage/customCollections'
import { TEMPLATES } from '../../services/templates/examples'
import { ItemEditDialog } from './ItemEditDialog'
import { ToastProvider } from './index'

const deck = (type: string) => structuredClone(TEMPLATES.find((t) => t.id === type)!.data) as Collection
beforeEach(() => {
  saveCustomCollections(TEMPLATES.map((t) => deck(t.id)))
  refreshDataCollections()
})
afterEach(cleanup)

const onClose = vi.fn()
const open = (c: Collection, n = 0) => {
  onClose.mockClear()
  render(<ToastProvider><ItemEditDialog collection={c} item={c.items[n]} onClose={onClose} /></ToastProvider>)
}
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

it('changes the right answer, the wording and the explanation, and nothing else', () => {
  const c = deck('multiple-choice')
  open(c)
  fireEvent.click(screen.getByLabelText('A là đáp án đúng'))
  save()
  expect(screen.getByRole('alert').textContent).toContain('chưa có đáp án đúng')
  expect(getCustomCollections().find((x) => x.id === c.id)).toEqual(c)

  fireEvent.click(screen.getByLabelText('D là đáp án đúng'))
  fireEvent.click(screen.getByLabelText('B là đáp án đúng'))
  type('Phương án B', 'Phương án đã sửa')
  type(/^Giải thích/, '')
  save()
  expect(onClose).toHaveBeenCalled()
  const { explanation: _, ...content } = c.items[0].content as { explanation?: string; options: { key: string; text: string }[] }
  const options = content.options.map((o) => (o.key === 'B' ? { ...o, text: 'Phương án đã sửa' } : o))
  expect(getCollection(c.id)).toEqual({ ...c, items: [{ ...c.items[0], content: { ...content, options, answer: 'BD' } }, ...c.items.slice(1)] })
})

it.each(TEMPLATES.map((t) => t.id))('saving a %s item without a change leaves it as it was', (id) => {
  const c = deck(id)
  open(c)
  save()
  expect(getCustomCollections().find((x) => x.id === c.id)).toEqual(c)
})

it('adds a question at the end, without the options left blank', () => {
  const c = deck('multiple-choice')
  render(<ToastProvider><ItemEditDialog collection={c} onClose={onClose} /></ToastProvider>)
  const add = () => fireEvent.click(screen.getByRole('button', { name: 'Thêm vào bộ' }))
  type('Câu hỏi', 'Câu mới?')
  type('Phương án A', 'một')
  type('Phương án B', 'hai')
  add()
  expect(screen.getByRole('alert').textContent).toContain('chưa có đáp án đúng')
  fireEvent.click(screen.getByLabelText('B là đáp án đúng'))
  add()
  const items = getCollection(c.id)!.items
  expect(items.slice(0, -1)).toEqual(c.items)
  expect(items.at(-1)).toMatchObject({ type: 'multiple-choice', content: { question: 'Câu mới?', options: [{ key: 'A', text: 'một' }, { key: 'B', text: 'hai' }], answer: 'B' } })
})

it('never picks the answer of a new true / false question', () => {
  const c = deck('true-false')
  render(<ToastProvider><ItemEditDialog collection={c} onClose={onClose} /></ToastProvider>)
  type('Mệnh đề', 'Mệnh đề mới')
  fireEvent.click(screen.getByRole('button', { name: 'Thêm vào bộ' }))
  expect(screen.getByRole('alert').textContent).toContain('Đúng hoặc Sai')
  expect(getCollection(c.id)).toEqual(c)
})

it('does not bring back a deck that was deleted meanwhile', () => {
  const c = deck('theory')
  open(c)
  saveCustomCollections([])
  save()
  expect(screen.getByRole('alert').textContent).toContain('không còn trong bộ học')
  expect(getCustomCollections()).toEqual([])
})
