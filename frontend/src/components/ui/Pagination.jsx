import clsx from 'clsx'

/**
 * Pagination
 * ----------
 * Page number controls with prev/next and a window of page buttons.
 *
 * Props:
 *   page       current page (1-based)
 *   pages      total number of pages
 *   total      total item count (for "Showing X–Y of Z")
 *   limit      items per page
 *   onPage     (newPage: number) => void
 *   loading    bool — disables buttons while fetching
 */
export default function Pagination({ page, pages, total, limit = 12, onPage, loading = false }) {
  if (pages <= 1) return null

  // Build the window of page buttons: always show first, last, current ±1
  const getPageNumbers = () => {
    const range = new Set([1, pages, page, page - 1, page + 1].filter(p => p >= 1 && p <= pages))
    const sorted = [...range].sort((a, b) => a - b)

    // Insert null for gaps
    const result = []
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push(null)
      result.push(sorted[i])
    }
    return result
  }

  const from = Math.min((page - 1) * limit + 1, total)
  const to   = Math.min(page * limit, total)

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8">

      {/* Showing X–Y of Z */}
      <p className="text-xs text-ink-faint">
        Showing <span className="font-medium text-ink-muted">{from}–{to}</span> of{' '}
        <span className="font-medium text-ink-muted">{total}</span> events
      </p>

      {/* Controls */}
      <div className="flex items-center gap-1">

        {/* Prev */}
        <PaginationButton
          onClick={() => onPage(page - 1)}
          disabled={page <= 1 || loading}
          aria-label="Previous page"
        >
          <ChevronLeft />
        </PaginationButton>

        {/* Page numbers */}
        {getPageNumbers().map((p, i) =>
          p === null ? (
            <span key={`gap-${i}`} className="px-1 text-ink-faint text-sm select-none">…</span>
          ) : (
            <PaginationButton
              key={p}
              onClick={() => p !== page && onPage(p)}
              active={p === page}
              disabled={loading}
            >
              {p}
            </PaginationButton>
          )
        )}

        {/* Next */}
        <PaginationButton
          onClick={() => onPage(page + 1)}
          disabled={page >= pages || loading}
          aria-label="Next page"
        >
          <ChevronRight />
        </PaginationButton>
      </div>
    </div>
  )
}

function PaginationButton({ children, onClick, active, disabled, ...props }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-2',
        'text-sm font-medium transition-colors duration-150 select-none',
        active
          ? 'bg-ink text-canvas cursor-default'
          : 'text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed',
      )}
      {...props}
    >
      {children}
    </button>
  )
}

function ChevronLeft() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M8.5 3L5 7l3.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M5.5 3L9 7l-3.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
