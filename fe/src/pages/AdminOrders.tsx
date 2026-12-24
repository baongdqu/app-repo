import { useState } from 'react'
import { Link } from 'react-router'
import { api, ApiError, type Order, type OrderStatus } from '../lib/api'
import { dateTime, NEXT_STATUS, STATUS_ACTION, STATUS_LABEL, STATUSES, vnd } from '../lib/format'
import { useToast } from '../lib/toast'
import { useAsync } from '../lib/useAsync'
import { useListParams } from '../lib/useListParams'
import { useMedia } from '../lib/useMedia'
import { ConfirmDialog } from '../components/Dialog'
import { Button, FilterKeys, LoadError, Notice, Pagination, RowsSkeleton, StatusBadge } from '../components/ui'

const FILTERS = [{ value: '', label: 'Tất cả' }, ...STATUSES.map((s) => ({ value: s as string, label: STATUS_LABEL[s] }))]

interface RowProps {
  o: Order
  busy: boolean
  onMove: (o: Order, next: OrderStatus) => void
}

export function AdminOrders() {
  const list = useListParams()
  const status = list.get('status', STATUSES)
  const { page } = list
  const { data, error, loading, reload } = useAsync((signal) => api.listOrders({ status, page, size: 20 }, signal), [status, page])
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set())
  const [cancelling, setCancelling] = useState<Order>()
  const toast = useToast()
  const wide = useMedia('(min-width: 1024px)')

  const move = async (o: Order, next: OrderStatus) => {
    setBusy((b) => new Set(b).add(o.code))
    try {
      await api.updateOrderStatus(o.code, next)
      toast.show(
        <>
          Đơn <strong>{o.code}</strong>: {STATUS_LABEL[next]}.
        </>,
      )
      reload()
    } catch (e) {
      if (e instanceof ApiError && e.code === 'INVALID_STATUS') {
        toast.show('Trạng thái đơn đã thay đổi trước đó. Danh sách vừa được tải lại.', 'refresh')
        reload()
      } else toast.error(e)
    } finally {
      setBusy((b) => {
        const n = new Set(b)
        n.delete(o.code)
        return n
      })
    }
  }

  const onMove = (o: Order, next: OrderStatus) => (next === 'CANCELLED' ? setCancelling(o) : void move(o, next))
  const rows = data?.items.map((o) => ({ o, busy: busy.has(o.code), onMove }))

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Đơn hàng</h1>
        <Button variant="secondary" icon="refresh" onClick={reload} busy={loading && !!data}>
          Làm mới
        </Button>
      </div>
      <FilterKeys label="Trạng thái đơn" value={status} options={FILTERS} href={(v) => list.href({ status: v })} />

      {error ? (
        <LoadError error={error} what="Danh sách đơn hàng" onRetry={reload} />
      ) : !data || !rows ? (
        <RowsSkeleton />
      ) : rows.length === 0 ? (
        <NoOrders status={status as OrderStatus | ''} beyond={data.total > 0} onReset={list.reset} onFirst={() => list.setPage(1)} />
      ) : (
        <>
          <p className="muted" role="status">
            {data.total} đơn, mới nhất trước
          </p>
          <div className={loading ? 'is-loading' : undefined}>{wide ? <OrderTable rows={rows} /> : <OrderCards rows={rows} />}</div>
          <Pagination page={data.page} size={data.size} total={data.total} onChange={list.setPage} />
        </>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Hủy đơn này?"
          keepLabel="Giữ đơn"
          confirmLabel="Hủy đơn"
          icon="x"
          onClose={() => setCancelling(undefined)}
          onConfirm={() => {
            void move(cancelling, 'CANCELLED')
            setCancelling(undefined)
          }}
        >
          Đơn <strong>{cancelling.code}</strong> sẽ bị hủy và tồn kho được hoàn lại. Đơn đã hủy không mở lại được.
        </ConfirmDialog>
      )}
    </div>
  )
}

function OrderTable({ rows }: { rows: RowProps[] }) {
  return (
    <table className="table table-orders">
      <thead>
        <tr>
          <th scope="col">Đơn hàng</th>
          <th scope="col">Khách hàng</th>
          <th scope="col">Sản phẩm</th>
          <th scope="col" className="num">
            Tổng tiền
          </th>
          <th scope="col">Trạng thái</th>
          <th scope="col">Chuyển bước</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.o.code} className={r.busy ? 'is-updating' : undefined}>
            <th scope="row">
              <CodeLink code={r.o.code} />
              <div className="muted">{dateTime(r.o.created_at)}</div>
            </th>
            <td>
              <strong>{r.o.customer_name}</strong>
              <div>{r.o.phone}</div>
            </td>
            <td>
              <Items o={r.o} />
            </td>
            <td className="num">{vnd(r.o.total)}</td>
            <td>
              <StatusBadge status={r.o.status} />
            </td>
            <td>
              <Moves {...r} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function OrderCards({ rows }: { rows: RowProps[] }) {
  return (
    <ul className="admin-cards">
      {rows.map((r) => (
        <li key={r.o.code} className={`admin-card order-card ${r.busy ? 'is-updating' : ''}`}>
          <div className="between">
            <StatusBadge status={r.o.status} />
            <span className="fine">{dateTime(r.o.created_at)}</span>
          </div>
          <div>
            <CodeLink code={r.o.code} />
            <div>
              <strong>{r.o.customer_name}</strong> · {r.o.phone}
            </div>
          </div>
          <div className="order-card-items">
            <Items o={r.o} />
          </div>
          <div className="between">
            <span>Tổng tiền</span>
            <span className="price">{vnd(r.o.total)}</span>
          </div>
          <Moves {...r} />
        </li>
      ))}
    </ul>
  )
}

function CodeLink({ code }: { code: string }) {
  return (
    <Link to={`/orders/${code}`} className="code-link">
      {code}
    </Link>
  )
}

function Items({ o }: { o: Order }) {
  return o.items.map((it) => (
    <div key={it.product_id}>
      {it.product_name} <strong>×{it.quantity}</strong>
    </div>
  ))
}

function Moves({ o, busy, onMove }: RowProps) {
  const next = NEXT_STATUS[o.status]
  if (next.length === 0) return <span className="fine">Không còn bước nào</span>
  return (
    <div className="moves">
      {busy ? (
        <Button size="sm" busy>
          Đang cập nhật
        </Button>
      ) : (
        next.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === 'CANCELLED' ? 'secondary' : 'primary'}
            className={s === 'CANCELLED' ? 'btn-warn-text' : undefined}
            aria-label={`${STATUS_ACTION[s]} ${o.code}`}
            onClick={() => onMove(o, s)}
          >
            {STATUS_ACTION[s]}
          </Button>
        ))
      )}
    </div>
  )
}

function NoOrders({ status, beyond, onReset, onFirst }: { status: OrderStatus | ''; beyond: boolean; onReset: () => void; onFirst: () => void }) {
  if (beyond) {
    return (
      <Notice title="Trang này không có đơn" text="Danh sách đã ngắn lại. Bạn quay về trang đầu nhé.">
        <Button onClick={onFirst}>Về trang đầu</Button>
      </Notice>
    )
  }
  if (!status) return <Notice title="Không có đơn nào" text="Đơn hàng mới sẽ hiện ở đây." />
  return (
    <Notice title="Không có đơn nào" text={`Chưa có đơn hàng nào ở trạng thái ${STATUS_LABEL[status]}.`}>
      <Button onClick={onReset}>Xem tất cả đơn</Button>
    </Notice>
  )
}
