import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, ApiError } from '../lib/api'
import { MAX_LINES, maxQty, useCart, type CartLine } from '../lib/cart'
import { vnd } from '../lib/format'
import { ConfirmDialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { Alert, Button, IconButton, LinkButton, Notice, ProductImage, QtyInput, Ticket } from '../components/ui'

/** Lấy lại giá và tồn kho mỗi lần mở giỏ, vì dữ liệu trong localStorage có thể đã cũ. */
function useFreshCart() {
  const { lines, sync } = useCart()
  const [ids] = useState(() => lines.map((l) => l.product_id))
  useEffect(() => {
    const ctl = new AbortController()
    for (const id of ids) {
      api.getProduct(id, ctl.signal).then(
        (p) => sync(id, p),
        (e) => {
          // Lỗi mạng hoặc máy chủ: giữ số cũ, backend vẫn kiểm tra lại khi đặt hàng.
          if (e instanceof ApiError && e.code === 'NOT_FOUND') sync(id, null)
        },
      )
    }
    return () => ctl.abort()
  }, [ids, sync])
}

export function Cart() {
  const cart = useCart()
  const [confirming, setConfirming] = useState(false)
  useFreshCart()

  if (cart.lines.length === 0) {
    return (
      <div className="page page-center">
        <Notice mood="happy" title="Giỏ hàng đang trống" text="Chọn một chiếc bàn phím, vài switch hay bộ keycap bạn thích nhé.">
          <LinkButton to="/">Xem sản phẩm</LinkButton>
        </Notice>
      </div>
    )
  }

  const extra = cart.lines.length - MAX_LINES

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Giỏ hàng</h1>
        <Button variant="text" size="sm" icon="trash" onClick={() => setConfirming(true)}>
          Xóa toàn bộ
        </Button>
      </div>

      <div className="columns">
        <section className="panel" aria-label="Sản phẩm trong giỏ">
          <ul>
            {cart.lines.map((l) => (
              <Line key={l.product_id} l={l} />
            ))}
          </ul>
          <Link to="/" className="back-link">
            <Icon name="left" />
            Tiếp tục mua hàng
          </Link>
        </section>

        <Ticket
          top={
            <>
              <h2>Tóm tắt</h2>
              <div className="sum-row">
                <span>Số lượng</span>
                <span>{cart.count} cái</span>
              </div>
              <div className="sum-row">
                <span>Thanh toán</span>
                <span>Khi nhận hàng</span>
              </div>
            </>
          }
        >
          <Total value={cart.total} />
          {extra > 0 && (
            <Alert title={`Giỏ có ${cart.lines.length} sản phẩm khác nhau. Mỗi đơn chỉ nhận tối đa ${MAX_LINES}.`}>
              <span>Xóa bớt {extra} sản phẩm để tiếp tục đặt hàng.</span>
            </Alert>
          )}
          {cart.blocked ? (
            <Button size="lg" block disabled>
              Đặt hàng
            </Button>
          ) : (
            <LinkButton to="/checkout" size="lg" block>
              Đặt hàng
            </LinkButton>
          )}
          <p className="fine">Giá và tồn kho được kiểm tra lại khi bạn đặt hàng.</p>
        </Ticket>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Xóa toàn bộ giỏ hàng?"
          keepLabel="Giữ lại"
          confirmLabel="Xóa toàn bộ"
          icon="trash"
          onClose={() => setConfirming(false)}
          onConfirm={cart.clear}
        >
          {cart.lines.length} sản phẩm trong giỏ sẽ bị xóa. Bạn không thể hoàn tác thao tác này.
        </ConfirmDialog>
      )}
    </div>
  )
}

function Line({ l }: { l: CartLine }) {
  const cart = useCart()
  const max = maxQty(l.stock)
  return (
    <li className="cart-line">
      <div className="thumb">
        <ProductImage src={l.image_url} alt="" category={l.category} />
      </div>
      <div className="cart-info">
        <Link to={`/products/${l.product_id}`}>{l.name}</Link>
        <span className="muted">{vnd(l.price)} / cái</span>
        {l.quantity > max && (
          <p className="field-error">
            <Icon name="warn" size={16} />
            <span>{max === 0 ? 'Đã hết hàng. Xóa sản phẩm này để đặt hàng.' : `Chỉ còn ${max} cái. Giảm số lượng để đặt hàng.`}</span>
          </p>
        )}
      </div>
      <QtyInput value={l.quantity} max={max} name={l.name} onChange={(v) => cart.setQty(l.product_id, v)} />
      <span className="price">{vnd(l.price * l.quantity)}</span>
      <IconButton icon="trash" label={`Xóa ${l.name} khỏi giỏ`} onClick={() => cart.remove(l.product_id)} />
    </li>
  )
}

export function Total({ value }: { value: number }) {
  return (
    <div className="sum-row sum-total">
      <span>Tổng tiền</span>
      <span className="price">{vnd(value)}</span>
    </div>
  )
}
