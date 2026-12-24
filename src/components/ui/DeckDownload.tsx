import { Download } from 'lucide-react'
import { canEditDeck } from '../../services/storage/customCollections'
import { downloadJsonFile } from '../../services/templates/examples'
import { downloadFile, itemsToRows, toCsv } from '../../services/templates/sheet'
import type { Collection } from '../../types'
import { writeXlsx, XLSX_TYPE } from '../../utils/xlsx'
import { Button, Modal } from '.'

/** Choose the kind of file to download a deck as. */
export function DeckDownload({ deck: c, onClose }: { deck: Collection | null; onClose: () => void }) {
  return (
    <Modal open={!!c} onClose={onClose} title="Tải bộ học về máy">
      {c && (
        <div className="space-y-3 text-sm text-ink">
          <p className="text-muted">Bộ này có {c.items.length} mục. File không kèm tiến độ học của bạn.</p>
          <Button onClick={() => downloadFile(`${c.id}.xlsx`, writeXlsx(itemsToRows(c.items)) as BlobPart, XLSX_TYPE)} className="w-full justify-start text-left">
            <Download size={15} /> Excel (.xlsx): xem, sửa, thêm câu rồi tải lên lại
          </Button>
          <Button onClick={() => downloadFile(`${c.id}.csv`, toCsv(itemsToRows(c.items)), 'text/csv;charset=utf-8')} className="w-full justify-start text-left">
            <Download size={15} /> CSV: dùng cho Anki, Quizlet, Google Trang tính
          </Button>
          {canEditDeck(c.id) && (
            <Button onClick={() => downloadJsonFile(`${c.id}.json`, c)} className="w-full justify-start text-left">
              <Download size={15} /> JSON: đủ mọi thông tin của bộ
            </Button>
          )}
          <p className="text-xs text-muted">
            {canEditDeck(c.id) && 'Sửa xong, tải file Excel hoặc CSV lên lại rồi chọn "Lưu vào" bộ này để giữ tiến độ. '}
            Anki coi dòng đầu (tên cột) là một thẻ, bạn xoá thẻ đó sau khi nhập.
          </p>
        </div>
      )}
    </Modal>
  )
}
