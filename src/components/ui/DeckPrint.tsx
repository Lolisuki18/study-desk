import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Printer } from 'lucide-react'
import type { Item } from '../../types'
import { previewOf } from '../../utils/preview'
import { Button, Modal } from '.'

const isQuestion = (i: Item) => i.type === 'multiple-choice' || i.type === 'true-false'

/**
 * Prints items as a paper test: questions first, a table for the words, the answers on a page of their own.
 * Put `sheet` beside the page, and the rest of the page inside `print:hidden`. `before` runs in the same step (close a dialog).
 */
export function usePrintSheet() {
  // stays after printing: some phones build the preview after window.print() has returned
  const [content, setContent] = useState<SheetContent | null>(null)
  const print = (next: SheetContent, before?: () => void) => {
    // the sheet must be in the page before the browser takes its picture
    flushSync(() => {
      setContent(next)
      before?.()
    })
    window.print()
  }
  return { print, sheet: content && <Sheet {...content} /> }
}

interface SheetContent {
  title: string
  items: Item[]
  /** leave the meanings out of the table; they go to the answer page */
  blank: boolean
}

/** The dialog of the deck page. */
export function DeckPrint({ open, title, items, onClose }: { open: boolean; title: string; items: Item[]; onClose: () => void }) {
  const [blank, setBlank] = useState(true)
  const { print, sheet } = usePrintSheet()
  const words = items.filter((i) => !isQuestion(i)).length

  return (
    <>
      <Modal open={open} onClose={onClose} title="In bộ học">
        <div className="space-y-4 text-sm text-ink">
          <p>
            Sẽ in <b>{items.length}</b> mục. Muốn in ít hơn, hãy lọc hoặc tìm trong danh sách trước. Câu hỏi in thành đề, đáp án nằm ở trang riêng cuối cùng.
          </p>
          {words > 0 && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" checked={blank} onChange={(e) => setBlank(e.target.checked)} className="h-5 w-5 shrink-0 accent-primary" />
              Để trống cột nghĩa để tự kiểm tra (nghĩa in ở trang đáp án)
            </label>
          )}
          <Button variant="primary" onClick={() => print({ title, items, blank }, onClose)} disabled={!items.length}>
            <Printer size={15} /> In hoặc lưu PDF
          </Button>
        </div>
      </Modal>
      {sheet}
    </>
  )
}

// keyed by position: an exam mixes decks, and item ids repeat between them
function Sheet({ title, items, blank }: SheetContent) {
  const questions = items.filter(isQuestion)
  const words = items.filter((i) => !isQuestion(i))
  return (
    <div data-testid="print-sheet" className="hidden font-sans text-[12px] leading-snug text-black print:block">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mb-4 mt-2 border-b-2 border-black pb-3">Họ tên: ........................................ Ngày: .................... Kết quả: ........ / {items.length}</p>
      {questions.length > 0 && (
        <ol className="space-y-3">
          {questions.map((it, n) => (
            <li key={n} className="break-inside-avoid">
              <p className="whitespace-pre-line font-bold">
                Câu {n + 1}. {previewOf(it).q}
              </p>
              {it.type === 'multiple-choice' ? (
                <ul className="mt-1 space-y-0.5 pl-4">
                  {it.content.options.map((o) => (
                    <li key={o.key}>
                      {o.key}. {o.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 pl-4">☐ Đúng &nbsp;&nbsp; ☐ Sai</p>
              )}
            </li>
          ))}
        </ol>
      )}
      {words.length > 0 && (
        <table className="mt-4 w-full border-collapse text-left">
          <thead>
            <tr>
              {['', 'Từ, khái niệm', 'Nghĩa'].map((h) => (
                <th key={h} className="border border-black px-2 py-1">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {words.map((it, n) => (
              <tr key={n} className="break-inside-avoid">
                <td className="w-10 border border-black px-2 py-1.5">{n + 1}</td>
                <td className="w-2/5 border border-black px-2 py-1.5">
                  <b>{previewOf(it).q}</b> {it.type === 'vocabulary' && it.content.pronunciation}
                </td>
                <td className="whitespace-pre-line border border-black px-2 py-1.5">{!blank && previewOf(it).a}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(questions.length > 0 || (blank && words.length > 0)) && (
        <section className="break-before-page">
          <h2 className="mb-3 text-lg font-bold">Đáp án: {title}</h2>
          <ol className="grid grid-cols-6 gap-x-3 gap-y-1">
            {questions.map((it, n) => (
              <li key={n}>
                {n + 1}. <b>{it.type === 'multiple-choice' ? it.content.answer : previewOf(it).a}</b>
              </li>
            ))}
          </ol>
          {blank && (
            <ol className="mt-4 columns-2 gap-6">
              {words.map((it, n) => (
                <li key={n} className="mb-1 break-inside-avoid">
                  {n + 1}. {previewOf(it).q}: <b>{previewOf(it).a}</b>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </div>
  )
}
