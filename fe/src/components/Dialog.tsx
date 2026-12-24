import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Button, IconButton } from './ui'
import type { IconName } from './Icon'

/** Hộp thoại dùng <dialog>: trình duyệt lo khóa focus và phím Esc. Đóng xong trả focus về nút đã mở. */
export function Dialog({
  title,
  onClose,
  busy,
  form,
  children,
}: {
  title: string
  onClose: () => void
  /** Đang gửi dữ liệu: chưa cho đóng. */
  busy?: boolean
  /** Bản rộng dành cho biểu mẫu, toàn màn hình trên điện thoại. */
  form?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const el = ref.current
    const opener = document.activeElement
    el?.showModal()
    return () => {
      el?.close()
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className={form ? 'dialog dialog-form' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        if (!busy) onClose()
      }}
      // Chrome có thể tự đóng khi bấm Esc liên tiếp, bỏ qua sự kiện cancel
      onClose={() => {
        if (!ref.current || ref.current.open) return
        if (busy) ref.current.showModal()
        else onClose()
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        {form && <IconButton icon="x" label="Đóng" onClick={onClose} disabled={busy} />}
      </div>
      {children}
    </dialog>
  )
}

export function ConfirmDialog({
  title,
  children,
  keepLabel,
  confirmLabel,
  icon,
  busy,
  onConfirm,
  onClose,
}: {
  title: string
  children: ReactNode
  keepLabel: string
  confirmLabel: string
  icon: IconName
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <p>{children}</p>
      <div className="dialog-actions">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {keepLabel}
        </Button>
        <Button variant="danger" icon={icon} onClick={onConfirm} busy={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
