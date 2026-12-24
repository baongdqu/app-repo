import type { Category, OrderStatus } from './api'

/** Tiền VND – số nguyên, format theo vi-VN. */
export const vnd = (n: number) => `${n.toLocaleString('vi-VN')} ₫`

/** UTC → giờ của người dùng, dạng `15:30, 24/11/2026`. */
export const dateTime = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
  const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${time}, ${date}`
}

export const CATEGORIES: Category[] = ['keyboard', 'switch', 'keycap']

export const CATEGORY_LABEL: Record<Category, string> = {
  keyboard: 'Bàn phím',
  switch: 'Switch',
  keycap: 'Keycap',
}

export const STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DONE', 'CANCELLED']

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  DONE: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
}

/** Các bước tiếp theo hợp lệ – khớp luật chuyển trạng thái ở backend. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['DONE'],
  DONE: [],
  CANCELLED: [],
}

/** Chữ trên nút chuyển đơn sang trạng thái tương ứng. */
export const STATUS_ACTION: Record<OrderStatus, string> = {
  PENDING: '',
  CONFIRMED: 'Xác nhận',
  SHIPPING: 'Bắt đầu giao',
  DONE: 'Hoàn tất',
  CANCELLED: 'Hủy đơn',
}

export const ORDER_FLOW: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DONE']

/** Định dạng mã đơn: KB-YYYYMMDD-XXXXXXXX (8 hex in hoa). */
export const ORDER_CODE_RE = /^KB-\d{8}-[0-9A-F]{8}$/
