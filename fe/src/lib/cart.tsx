import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Category, Product } from './api'

/** Một dòng trong giỏ. Giá chỉ để hiển thị – backend luôn tính lại từ DB. */
export interface CartLine {
  product_id: number
  name: string
  category: Category
  price: number
  image_url: string
  stock: number
  quantity: number
}

interface CartCtx {
  lines: CartLine[]
  count: number
  total: number
  qtyOf: (id: number) => number
  add: (p: Product, qty?: number) => void
  setQty: (id: number, qty: number) => void
  remove: (id: number) => void
  clear: () => void
  /** Cập nhật giá, tồn kho mới nhất từ API; `null` = sản phẩm không còn bán. */
  sync: (id: number, p: Product | null) => void
  /** Giỏ chưa đặt được: có dòng vượt tồn kho hoặc quá nhiều sản phẩm khác nhau. */
  blocked: boolean
}

const KEY = 'keylab.cart.v2'
const MAX_QTY = 100 // khớp maxQtyPerItem ở backend
/** Số sản phẩm khác nhau tối đa mỗi đơn – khớp maxItemsPerOrder ở backend. */
// oxlint-disable-next-line react/only-export-components
export const MAX_LINES = 20
/** Số lượng tối đa của một sản phẩm trong một đơn. */
// oxlint-disable-next-line react/only-export-components
export const maxQty = (stock: number) => Math.min(Math.max(stock, 0), MAX_QTY)
const Ctx = createContext<CartCtx | null>(null)

const isLine = (v: unknown): v is CartLine => {
  const l = v as CartLine
  return !!l && Number.isInteger(l.product_id) && typeof l.name === 'string' && Number.isInteger(l.quantity) && l.quantity > 0 && Number.isFinite(l.price) && Number.isFinite(l.stock)
}

function load(): CartLine[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v)
      ? v.filter(isLine).map((l) => ({ ...l, category: l.category ?? 'keyboard', image_url: l.image_url ?? '' }))
      : []
  } catch {
    return []
  }
}

const clampQty = (qty: number, stock: number) => Math.max(1, Math.min(qty, maxQty(stock)))

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
      /* localStorage đầy hoặc bị chặn – giỏ vẫn chạy trong phiên hiện tại */
    }
  }, [lines])

  // Đồng bộ giỏ giữa nhiều tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === KEY && setLines(load())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((p: Product, qty = 1) => {
    if (p.stock <= 0) return
    setLines((ls) => {
      const fresh = { name: p.name, category: p.category, price: p.price, image_url: p.image_url, stock: p.stock }
      if (ls.some((l) => l.product_id === p.id)) {
        return ls.map((l) => (l.product_id === p.id ? { ...l, ...fresh, quantity: clampQty(l.quantity + qty, p.stock) } : l))
      }
      return [...ls, { product_id: p.id, ...fresh, quantity: clampQty(qty, p.stock) }]
    })
  }, [])

  const setQty = useCallback((id: number, qty: number) => {
    setLines((ls) => ls.map((l) => (l.product_id === id ? { ...l, quantity: Math.max(1, Math.min(qty, MAX_QTY)) } : l)))
  }, [])

  const remove = useCallback((id: number) => setLines((ls) => ls.filter((l) => l.product_id !== id)), [])
  const clear = useCallback(() => setLines([]), [])
  const sync = useCallback((id: number, p: Product | null) => {
    setLines((ls) =>
      ls.map((l) => {
        if (l.product_id !== id) return l
        if (!p) return { ...l, stock: 0 }
        return { ...l, name: p.name, category: p.category, price: p.price, image_url: p.image_url, stock: p.stock }
      }),
    )
  }, [])

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      total: lines.reduce((s, l) => s + l.quantity * l.price, 0),
      qtyOf: (id) => lines.find((l) => l.product_id === id)?.quantity ?? 0,
      add,
      setQty,
      remove,
      clear,
      sync,
      blocked: lines.length > MAX_LINES || lines.some((l) => l.quantity > maxQty(l.stock)),
    }),
    [lines, add, setQty, remove, clear, sync],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useCart() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCart must be used inside CartProvider')
  return c
}
