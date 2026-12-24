import { Link } from 'react-router'
import hero from '../assets/hero.jpg'
import { api, type Category, type Product } from '../lib/api'
import { maxQty, useCart } from '../lib/cart'
import { CATEGORIES, CATEGORY_LABEL, vnd } from '../lib/format'
import { useToast } from '../lib/toast'
import { useAsync } from '../lib/useAsync'
import { useListParams } from '../lib/useListParams'
import { Icon } from '../components/Icon'
import {
  Button,
  CategoryTag,
  FilterKeys,
  LoadError,
  Loading,
  Notice,
  Pagination,
  ProductImage,
  SearchBox,
  Skeleton,
  StockNote,
} from '../components/ui'

const PAGE_SIZE = 12
const FILTERS = [{ value: '', label: 'Tất cả' }, ...CATEGORIES.map((c) => ({ value: c as string, label: CATEGORY_LABEL[c] }))]

export function Home() {
  const list = useListParams()
  const category = list.get('category', CATEGORIES)
  const q = list.get('q').slice(0, 100)
  const { page } = list

  const { data, error, loading, reload } = useAsync(
    (signal) => api.listProducts({ category, q, page, size: PAGE_SIZE }, signal),
    [category, q, page],
  )

  const goPage = (n: number) => {
    list.setPage(n)
    document.getElementById('san-pham')?.scrollIntoView()
  }

  return (
    <>
      <Hero />
      <div className="page">
        <div id="san-pham" className="shelf-head">
          <h2>Trên kệ hôm nay</h2>
          <span role="status">{data && !error && `${data.total} sản phẩm`}</span>
        </div>
        <div className="toolbar">
          <FilterKeys label="Loại sản phẩm" value={category} options={FILTERS} href={(v) => list.href({ category: v })} />
          <SearchBox value={q} onSearch={(v) => list.update({ q: v })} />
        </div>

        {error ? (
          <LoadError error={error} what="Danh sách sản phẩm" onRetry={reload} />
        ) : !data ? (
          <GridSkeleton />
        ) : data.items.length === 0 ? (
          <NoProducts q={q} category={category as Category | ''} beyond={data.total > 0} onReset={list.reset} onFirst={() => goPage(1)} />
        ) : (
          <>
            <div className={`grid ${loading ? 'is-loading' : ''}`}>
              {data.items.map((p, i) => (
                <ProductCard key={p.id} p={p} wide={i < 2} />
              ))}
            </div>
            <Pagination page={data.page} size={data.size} total={data.total} onChange={goPage} />
          </>
        )}
      </div>
    </>
  )
}

const SLOGAN = 'BÀN PHÍM CƠ ✦ SWITCH ✦ KEYCAP ✦ THANH TOÁN KHI NHẬN HÀNG ✦ KHÔNG CẦN TÀI KHOẢN ✦ '.repeat(2)

function Hero() {
  return (
    <>
      <section className="hero halftone">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1>
              Gõ cho đã tay,
              <br />
              nhìn cho <br className="wide-only" />
              đã mắt.
            </h1>
            <p>Bàn phím cơ, switch và keycap. Đặt hàng không cần tài khoản, trả tiền khi nhận hàng.</p>
            <a href="#san-pham" className="btn btn-primary btn-lg">
              <Icon name="down" />
              <span>Xem sản phẩm</span>
            </a>
          </div>
          <div className="hero-arch">
            <img src={hero} alt="Bàn phím cơ với keycap kem, xanh ngọc và cam" />
          </div>
        </div>
        <svg className="hero-wave" aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none">
          <path d="M0 50Q120 0 260 40T540 46T820 38T1110 48T1440 30V90H0z" fill="currentColor" />
        </svg>
      </section>
      <div className="marquee" aria-hidden="true">
        <div>
          <span>{SLOGAN}</span>
          <span>{SLOGAN}</span>
        </div>
      </div>
    </>
  )
}

function ProductCard({ p, wide }: { p: Product; wide: boolean }) {
  const cart = useCart()
  const toast = useToast()
  const out = p.stock <= 0
  const full = !out && cart.qtyOf(p.id) >= maxQty(p.stock)

  return (
    <article className={`card ${wide ? 'card-wide' : ''} ${out ? 'is-out' : ''}`}>
      <Link to={`/products/${p.id}`} className={`mat mat-${p.category}`} aria-label={`Xem ${p.name}`} tabIndex={-1}>
        <div className={`photo photo-${p.category}`}>
          <ProductImage src={p.image_url} alt="" category={p.category} />
        </div>
      </Link>
      <div className="card-body">
        <div className="card-meta">
          <CategoryTag category={p.category} />
          {p.brand && <span>{p.brand}</span>}
        </div>
        <h3>
          <Link to={`/products/${p.id}`}>{p.name}</Link>
        </h3>
        <div className="card-price">
          <span className="price">{vnd(p.price)}</span>
          <StockNote stock={p.stock} />
        </div>
        <Button
          size="sm"
          block
          icon={out || full ? undefined : 'plus'}
          disabled={out || full}
          aria-label={out || full ? undefined : `Thêm ${p.name} vào giỏ`}
          onClick={() => {
            cart.add(p)
            toast.show(
              <>
                Đã thêm <strong>{p.name}</strong> vào giỏ.
              </>,
            )
          }}
        >
          {out ? 'Hết hàng' : full ? 'Đã đủ trong giỏ' : 'Thêm vào giỏ'}
        </Button>
      </div>
    </article>
  )
}

function NoProducts({
  q,
  category,
  beyond,
  onReset,
  onFirst,
}: {
  q: string
  category: Category | ''
  beyond: boolean
  onReset: () => void
  onFirst: () => void
}) {
  if (beyond) {
    return (
      <Notice title="Trang này không có sản phẩm" text="Danh sách đã ngắn lại. Bạn quay về trang đầu nhé.">
        <Button onClick={onFirst}>Về trang đầu</Button>
      </Notice>
    )
  }
  const inCategory = category && ` trong loại ${CATEGORY_LABEL[category]}`
  if (!q && !category) return <Notice title="Kệ hàng đang trống" text="Cửa hàng chưa có sản phẩm nào. Bạn quay lại sau nhé." />
  return (
    <Notice
      title="Không tìm thấy sản phẩm nào"
      text={q ? `Không có sản phẩm nào khớp với “${q}”${inCategory}.` : `Chưa có sản phẩm nào${inCategory}.`}
    >
      <Button icon="x" onClick={onReset}>
        Xóa bộ lọc
      </Button>
    </Notice>
  )
}

function GridSkeleton() {
  return (
    <Loading>
      <div className="grid">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`card sk-card ${i < 2 ? 'card-wide' : ''}`}>
            <Skeleton />
            <div className="card-body">
              <Skeleton />
              <Skeleton />
              <Skeleton />
              <Skeleton className="sk-pill" />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  )
}
