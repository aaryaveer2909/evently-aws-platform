import clsx from 'clsx'

/**
 * KPICard
 * -------
 * Metric display card for the analytics dashboard.
 *
 * Props:
 *   label    string — e.g. "Total submitted"
 *   value    string | number — the big number
 *   sub      string — optional small line below value (e.g. "vs last month")
 *   accent   boolean — highlight in accent colour
 *   loading  boolean — shows skeleton when true
 */
export default function KPICard({ label, value, sub, accent = false, loading = false }) {
  if (loading) {
    return (
      <div className="card p-5 space-y-3">
        <div className="skeleton h-3 w-24 rounded-full" />
        <div className="skeleton h-8 w-16" />
        {sub && <div className="skeleton h-3 w-32 rounded-full" />}
      </div>
    )
  }

  return (
    <div className={clsx(
      'card p-5 transition-shadow duration-200 hover:shadow-card-hover',
      accent && 'border-accent/30 bg-accent/[0.03]',
    )}>
      <p className="text-2xs font-semibold uppercase tracking-wider text-ink-faint mb-2">
        {label}
      </p>
      <p className={clsx(
        'font-display text-3xl font-bold leading-none',
        accent ? 'text-accent' : 'text-ink',
      )}>
        {value}
      </p>
      {sub && (
        <p className="text-xs text-ink-muted mt-2">{sub}</p>
      )}
    </div>
  )
}
