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
  render(<ToastProvider><ItemEditDialog collectionId={c.id} item={c.items[n]} onClose={onClose} /></ToastProvider>)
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

it('does not bring back a deck that was deleted meanwhile', () => {
  const c = deck('theory')
  open(c)
  saveCustomCollections([])
  save()
  expect(screen.getByRole('alert').textContent).toContain('không còn trong bộ học')
  expect(getCustomCollections()).toEqual([])
})
