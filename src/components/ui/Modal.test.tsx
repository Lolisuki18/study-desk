// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Modal } from './Modal'

afterEach(cleanup)

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Mở</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Hộp thử">
        <button>Một</button>
        <button>Hai</button>
      </Modal>
    </>
  )
}

describe('modal keyboard behaviour', () => {
  it('moves focus into the dialog when it opens', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('Mở'))
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
  })

  it('keeps Tab inside the dialog, in both directions', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('Mở'))
    const close = screen.getByRole('button', { name: 'Đóng' })
    const two = screen.getByText('Hai')
    two.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(two)
  })

  it('gives focus back to the button that opened it', () => {
    render(<Harness />)
    const opener = screen.getByText('Mở')
    opener.focus()
    fireEvent.click(opener)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('the close button has a name for screen readers', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('Mở'))
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeTruthy()
  })
})
