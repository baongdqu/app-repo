import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, ApiError, type Product } from '../lib/api'
import { maxQty, useCart } from '../lib/cart'
import { CATEGORY_LABEL, vnd } from '../lib/format'
import { useToast } from '../lib/toast'
import { useAsync } from '../lib/useAsync'
import { Icon } from '../components/Icon'
import {
  Button,
  CategoryTag,
  LinkButton,
  LoadError,
  Loading,
  Notice,
  QtyInput,
  Skeleton,
  SquarePhoto,
  StockNote,
} from '../components/ui'

export function ProductDetail() {
  const id = useParams().id ?? ''
  return (
    <div className="page">
      <ProductLoader key={id} id={Number(id)} />
    </div>
  )
}

function ProductLoader({ id }: { id: number }) {
  const { data, error, loading, reload } = useAsync((signal) => api.getProduct(id, signal), [id])

  if (loading) return <DetailSkeleton />
  if (error instanceof ApiError && (error.code === 'NOT_FOUND' || error.code === 'VALIDATION_ERROR')) {
    return (
      <Notice title="Không tìm thấy sản phẩm" text="Sản phẩm này không tồn tại hoặc đã bị gỡ khỏi cửa hàng.">
        <LinkButton to="/" icon="home">
          Về cửa hàng
        </LinkButton>
      </Notice>
    )
  }
  if (error || !data) return <LoadError error={error} what="Sản phẩm" onRetry={reload} />
  return <Detail p={data} />
}

function Detail({ p }: { p: Product }) {
  return (
    <>
      <nav className="crumbs" aria-label="Đường dẫn">
        <Link to="/">Cửa hàng</Link>
        <Icon name="right" size={14} />
        <Link to={`/?category=${p.category}`}>{CATEGORY_LABEL[p.category]}</Link>
        <Icon name="right" size={14} />
        <span aria-current="page">{p.name}</span>
      </nav>

      <div className={`detail ${p.stock <= 0 ? 'is-out' : ''}`}>
        <SquarePhoto src={p.image_url} alt={p.name} category={p.category} />
        <div className="detail-info">
          <div className="card-meta">
            <CategoryTag category={p.category} />
            {p.brand && <span>{p.brand}</span>}
          </div>
          <h1 className={p.name.length > 40 ? 'long' : undefined}>{p.name}</h1>
          <div className="detail-price">
            <span className="price">{vnd(p.price)}</span>
            <StockNote stock={p.stock} />
          </div>
          {p.description && <p className="detail-desc">{p.description}</p>}
          <BuyBox p={p} />
          <div className="cod">
            <Icon name="cash" size={24} />
            <span>Thanh toán khi nhận hàng (COD), không cần tài khoản.</span>
          </div>
        </div>
      </div>
    </>
  )
}

function BuyBox({ p }: { p: Product }) {
  const [qty, setQty] = useState(1)
  const cart = useCart()
  const toast = useToast()
  const navigate = useNavigate()

  if (p.stock <= 0) {
    return (
      <>
        <Button size="lg" block disabled>
          Hết hàng
        </Button>
        <p className="fine">Sản phẩm này tạm hết. Bạn xem thêm mẫu khác trong cửa hàng nhé.</p>
      </>
    )
  }

  const inCart = cart.qtyOf(p.id)
  const max = maxQty(p.stock)
  const room = max - inCart

  if (room <= 0) {
    return (
      <>
        <div className="in-cart">
          <Icon name="cart" />
          {max === p.stock
            ? `Giỏ đã có đủ ${inCart} cái, bằng số hàng còn lại.`
            : `Giỏ đã có đủ ${inCart} cái, mức tối đa cho một sản phẩm.`}
        </div>
        <Button size="lg" block disabled>
          Đã đủ trong giỏ
        </Button>
        <LinkButton to="/cart" variant="secondary" size="lg" block icon="cart">
          Đến giỏ hàng
        </LinkButton>
      </>
    )
  }

  const chosen = Math.min(qty, room)
  const add = () => {
    cart.add(p, chosen)
    setQty(1)
  }

  return (
    <>
      {inCart > 0 && (
        <div className="in-cart">
          <Icon name="cart" />
          Đã có {inCart} cái trong giỏ. Bạn thêm được tối đa {room} cái nữa.
        </div>
      )}
      <div className="detail-qty">
        <span aria-hidden="true">Số lượng</span>
        <QtyInput value={chosen} max={room} name={p.name} onChange={setQty} />
      </div>
      <div className="detail-buttons">
        <Button
          size="lg"
          icon="plus"
          onClick={() => {
            add()
            toast.show(
              <>
                Đã thêm {chosen > 1 && `${chosen} × `}
                <strong>{p.name}</strong> vào giỏ.
              </>,
            )
          }}
        >
          Thêm vào giỏ
        </Button>
        <Button
          size="lg"
          variant="buy"
          onClick={() => {
            add()
            navigate('/cart')
          }}
        >
          Mua ngay
        </Button>
      </div>
    </>
  )
}

function DetailSkeleton() {
  return (
    <Loading>
      <div className="detail">
        <Skeleton className="sk-square" />
        <div className="sk-stack">
          <Skeleton />
          <Skeleton className="sk-pill" />
          <Skeleton />
          <Skeleton />
          <Skeleton className="sk-pill" />
        </div>
      </div>
    </Loading>
  )
}
