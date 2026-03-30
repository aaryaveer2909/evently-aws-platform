import { useState } from 'react'
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
} from 'recharts'
import KPICard from '../../components/ui/KPICard.jsx'
import { useAnalytics } from '../../hooks/useAnalytics.js'
import { formatRate } from '../../utils/formatters.js'

// Brand colours used in charts
const CHART_ACCENT   = '#E84028'
const CHART_SUCCESS  = '#1A7F55'
const CHART_WARNING  = '#B45309'
const CHART_NEUTRAL  = '#C9C7C2'
const CHART_INK_MUTED = '#6B6B68'

const PERIODS = [
  { value: 'day',   label: 'Daily' },
  { value: 'week',  label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
]

// Custom tooltip styled to match the design system
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="card shadow-card-hover px-4 py-3 text-xs space-y-1.5 min-w-[140px]">
      <p className="font-semibold text-ink mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
            <span className="text-ink-muted capitalize">{p.name}</span>
          </div>
          <span className="font-medium text-ink">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * AnalyticsDashboard
 * ------------------
 * Fully wired admin analytics page with Recharts visualisations.
 * Fetches from GET /api/admin/analytics — one request on mount.
 */
export default function AnalyticsDashboard() {
  const [period,    setPeriod]    = useState('week')
  const [fromDate,  setFromDate]  = useState('')
  const [toDate,    setToDate]    = useState('')
  const [applied,   setApplied]   = useState({ period: 'week', from_date: '', to_date: '' })

  const { data, loading, error, refetch } = useAnalytics(applied)

  const applyFilters = () => setApplied({ period, from_date: fromDate, to_date: toDate })

  // Build donut data from KPI values
  const donutData = data
    ? [
        { name: 'Approved', value: data.approved_count },
        { name: 'Rejected', value: data.rejected_count },
        { name: 'Pending',  value: data.pending_count  },
      ]
    : []

  return (
    <div className="animate-fade-in">

      {/* ── Page header ── */}
      <div className="border-b border-edge bg-surface">
        <div className="container-page py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-display font-bold text-ink mb-1">Analytics</h1>
              <p className="text-sm text-ink-muted">
                Platform activity and submission trends.
                {data?.generated_at && (
                  <span className="ml-2 text-ink-faint">
                    Updated {new Date(data.generated_at).toLocaleTimeString()}
                  </span>
                )}
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex rounded-xl overflow-hidden border border-edge">
                {PERIODS.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setPeriod(value)}
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      period === value ? 'bg-ink text-canvas' : 'bg-surface text-ink-muted hover:bg-canvas'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="input w-auto text-xs py-1.5" />
              <span className="text-ink-faint text-xs">to</span>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="input w-auto text-xs py-1.5" />
              <button onClick={applyFilters} className="btn-primary py-1.5 px-4 text-xs">Apply</button>
              <button onClick={refetch} disabled={loading} className="btn-ghost py-1.5 px-4 text-xs">
                {loading ? '…' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-8 space-y-8">

        {/* ── Error ── */}
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-danger">
            {error}
          </div>
        )}

        {/* ── KPI row ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <KPICard label="Total submitted" value={data?.total_submissions ?? '—'}  loading={loading} />
          <KPICard label="Approved"        value={data?.approved_count    ?? '—'}  loading={loading} accent />
          <KPICard label="Rejected"        value={data?.rejected_count    ?? '—'}  loading={loading} />
          <KPICard label="Pending"         value={data?.pending_count     ?? '—'}  loading={loading} />
          <KPICard
            label="Approval rate"
            value={data ? formatRate(data.approval_rate) : '—'}
            sub={data ? `${data.approved_count} of ${data.approved_count + data.rejected_count} reviewed` : undefined}
            loading={loading}
          />
        </div>

        {/* ── Submission trend — full width ── */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-display font-bold text-ink">Submission trend</h2>
            <span className="badge badge-neutral capitalize">{applied.period}</span>
          </div>
          {loading || !data ? (
            <div className="h-[240px] skeleton rounded-xl" />
          ) : data.submissions_over_time.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-ink-faint">No data for this period.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={data.submissions_over_time} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_NEUTRAL} strokeOpacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: CHART_INK_MUTED }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: CHART_INK_MUTED }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                <Line type="monotone" dataKey="submitted" stroke={CHART_INK_MUTED}  strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="approved"  stroke={CHART_SUCCESS}    strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="rejected"  stroke={CHART_ACCENT}     strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="pending"   stroke={CHART_WARNING}    strokeWidth={2} dot={false} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ── Bottom row: category + donut ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Category bar chart */}
          <div className="lg:col-span-2 card p-6">
            <h2 className="text-base font-display font-bold text-ink mb-6">By category</h2>
            {loading || !data ? (
              <div className="h-[220px] skeleton rounded-xl" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.category_distribution} margin={{ top: 0, right: 0, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_NEUTRAL} strokeOpacity={0.5} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_INK_MUTED }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: CHART_INK_MUTED }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill={CHART_ACCENT} radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Approval donut */}
          <div className="card p-6 flex flex-col">
            <h2 className="text-base font-display font-bold text-ink mb-6">Status breakdown</h2>
            {loading || !data ? (
              <div className="flex-1 skeleton rounded-xl" style={{ minHeight: 180 }} />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%" cy="50%"
                      innerRadius={54} outerRadius={80}
                      dataKey="value"
                      paddingAngle={2}
                    >
                      <Cell fill={CHART_SUCCESS} />
                      <Cell fill={CHART_ACCENT}  />
                      <Cell fill={CHART_WARNING} />
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Legend */}
                <div className="flex gap-4 mt-2 text-xs">
                  {[
                    { label: 'Approved', color: CHART_SUCCESS, value: data.approved_count },
                    { label: 'Rejected', color: CHART_ACCENT,  value: data.rejected_count },
                    { label: 'Pending',  color: CHART_WARNING, value: data.pending_count  },
                  ].map(({ label, color, value }) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                      <span className="text-ink-muted">{label}</span>
                      <span className="font-medium text-ink">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Top locations — horizontal bar */}
          <div className="lg:col-span-3 card p-6">
            <h2 className="text-base font-display font-bold text-ink mb-6">Top locations (approved events)</h2>
            {loading || !data ? (
              <div className="h-[160px] skeleton rounded-xl" />
            ) : data.location_distribution.length === 0 ? (
              <div className="h-[160px] flex items-center justify-center text-sm text-ink-faint">No approved events yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(160, data.location_distribution.length * 36)}>
                <BarChart
                  data={data.location_distribution}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_NEUTRAL} strokeOpacity={0.5} horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: CHART_INK_MUTED }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: CHART_INK_MUTED }} tickLine={false} axisLine={false} width={90} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill={CHART_INK_MUTED} radius={[0, 4, 4, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
