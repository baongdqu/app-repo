import { useId, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import flowerHappy from '../assets/flower-happy.svg'
import flowerNeutral from '../assets/flower-neutral.svg'
import flowerSad from '../assets/flower-sad.svg'
import phKeyboard from '../assets/placeholder-keyboard.svg'
import phKeycap from '../assets/placeholder-keycap.svg'
import phSwitch from '../assets/placeholder-switch.svg'
import { ApiError, type Category, type OrderStatus } from '../lib/api'
import { CATEGORY_LABEL, STATUS_LABEL } from '../lib/format'
import { Icon, type IconName } from './Icon'

/* ---------- Nút ---------- */

type Variant = 'primary' | 'secondary' | 'buy' | 'danger' | 'text'
type Size = 'sm' | 'md' | 'lg'
interface Look {
  variant?: Variant
  size?: Size
  icon?: IconName
  block?: boolean
}

const btnClass = ({ variant = 'primary', size = 'md', block }: Look, extra = '') =>
  `btn btn-${variant} btn-${size}${block ? ' btn-block' : ''} ${extra}`.trim()

export function Button({
  variant,
  size,
  icon,
  block,
  busy,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: Look & { busy?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={btnClass({ variant, size, block }, `${busy ? 'is-busy' : ''} ${className ?? ''}`)}
    >
      {busy ? <span className="spinner" aria-hidden="true" /> : icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  )
}

export function LinkButton({ variant, size, icon, block, className, children, ...rest }: Look & LinkProps) {
  return (
    <Link {...rest} className={btnClass({ variant, size, block }, className)}>
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </Link>
  )
}

export function IconButton({
  icon,
  label,
  className = '',
  ...rest
}: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={`icon-btn ${className}`} aria-label={label}>
      <Icon name={icon} />
    </button>
  )
}

/* ---------- Ảnh ---------- */

const PLACEHOLDER: Record<Category, string> = { keyboard: phKeyboard, switch: phSwitch, keycap: phKeycap }

interface ImageProps {
  src: string
  alt: string
  category: Category
}

/** Ảnh sản phẩm; URL rỗng hoặc hỏng thì dùng ảnh thay thế theo loại. */
export function ProductImage(props: ImageProps) {
  return <ImageOrPlaceholder key={props.src} {...props} />
}

function ImageOrPlaceholder({ src, alt, category }: ImageProps) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) return <img src={PLACEHOLDER[category]} alt={alt} />
  return <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />
}

/** Khung vuông ở trang chi tiết: ảnh nguyên vẹn, phía sau là chính ảnh đó phóng to và làm mờ. */
export function SquarePhoto(props: ImageProps) {
  return <Square key={props.src} {...props} />
}

function Square({ src, alt, category }: ImageProps) {
  const [broken, setBroken] = useState(false)
  // Phần trống trên/dưới (% chiều cao) khi ảnh ngang nằm trong khung vuông; 0 = không cần làm mờ mép.
  const [edge, setEdge] = useState(0)
  if (!src || broken) {
    return (
      <div className="square-photo">
        <img src={PLACEHOLDER[category]} alt={alt} className="square-fill" />
      </div>
    )
  }
  return (
    <div className="square-photo" style={{ '--edge': `${edge}%` } as CSSProperties}>
      <img src={src} alt="" aria-hidden="true" className="square-blur" />
      <img
        src={src}
        alt={alt}
        className={edge > 0 ? 'square-main square-fade' : 'square-main'}
        onError={() => setBroken(true)}
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget
          setEdge(w > h * 1.1 ? (1 - h / w) * 50 : 0)
        }}
      />
    </div>
  )
}

/* ---------- Nhãn ---------- */

export function CategoryTag({ category }: { category: Category }) {
  return <span className={`tag tag-${category}`}>{CATEGORY_LABEL[category]}</span>
}

const STATUS_ICON: Record<OrderStatus, IconName> = {
  PENDING: 'clock',
  CONFIRMED: 'check',
  SHIPPING: 'truck',
  DONE: 'home',
  CANCELLED: 'x',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`tag status-${status.toLowerCase()}`}>
      <Icon name={STATUS_ICON[status]} size={15} />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function StockNote({ stock }: { stock: number }) {
  const [kind, icon, text]: [string, IconName, string] =
    stock <= 0 ? ['out', 'x', 'Hết hàng'] : stock <= 5 ? ['low', 'warn', `Chỉ còn ${stock}`] : ['ok', 'check', 'Còn hàng']
  return (
    <span className={`stock stock-${kind}`}>
      <Icon name={icon} size={15} />
      {text}
    </span>
  )
}

/* ---------- Khung chờ, khối rỗng, khối lỗi ---------- */

export function Skeleton({ className = '' }: { className?: string }) {
  return <span className={`sk ${className}`} />
}

/** Bọc khung chờ: trình đọc màn hình chỉ nghe "Đang tải". */
export function Loading({ children }: { children: ReactNode }) {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Đang tải…
      </span>
      <div aria-hidden="true">{children}</div>
    </div>
  )
}

export function RowsSkeleton() {
  return (
    <Loading>
      <div className="sk-rows">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i}>
            <Skeleton className="sk-thumb" />
            <Skeleton />
            <Skeleton />
            <Skeleton />
            <Skeleton className="sk-pill" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

const FLOWER = { happy: flowerHappy, neutral: flowerNeutral, sad: flowerSad }

export function Flower({ mood, size = 126 }: { mood: keyof typeof FLOWER; size?: number }) {
  return <img src={FLOWER[mood]} alt="" width={size} height={size} className="flower" />
}

export function Notice({
  mood = 'neutral',
  title,
  text,
  requestId,
  children,
  alert,
}: {
  mood?: keyof typeof FLOWER
  title: string
  text?: ReactNode
  requestId?: string
  children?: ReactNode
  alert?: boolean
}) {
  return (
    <div className="notice" role={alert ? 'alert' : undefined}>
      <Flower mood={mood} />
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {children}
      {requestId && <small>Mã yêu cầu: {requestId}</small>}
    </div>
  )
}

/** Khối lỗi khi tải dữ liệu. `what` là chủ ngữ, vd "Danh sách sản phẩm". */
export function LoadError({ error, what, onRetry }: { error: unknown; what: string; onRetry: () => void }) {
  const e = error instanceof ApiError ? error : undefined
  const offline = e?.code === 'NETWORK'
  return (
    <Notice
      alert
      mood="sad"
      title={offline ? 'Không kết nối được máy chủ' : 'Máy chủ đang gặp lỗi'}
      text={offline ? 'Kiểm tra kết nối mạng của bạn rồi thử lại.' : `${what} chưa tải được. Bạn thử lại sau ít phút nhé.`}
      requestId={e?.requestId}
    >
      <Button icon="refresh" onClick={onRetry}>
        Thử lại
      </Button>
    </Notice>
  )
}

export function Alert({ title, children, requestId }: { title: ReactNode; children?: ReactNode; requestId?: string }) {
  return (
    <div className="alert" role="alert">
      <Icon name="warn" size={22} />
      <div>
        <strong>{title}</strong>
        {children}
        {requestId && <small>Mã yêu cầu: {requestId}</small>}
      </div>
    </div>
  )
}

/* ---------- Bộ lọc, tìm kiếm, phân trang ---------- */

export function FilterKeys({
  label,
  value,
  options,
  href,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  href: (value: string) => LinkProps['to']
}) {
  return (
    <nav className="keys" aria-label={label}>
      {options.map((o) => (
        <Link key={o.value} to={href(o.value)} className="key" aria-current={o.value === value ? 'true' : undefined}>
          {o.label}
        </Link>
      ))}
    </nav>
  )
}

const MAX_QUERY = 100 // khớp giới hạn của backend

export function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  // key={value}: ô nhập khớp lại với URL khi bấm Back hoặc "Xóa bộ lọc"
  return <SearchForm key={value} initial={value} onSearch={onSearch} />
}

function SearchForm({ initial, onSearch }: { initial: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(initial)
  const id = useId()
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(text.trim().slice(0, MAX_QUERY))
      }}
    >
      <label htmlFor={id} className="sr-only">
        Tìm theo tên sản phẩm
      </label>
      <input
        id={id}
        type="search"
        placeholder="Tìm theo tên sản phẩm"
        maxLength={MAX_QUERY}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <IconButton type="submit" icon="search" label="Tìm" className="icon-btn-search" />
    </form>
  )
}

/** Các số trang cần hiện; 0 là dấu ba chấm. */
function pageList(page: number, pages: number) {
  const near = [1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages)
  const out: number[] = []
  for (const n of [...new Set(near)].sort((a, b) => a - b)) {
    const prev = out.at(-1)
    if (prev && n - prev === 2) out.push(n - 1)
    else if (prev && n - prev > 2) out.push(0)
    out.push(n)
  }
  return out
}

export function Pagination({ page, size, total, onChange }: { page: number; size: number; total: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / Math.max(size, 1)))
  return (
    <nav className="pagination" aria-label="Phân trang">
      <button type="button" className="key key-page" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước">
        <Icon name="left" />
      </button>
      {pageList(page, pages).map((n, i) =>
        n === 0 ? (
          <span key={`gap-${i}`} aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            className="key key-page"
            aria-current={n === page ? 'page' : undefined}
            aria-label={`Trang ${n}`}
            onClick={() => n !== page && onChange(n)}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" className="key key-page" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Trang sau">
        <Icon name="right" />
      </button>
    </nav>
  )
}

/* ---------- Biểu mẫu ---------- */

export interface ControlProps {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

export function Field({
  label,
  optional,
  hint,
  error,
  children,
}: {
  label: string
  optional?: boolean
  hint?: ReactNode
  error?: string
  children: (props: ControlProps) => ReactNode
}) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span> (không bắt buộc)</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? noteId : undefined })}
      {error ? (
        <p id={noteId} className="field-error">
          <Icon name="warn" size={16} />
          <span>{error}</span>
        </p>
      ) : (
        hint && (
          <p id={noteId} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function QtyInput({ value, max, name, onChange }: { value: number; max: number; name: string; onChange: (v: number) => void }) {
  const [empty, setEmpty] = useState(false) // cho phép xóa trắng ô khi đang gõ
  const over = value > max
  const set = (v: number) => onChange(Math.max(1, Math.min(v, max)))
  return (
    <div className={`qty ${over ? 'qty-over' : ''}`} role="group" aria-label={`Số lượng ${name}`}>
      <button type="button" onClick={() => set(value - 1)} disabled={value <= 1} aria-label="Giảm số lượng">
        <Icon name="minus" />
      </button>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label="Số lượng"
        aria-invalid={over || undefined}
        value={empty ? '' : value}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ''))
          setEmpty(n < 1)
          if (n >= 1) set(n)
        }}
        onBlur={() => setEmpty(false)}
      />
      <button type="button" onClick={() => set(value + 1)} disabled={value >= max} aria-label="Tăng số lượng">
        <Icon name="plus" />
      </button>
    </div>
  )
}

/* ---------- Khối tóm tắt hình cuống vé ---------- */

export function Ticket({ top, children }: { top: ReactNode; children: ReactNode }) {
  return (
    <div className="ticket">
      <div className="ticket-part">{top}</div>
      <div className="ticket-tear" aria-hidden="true" />
      <div className="ticket-part">{children}</div>
    </div>
  )
}
