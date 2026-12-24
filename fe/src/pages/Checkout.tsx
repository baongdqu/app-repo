import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { api, ApiError } from '../lib/api'
import { useCart } from '../lib/cart'
import { vnd } from '../lib/format'
import { Icon } from '../components/Icon'
import { Alert, Button, Field, ProductImage, Ticket } from '../components/ui'
import { Total } from './Cart'

const PHONE_RE = /^[0-9+\-\s]{8,20}$/ // khớp phoneRe ở backend

type Form = { customer_name: string; phone: string; address: string }
type Errors = Partial<Record<keyof Form, string>>

function validate(f: Form): Errors {
  const e: Errors = {}
  if (!f.customer_name) e.customer_name = 'Nhập họ tên của bạn.'
  if (!PHONE_RE.test(f.phone)) e.phone = 'Số điện thoại dài 8 đến 20 ký tự, chỉ gồm số, dấu +, dấu - và khoảng trắng.'
  if (!f.address) e.address = 'Nhập địa chỉ nhận hàng.'
  return e
}

export function Checkout() {
  const cart = useCart()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>({ customer_name: '', phone: '', address: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<unknown>()
  const [phase, setPhase] = useState<'edit' | 'sending' | 'done'>('edit')
  const sending = useRef(false) // chặn bấm đúp ngay cả trước khi React vẽ lại nút

  // Giỏ trống hoặc chưa đặt được (trừ lúc vừa đặt xong) → về giỏ, nơi có nói rõ lý do
  if (phase !== 'done' && (cart.lines.length === 0 || cart.blocked)) return <Navigate to="/cart" replace />

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (sending.current) return
    const body = { customer_name: form.customer_name.trim(), phone: form.phone.trim(), address: form.address.trim() }
    const errs = validate(body)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) {
      const el = e.currentTarget.elements.namedItem(first)
      if (el instanceof HTMLElement) el.focus()
      return
    }

    sending.current = true
    setPhase('sending')
    setFailure(undefined)
    try {
      const items = cart.lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity }))
      const order = await api.createOrder({ ...body, items })
      setPhase('done')
      cart.clear()
      navigate(`/orders/${order.code}`, { state: { justCreated: true }, replace: true })
    } catch (err) {
      setFailure(err)
      setPhase('edit')
    } finally {
      sending.current = false
    }
  }

  const field = (k: keyof Form) => ({
    name: k,
    value: form[k],
    readOnly: phase === 'sending',
    onChange: (e: { target: { value: string } }) => {
      setForm((f) => ({ ...f, [k]: e.target.value }))
      setErrors((x) => ({ ...x, [k]: undefined }))
    },
  })

  const retry = failure !== undefined && !(failure instanceof ApiError && failure.status >= 400 && failure.status < 500)

  return (
    <div className="page">
      <h1 className="page-title">Đặt hàng</h1>
      <form className="columns" onSubmit={submit} noValidate>
        <section className="panel checkout-panel">
          <h2>Người nhận</h2>
          <Field label="Họ tên" error={errors.customer_name}>
            {(p) => <input {...p} {...field('customer_name')} maxLength={100} autoComplete="name" placeholder="Ví dụ: Nguyễn Văn A" />}
          </Field>
          <Field label="Số điện thoại" error={errors.phone}>
            {(p) => <input {...p} {...field('phone')} type="tel" maxLength={20} autoComplete="tel" placeholder="Ví dụ: 0901234567" />}
          </Field>
          <Field label="Địa chỉ nhận hàng" error={errors.address}>
            {(p) => (
              <textarea
                {...p}
                {...field('address')}
                rows={3}
                maxLength={500}
                autoComplete="street-address"
                placeholder="Số nhà, đường, phường, quận, tỉnh hoặc thành phố"
              />
            )}
          </Field>
          <div className="cod-box">
            <Icon name="cash" size={28} />
            <div>
              <strong>Thanh toán khi nhận hàng</strong>
              <p>Bạn trả tiền mặt cho người giao khi nhận được hàng.</p>
            </div>
          </div>
        </section>

        <Ticket
          top={
            <>
              <h2>Đơn của bạn</h2>
              <ul className="mini-lines">
                {cart.lines.map((l) => (
                  <li key={l.product_id}>
                    <div className="thumb thumb-sm">
                      <ProductImage src={l.image_url} alt="" category={l.category} />
                    </div>
                    <span>
                      {l.name} <strong>×{l.quantity}</strong>
                    </span>
                    <strong>{vnd(l.price * l.quantity)}</strong>
                  </li>
                ))}
              </ul>
            </>
          }
        >
          <Total value={cart.total} />
          {failure !== undefined && <OrderFailure error={failure} />}
          <Button type="submit" size="lg" block busy={phase !== 'edit'} icon={retry ? 'refresh' : undefined}>
            {phase !== 'edit' ? 'Đang gửi đơn' : retry ? 'Thử lại' : 'Đặt hàng'}
          </Button>
        </Ticket>
      </form>
    </div>
  )
}

function OrderFailure({ error }: { error: unknown }) {
  const e = error instanceof ApiError ? error : undefined
  if (e?.code === 'OUT_OF_STOCK' || e?.code === 'NOT_FOUND') {
    return (
      <Alert title={`${e.detail || e.message}.`} requestId={e.requestId}>
        <Link to="/cart">Về giỏ hàng để {e.code === 'OUT_OF_STOCK' ? 'sửa số lượng' : 'xóa sản phẩm này'}</Link>
      </Alert>
    )
  }
  if (e?.code === 'VALIDATION_ERROR') return <Alert title={e.display} requestId={e.requestId} />
  if (e?.code === 'NETWORK') {
    // Mất mạng giữa chừng: không biết chắc máy chủ đã nhận đơn hay chưa
    return (
      <Alert title="Không kết nối được máy chủ.">
        <span>Thông tin và giỏ hàng của bạn vẫn còn. Kiểm tra mạng rồi thử lại.</span>
      </Alert>
    )
  }
  return (
    <Alert title="Chưa gửi được đơn hàng vì máy chủ gặp lỗi." requestId={e?.requestId}>
      <span>Thông tin và giỏ hàng của bạn vẫn còn. Hãy thử lại.</span>
    </Alert>
  )
}
