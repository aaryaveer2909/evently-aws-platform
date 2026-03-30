import { useState, useCallback } from 'react'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { TableRowSkeleton } from '../../components/ui/LoadingSkeleton.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import { useToast } from '../../components/ui/Toast.jsx'
import { getPendingEvents, approveEvent, rejectEvent } from '../../api/admin.js'
import { formatTableDate, truncate } from '../../utils/formatters.js'
import { useEffect, useRef } from 'react'

/**
 * ReviewQueue
 * -----------
 * Admin page — live table of pending event submissions.
 * Approve removes the row optimistically; reject opens a reason modal.
 */
export default function ReviewQueue() {
  const toast = useToast()

  const [events,  setEvents]  = useState([])
  const [total,   setTotal]   = useState(0)
  const [pages,   setPages]   = useState(1)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null) // event object
  const [rejectReason, setRejectReason] = useState('')
  const [rejectLoading, setRejectLoading] = useState(false)
  const reasonRef = useRef(null)

  const load = useCallback(async (p = 1) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getPendingEvents({ page: p, limit: 20 })
      setEvents(res.items)
      setTotal(res.total)
      setPages(res.pages)
    } catch (err) {
      setError(err.message ?? 'Failed to load queue.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(page) }, [page, load])

  // Focus reason textarea when modal opens
  useEffect(() => {
    if (rejectTarget) setTimeout(() => reasonRef.current?.focus(), 50)
  }, [rejectTarget])

  // ── Approve ──────────────────────────────────────────────────────────────
  const handleApprove = async (event) => {
    // Optimistic remove
    setEvents(prev => prev.filter(e => e.id !== event.id))
    setTotal(prev => prev - 1)
    try {
      const res = await approveEvent(event.id)
      toast.success(`"${truncate(event.title, 40)}" approved.`)
    } catch (err) {
      // Roll back
      setEvents(prev => [event, ...prev])
      setTotal(prev => prev + 1)
      toast.error(err.message ?? 'Approval failed.')
    }
  }

  // ── Reject ───────────────────────────────────────────────────────────────
  const openRejectModal = (event) => {
    setRejectTarget(event)
    setRejectReason('')
  }

  const confirmReject = async () => {
    if (!rejectTarget || rejectReason.trim().length < 5) return
    setRejectLoading(true)
    const target = rejectTarget
    // Optimistic remove
    setEvents(prev => prev.filter(e => e.id !== target.id))
    setTotal(prev => prev - 1)
    setRejectTarget(null)
    try {
      await rejectEvent(target.id, rejectReason.trim())
      toast.success(`"${truncate(target.title, 40)}" rejected.`)
    } catch (err) {
      setEvents(prev => [target, ...prev])
      setTotal(prev => prev + 1)
      toast.error(err.message ?? 'Rejection failed.')
    } finally {
      setRejectLoading(false)
      setRejectReason('')
    }
  }

  return (
    <div className="animate-fade-in">

      {/* ── Page header ── */}
      <div className="border-b border-edge bg-surface">
        <div className="container-page py-8">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-display font-bold text-ink mb-1">Review Queue</h1>
              <p className="text-sm text-ink-muted">Approve or reject pending event submissions.</p>
            </div>
            <div className="card px-6 py-3 text-center min-w-[100px]">
              <p className="text-2xs text-ink-faint uppercase tracking-wider mb-1">Pending</p>
              <p className="text-2xl font-display font-bold text-ink">
                {loading ? '—' : total}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-8">

        {/* ── Toolbar ── */}
        <div className="flex justify-end mb-5">
          <button
            onClick={() => load(page)}
            disabled={loading}
            className="btn-ghost text-xs py-1.5 px-4"
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-danger mb-6 flex items-center justify-between gap-4">
            <span>{error}</span>
            <button onClick={() => load(page)} className="btn-ghost py-1 px-3 text-xs">Retry</button>
          </div>
        )}

        {/* ── Table ── */}
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-edge bg-canvas">
                  {['Event', 'Category', 'Location', 'Submitted', 'Organiser', 'Actions'].map(col => (
                    <th key={col} className="text-left text-2xs font-semibold uppercase tracking-wider text-ink-faint px-4 py-3 first:pl-5 last:pr-5">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState icon="✅" title="Queue is clear" message="All submissions have been reviewed." />
                    </td>
                  </tr>
                ) : (
                  events.map(event => (
                    <tr key={event.id} className="border-b border-edge last:border-0 hover:bg-canvas/60 transition-colors">
                      <td className="px-4 py-3.5 pl-5">
                        <p className="font-medium text-ink leading-snug">{truncate(event.title, 48)}</p>
                        {event.image_url && (
                          <a href={event.image_url} target="_blank" rel="noreferrer" className="text-2xs text-accent hover:underline">
                            View image
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="badge badge-neutral">{event.category?.name}</span>
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted text-xs">{event.location}</td>
                      <td className="px-4 py-3.5 text-ink-faint text-xs whitespace-nowrap">
                        {formatTableDate(event.submitted_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-ink-muted text-xs">{event.organizer_name}</p>
                        <a href={`mailto:${event.organizer_email}`} className="text-2xs text-accent hover:underline">
                          {event.organizer_email}
                        </a>
                      </td>
                      <td className="px-4 py-3.5 pr-5">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(event)}
                            className="rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-success hover:bg-green-100 transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => openRejectModal(event)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-danger hover:bg-red-100 transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Pagination page={page} pages={pages} total={total} limit={20} onPage={setPage} loading={loading} />
      </div>

      {/* ── Reject modal ── */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-fade-in"
          onClick={e => { if (e.target === e.currentTarget) setRejectTarget(null) }}
        >
          <div className="card w-full max-w-md p-7 animate-fade-up">
            <h2 className="font-display text-xl font-bold text-ink mb-1">Reject event</h2>
            <p className="text-sm text-ink-muted mb-5 leading-relaxed">
              Rejecting <strong className="text-ink">{truncate(rejectTarget.title, 48)}</strong>.
              Provide a reason (min. 5 characters) for your records.
            </p>
            <label className="label">Rejection reason <span className="text-accent">*</span></label>
            <textarea
              ref={reasonRef}
              rows={4}
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              className="input resize-none mb-1"
              placeholder="e.g. Event date is in the past. Please resubmit with a future date."
              maxLength={1000}
            />
            <p className="text-2xs text-ink-faint mb-6 text-right">{rejectReason.length}/1000</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setRejectTarget(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={confirmReject}
                disabled={rejectReason.trim().length < 5 || rejectLoading}
                className="rounded-xl bg-danger px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {rejectLoading ? 'Rejecting…' : 'Confirm rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
