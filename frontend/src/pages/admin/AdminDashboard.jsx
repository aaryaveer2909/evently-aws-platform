import { Link } from 'react-router-dom'
import { KPICardSkeleton } from '../../components/ui/LoadingSkeleton.jsx'

/**
 * AdminDashboard
 * --------------
 * Admin overview — KPI cards + quick links to queue and analytics.
 *
 * Phase 4 implementation will:
 *   - Fetch summary from GET /api/analytics/summary
 *   - Show live KPI cards: total submitted, approved, rejected, pending
 *   - Recent activity feed from GET /api/admin/events?limit=5
 */

const QUICK_LINKS = [
  { to: '/admin/queue',     label: 'Review Queue',     desc: 'Pending submissions awaiting review' },
  { to: '/admin/analytics', label: 'Analytics',        desc: 'Charts, trends, and breakdown data' },
  { to: '/events',          label: 'Browse Events',    desc: 'See events as the public does' },
  { to: '/submit',          label: 'Submit Test Event', desc: 'Test the public submission flow' },
]

export default function AdminDashboard() {
  const loading = true

  return (
    <div className="animate-fade-in">

      {/* ── Page header ── */}
      <div className="border-b border-edge bg-surface">
        <div className="container-page py-8">
          <h1 className="text-3xl font-display font-bold text-ink mb-1">Dashboard</h1>
          <p className="text-sm text-ink-muted">Platform overview and quick access.</p>
        </div>
      </div>

      <div className="container-page py-8 space-y-10">

        {/* ── KPI row ── */}
        <section>
          <h2 className="text-lg font-display font-bold text-ink mb-5">Platform stats</h2>
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => <KPICardSkeleton key={i} />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* KPICard components wired here in Phase 4 */}
            </div>
          )}
        </section>

        {/* ── Quick links ── */}
        <section>
          <h2 className="text-lg font-display font-bold text-ink mb-5">Quick access</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_LINKS.map(({ to, label, desc }) => (
              <Link
                key={to}
                to={to}
                className="card-hover p-5 flex flex-col gap-2 group"
              >
                <span className="font-display font-bold text-ink group-hover:text-accent transition-colors">
                  {label}
                </span>
                <span className="text-xs text-ink-muted leading-relaxed">{desc}</span>
                <span className="text-accent text-xs mt-auto font-medium">Open →</span>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Recent activity placeholder ── */}
        <section>
          <h2 className="text-lg font-display font-bold text-ink mb-5">Recent submissions</h2>
          <div className="card p-6">
            <p className="text-sm text-ink-faint text-center py-8">
              Recent submissions will appear here in Phase 4.
            </p>
          </div>
        </section>

      </div>
    </div>
  )
}
