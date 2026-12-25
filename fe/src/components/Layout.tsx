import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import logoMark from '../assets/logo-mark.svg'
import { api, type Version } from '../lib/api'
import { useCart } from '../lib/cart'
import { useMedia } from '../lib/useMedia'
import { ErrorBoundary } from './ErrorBoundary'
import { Icon } from './Icon'

export function Layout() {
  const { pathname } = useLocation()
  const isAdmin = /^\/admin(\/|$)/.test(pathname)

  // Phải dùng thân hàm { }: Chrome mới trả về Promise từ scrollTo(), nếu return ra ngoài
  // React sẽ gọi Promise đó như hàm cleanup → crash trắng trang khi đổi route.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="app">
      <a href="#noi-dung" className="skip-link">
        Tới nội dung chính
      </a>
      {isAdmin ? <AdminHeader pathname={pathname} /> : <StoreHeader pathname={pathname} />}
      <main id="noi-dung" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}

function Logo() {
  return (
    <span className="logo">
      <img src={logoMark} alt="" width="42" height="42" />
      KeyLab
    </span>
  )
}

const current = (active: boolean) => (active ? 'page' : undefined)

function StoreHeader({ pathname }: { pathname: string }) {
  const { count } = useCart()
  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo-link" aria-label="KeyLab, về cửa hàng">
          <Logo />
        </Link>
        <nav className="tabs" aria-label="Chính">
          <Link to="/" aria-current={current(pathname === '/' || pathname.startsWith('/products/'))}>
            Cửa hàng
          </Link>
          <Link to="/orders" aria-current={current(pathname.startsWith('/orders'))}>
            Tra cứu đơn
          </Link>
          <Link to="/admin/products">Quản trị</Link>
        </nav>
        <Link to="/cart" className="cart-btn" aria-label={`Giỏ hàng, ${count} sản phẩm`} aria-current={current(pathname === '/cart')}>
          <Icon name="cart" size={20} />
          <span className="cart-label">Giỏ hàng</span>
          <span className="cart-count">{count > 999 ? '999+' : count}</span>
        </Link>
      </div>
    </header>
  )
}

function AdminHeader({ pathname }: { pathname: string }) {
  return (
    <header className="admin-header">
      <div className="admin-header-inner">
        <span className="admin-brand">
          <Logo />
          <span className="admin-stamp">Quản trị</span>
        </span>
        <nav className="admin-nav" aria-label="Quản trị">
          <Link to="/admin/products" aria-current={current(pathname === '/admin/products')}>
            Sản phẩm
          </Link>
          <Link to="/admin/orders" aria-current={current(pathname === '/admin/orders')}>
            Đơn hàng
          </Link>
        </nav>
        <Link to="/" className="admin-back">
          <Icon name="left" />
          Về cửa hàng
        </Link>
      </div>
      <div className="stripes" aria-hidden="true" />
    </header>
  )
}

const POLL_MS = 30_000

type Health = { state: 'loading' } | { state: 'up'; v: Version } | { state: 'down' }

/** Gọi /api/version khi mở trang, rồi mỗi 30 giây trong lúc tab đang hiện. */
function useHealth() {
  const [h, setH] = useState<Health>({ state: 'loading' })
  useEffect(() => {
    const ctl = new AbortController()
    const check = () => {
      if (document.hidden) return
      api.version(ctl.signal).then(
        (v) => setH({ state: 'up', v }),
        () => !ctl.signal.aborted && setH({ state: 'down' }),
      )
    }
    check()
    const t = setInterval(check, POLL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      ctl.abort()
      clearInterval(t)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return h
}

function Footer() {
  const h = useHealth()
  const commit = h.state === 'up' && h.v.commit && h.v.commit !== 'unknown' ? ` · ${h.v.commit.slice(0, 7)}` : ''
  return (
    <footer className="footer">
      <Hills />
      <div className="footer-body">
        <div className="footer-inner">
          <div className="footer-row">
            <Logo />
            <span>Đồ án DevOps · NT548.R11</span>
            <span className="footer-status">
              <span>
                {h.state === 'up' && `Phiên bản ${h.v.version}${commit}`}
                {h.state === 'down' && 'Phiên bản: chưa rõ'}
              </span>
              <span className="health" role="status">
                <span className={`dot dot-${h.state}`} aria-hidden="true" />
                {h.state === 'up' ? 'API đang hoạt động' : h.state === 'down' ? 'API không phản hồi' : 'Đang kiểm tra API'}
              </span>
            </span>
          </div>
          <p className="credits">
            Ảnh minh họa (đã cắt cúp): Triple-green và blakespot, Flickr, CC BY 2.0; geekabit, CC0; Bruce, Jacob Pretorius, Jay Zhang, JL
            Cabrera và Girl with red hat, Unsplash.
          </p>
        </div>
      </div>
    </footer>
  )
}

function Hills() {
  const small = useMedia('(max-width: 699px)')
  return (
    <svg
      className="hills"
      aria-hidden="true"
      viewBox={small ? '780 0 600 150' : '0 0 1440 150'}
      preserveAspectRatio={small ? 'none' : 'xMidYMax slice'}
    >
      <path d="M968 118A112 112 0 0 1 1192 118z" fill="var(--mustard)" />
      <path d="M996 118A84 84 0 0 1 1164 118z" fill="var(--orange)" />
      <path d="M1024 118A56 56 0 0 1 1136 118z" fill="var(--rust)" />
      <path d="M0 95Q180 20 420 80T860 90T1240 78T1440 100V142H0z" fill="var(--avocado)" />
      <path d="M0 128Q260 70 560 118T1080 116T1440 112V150H0z" fill="var(--footer-bg)" />
    </svg>
  )
}
