import clsx from 'clsx'

const STATUS_MAP = {
  pending:  { label: 'Pending',  className: 'badge-warning' },
  approved: { label: 'Approved', className: 'badge-success' },
  rejected: { label: 'Rejected', className: 'badge-danger'  },
}

/**
 * StatusBadge
 * Props:
 *   status  'pending' | 'approved' | 'rejected'
 *   size    'sm' | 'md' (default 'md')
 */
export default function StatusBadge({ status, size = 'md' }) {
  const { label, className } = STATUS_MAP[status] ?? STATUS_MAP.pending

  return (
    <span
      className={clsx(
        'badge font-medium',
        className,
        size === 'sm' && 'text-2xs px-2 py-px',
      )}
    >
      {label}
    </span>
  )
}
