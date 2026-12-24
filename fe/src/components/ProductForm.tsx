import { useState, type FormEvent } from 'react'
import { api, ApiError, type Category, type Product } from '../lib/api'
import { CATEGORIES, CATEGORY_LABEL, vnd } from '../lib/format'
import { Dialog } from './Dialog'
import { Alert, Button, Field, ProductImage } from './ui'

const FORM_ID = 'product-form'
const MAX_STOCK = 4_294_967_295 // cột INT UNSIGNED

interface Values {
  name: string
  category: Category
  brand: string
  price: string
  stock: string
  image_url: string
  description: string
}
type Errors = Partial<Record<keyof Values, string>>

const isUrl = (s: string) => /^https?:\/\/[^\s/]/i.test(s) && URL.canParse(s)
const isCount = (s: string, max: number) => /^\d+$/.test(s) && Number(s) <= max

function validate(v: Values): Errors {
  const e: Errors = {}
  if (!v.name.trim()) e.name = 'Nhập tên sản phẩm, tối đa 200 ký tự.'
  if (!isCount(v.price.trim(), Number.MAX_SAFE_INTEGER)) e.price = 'Giá phải là số nguyên từ 0.'
  if (!isCount(v.stock.trim(), MAX_STOCK)) e.stock = 'Tồn kho phải là số nguyên từ 0.'
  if (v.image_url.trim() && !isUrl(v.image_url.trim())) e.image_url = 'URL phải bắt đầu bằng http:// hoặc https://.'
  return e
}

/** Biểu mẫu dùng chung cho thêm và sửa sản phẩm. */
export function ProductForm({ product, onClose, onSaved }: { product?: Product; onClose: () => void; onSaved: (p: Product) => void }) {
  const [v, setV] = useState<Values>({
    name: product?.name ?? '',
    category: product?.category ?? 'keyboard',
    brand: product?.brand ?? '',
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '',
    image_url: product?.image_url ?? '',
    description: product?.description ?? '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<unknown>()
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (saving) return
    const errs = validate(v)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) {
      const el = e.currentTarget.elements.namedItem(first)
      if (el instanceof HTMLElement) el.focus()
      return
    }
    setSaving(true)
    setFailure(undefined)
    // PUT cần đủ bảy trường, nên thêm và sửa gửi cùng một body
    const body = {
      name: v.name.trim(),
      category: v.category,
      brand: v.brand.trim(),
      description: v.description,
      price: Number(v.price),
      stock: Number(v.stock),
      image_url: v.image_url.trim(),
    }
    try {
      onSaved(product ? await api.updateProduct(product.id, body) : await api.createProduct(body))
    } catch (err) {
      setFailure(err)
      setSaving(false)
    }
  }

  const field = (k: Exclude<keyof Values, 'category'>) => ({
    name: k,
    value: v[k],
    readOnly: saving,
    onChange: (e: { target: { value: string } }) => {
      setV((x) => ({ ...x, [k]: e.target.value }))
      setErrors((x) => ({ ...x, [k]: undefined }))
    },
  })

  const url = v.image_url.trim()
  const fail = failure instanceof ApiError ? failure : undefined

  return (
    <Dialog form title={product ? `Sửa sản phẩm #${product.id}` : 'Thêm sản phẩm'} onClose={onClose} busy={saving}>
      <form id={FORM_ID} className="product-form" onSubmit={submit} noValidate>
        <div className="product-fields">
          <div className="full">
            <Field label="Tên sản phẩm" error={errors.name}>
              {(p) => <input {...p} {...field('name')} maxLength={200} />}
            </Field>
          </div>
          <Field label="Loại">
            {(p) => (
              <select {...p} value={v.category} disabled={saving} onChange={(e) => setV((x) => ({ ...x, category: e.target.value as Category }))}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Thương hiệu" optional>
            {(p) => <input {...p} {...field('brand')} maxLength={100} />}
          </Field>
          <Field
            label="Giá (₫)"
            error={errors.price}
            hint={isCount(v.price.trim(), Number.MAX_SAFE_INTEGER) ? `Hiển thị: ${vnd(Number(v.price))}` : undefined}
          >
            {(p) => <input {...p} {...field('price')} inputMode="numeric" autoComplete="off" />}
          </Field>
          <Field label="Tồn kho" error={errors.stock}>
            {(p) => <input {...p} {...field('stock')} inputMode="numeric" autoComplete="off" />}
          </Field>
          <div className="full">
            <Field label="URL ảnh" optional error={errors.image_url}>
              {(p) => <input {...p} {...field('image_url')} type="url" maxLength={500} placeholder="https://" />}
            </Field>
          </div>
          <div className="full">
            <Field label="Mô tả" optional>
              {(p) => <textarea {...p} {...field('description')} rows={3} maxLength={5000} />}
            </Field>
          </div>
        </div>
        <div className="preview">
          <strong>Xem trước ảnh</strong>
          <div className="photo">
            <ProductImage src={isUrl(url) ? url : ''} alt="" category={v.category} />
          </div>
          <p className="fine">Thẻ sản phẩm cắt ảnh theo tỉ lệ 4:3. Khi để trống hoặc URL không tải được, cửa hàng dùng ảnh thay thế theo loại.</p>
        </div>
      </form>
      {failure !== undefined && <Alert title={fail?.display ?? 'Có lỗi xảy ra'} requestId={fail?.requestId} />}
      <div className="dialog-actions">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Hủy
        </Button>
        <Button type="submit" form={FORM_ID} busy={saving}>
          {saving ? 'Đang lưu' : 'Lưu sản phẩm'}
        </Button>
      </div>
    </Dialog>
  )
}
