import { Button } from '../../components/ui'

/** Shown instead of the app when the saved progress cannot be read: an empty dashboard would look like lost data. */
export default function LoadError({ message, onRetry, onContinue }: { message: string; onRetry: () => void; onContinue: () => void }) {
  return (
    <div role="alert" className="flex min-h-screen items-center justify-center bg-bg p-5">
      <div className="max-w-xl space-y-4 rounded-2xl border border-line bg-card p-6 text-sm leading-relaxed text-ink sm:p-8">
        <h1 className="text-xl font-bold">Chưa đọc được tiến độ học</h1>
        <p className="text-muted">
          Trình duyệt chưa mở được bộ nhớ lưu tiến độ. Dữ liệu cũ chưa bị ứng dụng thay đổi. Hãy đóng các tab khác của ứng dụng rồi thử lại.
        </p>
        <p className="rounded-xl bg-surface-low px-3 py-2 font-mono text-xs">{message}</p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="primary" onClick={onRetry}>
            Thử lại
          </Button>
          <Button onClick={onContinue}>Vào học tạm (không lưu tiến độ)</Button>
        </div>
      </div>
    </div>
  )
}
