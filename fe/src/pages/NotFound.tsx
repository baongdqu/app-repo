import { LinkButton } from '../components/ui'

export function NotFound() {
  return (
    <div className="page page-center">
      <div className="nf">
        <div className="nf-keys" role="img" aria-label="404">
          <span>4</span>
          <span>0</span>
          <span>4</span>
        </div>
        <div className="nf-text">
          <h1>Phím này không có trên bàn</h1>
          <p>Không tìm thấy trang bạn mở. Có thể đường dẫn đã sai hoặc đã đổi.</p>
        </div>
        <div className="nf-links">
          <LinkButton to="/" icon="home">
            Về cửa hàng
          </LinkButton>
          <LinkButton to="/orders" variant="secondary">
            Tra cứu đơn
          </LinkButton>
        </div>
      </div>
    </div>
  )
}
