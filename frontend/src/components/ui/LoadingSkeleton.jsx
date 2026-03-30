import clsx from 'clsx'

/**
 * Skeleton
 * A single animated placeholder block.
 * Props:
 *   className  — pass height / width via Tailwind classes
 *   rounded    — 'md' | 'lg' | 'full' (default 'lg')
 */
export function Skeleton({ className = '', rounded = 'lg' }) {
  return (
    <div
      className={clsx(
        'skeleton',
        rounded === 'full' ? 'rounded-full' : rounded === 'md' ? 'rounded-md' : 'rounded-lg',
        className,
      )}
    />
  )
}

/**
 * EventCardSkeleton
 * Matches the shape of an EventCard — use while fetching event lists.
 */
export function EventCardSkeleton() {
  return (
    <div className="card p-0 overflow-hidden">
      <Skeleton className="h-48 w-full rounded-none rounded-t-2xl" />
      <div className="p-5 space-y-3">
        <Skeleton className="h-3 w-20" rounded="full" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  )
}

/**
 * KPICardSkeleton — for the analytics dashboard
 */
export function KPICardSkeleton() {
  return (
    <div className="card p-5 space-y-3">
      <Skeleton className="h-3 w-24" rounded="full" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-3 w-32" rounded="full" />
    </div>
  )
}

/**
 * TableRowSkeleton — for the review queue
 */
export function TableRowSkeleton({ cols = 4 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className="h-4" style={{ width: `${60 + (i % 3) * 15}%` }} />
        </td>
      ))}
    </tr>
  )
}
