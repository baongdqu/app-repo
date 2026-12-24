import { Component, type ReactNode } from 'react'
import { Button, Notice } from './ui'

/** Lưới an toàn: một trang bị lỗi khi vẽ thì đầu trang và chân trang vẫn còn, không trắng trang. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Notice alert mood="sad" title="Trang này đang gặp lỗi" text="Bạn tải lại trang để thử lại nhé.">
        <Button icon="refresh" onClick={() => window.location.reload()}>
          Tải lại trang
        </Button>
      </Notice>
    )
  }
}
