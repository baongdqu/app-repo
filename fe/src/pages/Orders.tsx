import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api, ApiError, type Order } from '../lib/api'
import { dateTime, ORDER_CODE_RE, ORDER_FLOW, STATUS_LABEL, vnd } from '../lib/format'
import { useToast } from '../lib/toast'
import { useAsync } from '../lib/useAsync'
import { Icon, type IconName } from '../components/Icon'
import { Button, Field, Flower, LinkButton, LoadError, Loading, Notice, Skeleton, StatusBadge, Ticket } from '../components/ui'
import { Total } from './Cart'

const EXAMPLE = 'KB-20261124-1A2B3C4D'

export function OrderLookup() {
  const [code, setCode] = useState('')
  const [bad, setBad] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  return (
    <div className="page page-center">
      <div className="lookup">
        <Flower mood="happy" size={190} />
        <Ticket
          top={
            <>
              <h1>Đơn của bạn đến đâu rồi?</h1>
              <p className="muted">Nhập mã đơn bạn nhận được sau khi đặt hàng.</p>
            </>
          }
        >
          <form
            className="form-stack"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              const c = code.replace(/\s/g, '').toUpperCase()
              if (ORDER_CODE_RE.test(c)) return navigate(`/orders/${c}`)
              setBad(true)
              input.current?.focus()
            }}
          >
            <Field
              label="Mã đơn"
              hint={`Mã gồm KB, ngày đặt và 8 ký tự, ví dụ ${EXAMPLE}.`}
              error={bad ? `Mã đơn chưa đúng định dạng. Mã có dạng ${EXAMPLE}.` : undefined}
            >
              {(p) => (
                <input
                  {...p}
                  ref={input}
                  placeholder={EXAMPLE}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value)
                    setBad(false)
                  }}
                />
              )}
            </Field>
            <Button type="submit" size="lg" block icon="search">
              Tra cứu
            </Button>
          </form>
        </Ticket>
      </div>
    </div>
  )
}

export function OrderDetail() {
  const code = useParams().code ?? ''
  return (
    <div className="page">
      <OrderLoader key={code} code={code} />
    </div>
  )
}

function OrderLoader({ code }: { code: string }) {
  const { data, error, loading, reload } = useAsync((signal) => api.getOrder(code, signal), [code])

  if (error instanceof ApiError && error.code === 'NOT_FOUND') {
    return (
      <Notice title="Không tìm thấy đơn hàng" text={`Kiểm tra lại mã đơn. Mã có dạng ${EXAMPLE}.`}>
        <LinkButton to="/orders">Nhập lại mã</LinkButton>
      </Notice>
    )
  }
  if (error) return <LoadError error={error} what="Đơn hàng" onRetry={reload} />
  if (!data) return <OrderSkeleton />
  return <OrderView o={data} loading={loading} onReload={reload} />
}

function OrderView({ o, loading, onReload }: { o: Order; loading: boolean; onReload: () => void }) {
  const justCreated = (useLocation().state as { justCreated?: boolean } | null)?.justCreated
  const codeRef = useRef<HTMLHeadingElement>(null)
  const toast = useToast()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(o.code)
      toast.show('Đã sao chép mã đơn.', 'copy')
    } catch {
      // Clipboard API chỉ có trên HTTPS hoặc localhost → chọn sẵn mã để tự sao chép
      if (codeRef.current) window.getSelection()?.selectAllChildren(codeRef.current)
      toast.show('Mã đơn đã được chọn sẵn. Bạn sao chép bằng Ctrl + C hoặc nhấn giữ nhé.', 'copy')
    }
  }

  return (
    <>
      {justCreated && (
        <div className="thanks halftone">
          <Flower mood="happy" />
          <div>
            <h2>Cảm ơn bạn đã đặt hàng!</h2>
            <p>
              <strong>Hãy lưu lại mã đơn bên dưới.</strong> Đây là cách duy nhất để bạn tra cứu đơn hàng này.
            </p>
          </div>
        </div>
      )}

      <section className="panel" aria-label="Trạng thái đơn hàng">
        <div className="order-head">
          <div className="order-id">
            <span className="muted">Mã đơn</span>
            <h1 ref={codeRef}>{o.code}</h1>
            <span>
              <StatusBadge status={o.status} />
              <span>Đặt lúc {dateTime(o.created_at)}</span>
            </span>
          </div>
          <div className="order-actions">
            <Button variant="buy" size="sm" icon="copy" onClick={copy}>
              Sao chép mã
            </Button>
            <Button variant="secondary" size="sm" icon="refresh" onClick={onReload} busy={loading}>
              Cập nhật
            </Button>
          </div>
        </div>
        {o.status === 'CANCELLED' ? <Cancelled /> : <Steps status={o.status} />}
      </section>

      <div className="columns">
        <section className="panel">
          <h2>Sản phẩm</h2>
          <ul className="order-items">
            {o.items.map((it) => (
              <li key={it.product_id}>
                <span className="times">×{it.quantity}</span>
                <div>
                  <Link to={`/products/${it.product_id}`}>{it.product_name}</Link>
                  {vnd(it.unit_price)} / cái
                </div>
                <strong>{vnd(it.unit_price * it.quantity)}</strong>
              </li>
            ))}
          </ul>
          <Total value={o.total} />
        </section>
        <section className="panel">
          <h2>Người nhận</h2>
          <dl className="facts">
            <div>
              <dt>Họ tên</dt>
              <dd>{o.customer_name}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{o.phone}</dd>
            </div>
            <div>
              <dt>Địa chỉ</dt>
              <dd>{o.address}</dd>
            </div>
            <div>
              <dt>Thanh toán</dt>
              <dd>Khi nhận hàng (COD)</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  )
}

const STEP_ICON: IconName[] = ['clock', 'check', 'truck', 'home']

function Steps({ status }: { status: Order['status'] }) {
  const now = ORDER_FLOW.indexOf(status)
  return (
    <ol className="steps" aria-label="Tiến trình đơn hàng">
      {ORDER_FLOW.map((s, i) => (
        <li key={s} className={i < now ? 'done' : undefined} aria-current={i === now ? 'step' : undefined}>
          <span className="step-key" aria-hidden="true">
            <Icon name={i < now ? 'check' : STEP_ICON[i]} size={28} />
          </span>
          <span className="step-text">
            {STATUS_LABEL[s]}
            <small>{i < now ? 'Đã qua' : i === now ? 'Hiện tại' : 'Sắp tới'}</small>
          </span>
        </li>
      ))}
    </ol>
  )
}

function Cancelled() {
  return (
    <div className="cancelled">
      <span className="step-key" aria-hidden="true">
        <Icon name="x" size={24} />
      </span>
      <div>
        <strong>Đơn này đã hủy</strong>
        <p>Đơn sẽ không được giao và bạn không phải trả tiền.</p>
      </div>
    </div>
  )
}

function OrderSkeleton() {
  return (
    <Loading>
      <div className="sk-stack">
        <Skeleton className="sk-pill" />
        <Skeleton />
        <div className="sk-steps">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
        <Skeleton className="sk-pill" />
        <Skeleton className="sk-pill" />
      </div>
    </Loading>
  )
}
