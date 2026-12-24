/** Bộ icon nét của KeyLab, lấy màu theo chữ (currentColor). */
const PATHS = {
  bolt: (<><path d="M13 3L5 14h6l-1 7 8-11h-6z" /></>),
  cart: (<><path d="M3 4h3l2.4 11h10L21 8H7" /><circle cx="10" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></>),
  cash: (<><rect x="2" y="6" width="20" height="12" rx="3" /><circle cx="12" cy="12" r="3" /></>),
  check: (<><path d="M4 13l5 5L20 6" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  copy: (<><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>),
  down: (<><path d="M5 9l7 7 7-7" /></>),
  edit: (<><path d="M4 20l1-5L16 4l4 4L9 19z" /></>),
  home: (<><path d="M4 11l8-7 8 7v9H4z" /></>),
  left: (<><path d="M15 5l-7 7 7 7" /></>),
  minus: (<><path d="M5 12h14" /></>),
  plus: (<><path d="M12 5v14M5 12h14" /></>),
  right: (<><path d="M9 5l7 7-7 7" /></>),
  refresh: (<><path d="M20 11a8 8 0 1 0-2 6" /><path d="M20 4v7h-7" /></>),
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></>),
  trash: (<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>),
  truck: (<><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z" /><circle cx="7" cy="18" r="1.8" /><circle cx="18" cy="18" r="1.8" /></>),
  warn: (<><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.1" /></>),
  x: (<><path d="M6 6l12 12M18 6L6 18" /></>),
}

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className ? `icon ${className}` : 'icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  )
}
