import { useState } from 'react'
import { api, ApiError, type Product } from '../lib/api'
import { CATEGORIES, CATEGORY_LABEL, vnd } from '../lib/format'
import { useToast } from '../lib/toast'
import { useAsync } from '../lib/useAsync'
import { useListParams } from '../lib/useListParams'
import { useMedia } from '../lib/useMedia'
import { ConfirmDialog } from '../components/Dialog'
import { ProductForm } from '../components/ProductForm'
import {
  Button,
  CategoryTag,
  FilterKeys,
  IconButton,
  LoadError,
  Notice,
  Pagination,
  ProductImage,
  RowsSkeleton,
  SearchBox,
  StockNote,
} from '../components/ui'

const FILTERS = [{ value: '', label: 'Tất cả' }, ...CATEGORIES.map((c) => ({ value: c as string, label: CATEGORY_LABEL[c] }))]
const rowClass = (stock: number) => (stock <= 0 ? 'row-out' : stock <= 5 ? 'row-low' : '')

interface ListProps {
  items: Product[]
  onEdit: (p: Product) => void
  onRemove: (p: Product) => void
}

export function AdminProducts() {
  const list = useListParams()
  const category = list.get('category', CATEGORIES)
  const q = list.get('q').slice(0, 100)
  const { page } = list
  const { data, error, loading, reload } = useAsync(
    (signal) => api.listProducts({ page, size: 20, category, q }, signal),
    [page, category, q],
  )
  const [editing, setEditing] = useState<Product | 'new'>()
  const [removing, setRemoving] = useState<Product>()
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const wide = useMedia('(min-width: 1024px)')

  const remove = async (p: Product) => {
    setBusy(true)
    try {
      await api.deleteProduct(p.id)
      toast.show(
        <>
          Đã xóa <strong>{p.name}</strong>.
        </>,
      )
      // Xóa mục cuối cùng của một trang thì lùi về trang trước
      if (data?.items.length === 1 && page > 1) list.setPage(page - 1)
      else reload()
    } catch (e) {
      const code = e instanceof ApiError ? e.code : ''
      if (code === 'PRODUCT_IN_USE') {
        toast.show(
          <>
            Không xóa được <strong>{p.name}</strong> vì sản phẩm đã có trong đơn hàng. Sản phẩm vẫn còn.
          </>,
          'warn',
        )
      } else {
        toast.error(e)
        if (code === 'NOT_FOUND') reload()
      }
    } finally {
      setBusy(false)
      setRemoving(undefined)
    }
  }

  const addButton = (
    <Button icon="plus" className="btn-add" onClick={() => setEditing('new')}>
      Thêm sản phẩm
    </Button>
  )
  const props = data && { items: data.items, onEdit: setEditing, onRemove: setRemoving }

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Sản phẩm</h1>
        {addButton}
      </div>
      <div className="toolbar">
        <FilterKeys label="Loại sản phẩm" value={category} options={FILTERS} href={(v) => list.href({ category: v })} />
        <SearchBox value={q} onSearch={(v) => list.update({ q: v })} />
      </div>

      {error ? (
        <LoadError error={error} what="Danh sách sản phẩm" onRetry={reload} />
      ) : !data || !props ? (
        <RowsSkeleton />
      ) : data.items.length > 0 ? (
        <>
          <p className="muted" role="status">
            {summary(data.total, data.items)}
          </p>
          <div className={loading ? 'is-loading' : undefined}>{wide ? <ProductTable {...props} /> : <ProductCards {...props} />}</div>
          <Pagination page={data.page} size={data.size} total={data.total} onChange={list.setPage} />
        </>
      ) : data.total > 0 ? (
        <Notice title="Trang này không có sản phẩm" text="Danh sách đã ngắn lại. Bạn quay về trang đầu nhé.">
          <Button onClick={() => list.setPage(1)}>Về trang đầu</Button>
        </Notice>
      ) : q || category ? (
        <Notice title="Không tìm thấy sản phẩm nào" text="Thử tên khác hoặc xóa bộ lọc.">
          <Button icon="x" onClick={list.reset}>
            Xóa bộ lọc
          </Button>
        </Notice>
      ) : (
        <Notice title="Chưa có sản phẩm nào" text="Thêm sản phẩm đầu tiên để bắt đầu bán hàng.">
          {addButton}
        </Notice>
      )}

      {editing && (
        <ProductForm
          product={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={(p) => {
            setEditing(undefined)
            toast.show(
              <>
                Đã lưu <strong>{p.name}</strong>.
              </>,
            )
            reload()
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Xóa sản phẩm này?"
          keepLabel="Hủy"
          confirmLabel="Xóa sản phẩm"
          icon="trash"
          busy={busy}
          onClose={() => setRemoving(undefined)}
          onConfirm={() => void remove(removing)}
        >
          <strong>{removing.name}</strong> sẽ biến mất khỏi cửa hàng. Bạn không thể hoàn tác thao tác này.
        </ConfirmDialog>
      )}
    </div>
  )
}

function summary(total: number, items: Product[]) {
  const out = items.filter((p) => p.stock <= 0).length
  const low = items.filter((p) => p.stock > 0 && p.stock <= 5).length
  const notes = [low && `${low} sắp hết`, out && `${out} đã hết hàng`].filter(Boolean)
  return `${total} sản phẩm${notes.length ? `, trong đó ${notes.join(' và ')} ở trang này` : ''}`
}

function ProductTable({ items, onEdit, onRemove }: ListProps) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col">Ảnh</th>
          <th scope="col">Mã</th>
          <th scope="col">Tên</th>
          <th scope="col">Thương hiệu</th>
          <th scope="col">Loại</th>
          <th scope="col" className="num">
            Giá
          </th>
          <th scope="col">Tồn kho</th>
          <th scope="col" className="num">
            Thao tác
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((p) => (
          <tr key={p.id} className={rowClass(p.stock)}>
            <td>
              <Thumb p={p} />
            </td>
            <td>#{p.id}</td>
            <th scope="row">{p.name}</th>
            <td>{p.brand}</td>
            <td>
              <CategoryTag category={p.category} />
            </td>
            <td className="num">{vnd(p.price)}</td>
            <td className="stock-cell">
              <strong>{p.stock.toLocaleString('vi-VN')}</strong>
              <StockNote stock={p.stock} />
            </td>
            <td>
              <Actions p={p} onEdit={onEdit} onRemove={onRemove} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ProductCards({ items, onEdit, onRemove }: ListProps) {
  return (
    <ul className="admin-cards">
      {items.map((p) => (
        <li key={p.id} className={`admin-card ${rowClass(p.stock)}`}>
          <div className="admin-card-top">
            <Thumb p={p} />
            <div>
              <span className="fine">
                #{p.id}
                {p.brand && ` · ${p.brand}`}
              </span>
              <div>
                <strong>{p.name}</strong>
              </div>
            </div>
          </div>
          <div className="between">
            <CategoryTag category={p.category} />
            <strong>{vnd(p.price)}</strong>
          </div>
          <div className="between">
            <span className="stock-line">
              <strong>{p.stock.toLocaleString('vi-VN')}</strong>
              <StockNote stock={p.stock} />
            </span>
            <Actions p={p} onEdit={onEdit} onRemove={onRemove} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Thumb({ p }: { p: Product }) {
  return (
    <div className="thumb thumb-row">
      <ProductImage src={p.image_url} alt="" category={p.category} />
    </div>
  )
}

function Actions({ p, onEdit, onRemove }: { p: Product } & Pick<ListProps, 'onEdit' | 'onRemove'>) {
  return (
    <div className="row-actions">
      <IconButton icon="edit" label={`Sửa ${p.name}`} onClick={() => onEdit(p)} />
      <IconButton icon="trash" label={`Xóa ${p.name}`} className="icon-btn-danger" onClick={() => onRemove(p)} />
    </div>
  )
}
