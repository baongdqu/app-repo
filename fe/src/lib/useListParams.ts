import { useSearchParams } from 'react-router'

/** Bộ lọc danh sách nằm trên URL (nguồn duy nhất), nên nút Back và F5 luôn khôi phục đúng. */
export function useListParams() {
  const [params, setParams] = useSearchParams()
  const page = Math.min(1_000_000, Math.max(1, Math.trunc(Number(params.get('page'))) || 1))

  /** Query string mới; đổi bộ lọc thì tự về trang 1. */
  const search = (next: Record<string, string>) => {
    const p = new URLSearchParams(params)
    p.delete('page')
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    return p
  }

  return {
    page,
    get: (key: string, allowed?: readonly string[]) => {
      const v = params.get(key) ?? ''
      return !allowed || allowed.includes(v) ? v : ''
    },
    /** Link giữ các bộ lọc khác, dùng cho phím lọc. */
    href: (next: Record<string, string>) => ({ search: search(next).toString() }),
    update: (next: Record<string, string>) => setParams(search(next)),
    setPage: (n: number) => setParams(search({ page: n > 1 ? String(n) : '' })),
    reset: () => setParams({}),
  }
}
