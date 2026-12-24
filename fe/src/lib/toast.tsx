import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../components/Icon'
import { ApiError } from './api'

interface Toast {
  id: number
  icon: IconName
  text: ReactNode
  sub?: string
}

interface ToastCtx {
  show: (text: ReactNode, icon?: IconName) => void
  /** Hiện lỗi API kèm request_id để tra log (Loki/Grafana). */
  error: (err: unknown, text?: ReactNode) => void
}

const Ctx = createContext<ToastCtx | null>(null)
let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback(
    (t: Omit<Toast, 'id'>, ms: number) => {
      const id = ++seq
      setToasts((ts) => [...ts.slice(-2), { id, ...t }])
      setTimeout(() => dismiss(id), ms)
    },
    [dismiss],
  )

  const value = useMemo<ToastCtx>(
    () => ({
      show: (text, icon = 'check') => push({ icon, text }, 4000),
      error: (err, text) => {
        const e = err instanceof ApiError ? err : undefined
        push({ icon: 'warn', text: text ?? e?.display ?? 'Có lỗi xảy ra', sub: e?.requestId }, 7000)
      },
    }),
    [push],
  )

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <Icon name={t.icon} size={20} />
            <div className="toast-body">
              {t.text}
              {t.sub && <small>Mã yêu cầu: {t.sub}</small>}
            </div>
            <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Đóng thông báo">
              <Icon name="x" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components
export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast must be used inside ToastProvider')
  return c
}
