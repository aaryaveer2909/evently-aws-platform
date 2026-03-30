import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Skeleton } from '../components/ui/LoadingSkeleton.jsx'
import { getEvent } from '../api/events.js'
import { formatEventDate, isEventPast, timeAgo } from '../utils/formatters.js'

/**
 * EventDetail
 * -----------
 * Public single-event detail page.
 * Fetches GET /api/events/:id — returns 404 if not approved.
 *
 * Layout (desktop): 2/3 left column (poster + description) |
 *                   1/3 right column sticky meta card
 */
export default function EventDetail() {
  const { id }     = useParams()
  const navigate   = useNavigate()

  const [event,   setEvent]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError(null)

    getEvent(id)
      .then(setEvent)
      .catch((err) => {
        if (err.status === 404) {
          setError('not_found')
        } else {
          setError(err.message ?? 'Failed to load event.')
        }
      })
      .finally(() => setLoading(false))
  }, [id])

  // ── Not found ─────────────────────────────────────────────────────────────
  if (!loading && error === 'not_found') {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center min-h-[calc(100vh-16rem)] text-center px-6 py-20 gap-6">
        <div className="w-16 h-16 rounded-2xl bg-canvas border border-edge flex items-center justify-center text-2xl">
          🗓️
        </div>
        <div>
          <h1 className="text-2xl font-display font-bold text-ink mb-2">Event not found</h1>
          <p className="text-sm text-ink-muted max-w-sm">
            This event may not exist, hasn't been approved yet, or has been removed.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/events" className="btn-primary">Browse events</Link>
          <button onClick={() => navigate(-1)} className="btn-ghost">Go back</button>
        </div>
      </div>
    )
  }

  // ── Generic error ─────────────────────────────────────────────────────────
  if (!loading && error) {
    return (
      <div className="container-page py-16">
        <div className="max-w-md mx-auto text-center space-y-4">
          <div className="rounded-xl bg-red-50 border border-red-200 px-6 py-5">
            <p className="text-sm font-medium text-danger mb-1">Failed to load event</p>
            <p className="text-xs text-danger/80">{error}</p>
          </div>
          <div className="flex gap-3 justify-center">
            <button onClick={() => window.location.reload()} className="btn-primary">Retry</button>
            <Link to="/events" className="btn-ghost">Browse events</Link>
          </div>
        </div>
      </div>
    )
  }

  const past = event ? isEventPast(event.event_date) : false

  return (
    <div className="animate-fade-in">

      {/* ── Breadcrumb ── */}
      <div className="border-b border-edge bg-surface">
        <div className="container-page py-4">
          <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
            <Link to="/" className="text-ink-muted hover:text-ink transition-colors">Home</Link>
            <ChevronRight />
            <Link to="/events" className="text-ink-muted hover:text-ink transition-colors">Events</Link>
            <ChevronRight />
            <span className="text-ink truncate max-w-[240px]">
              {loading ? <Skeleton className="inline-block h-4 w-32 rounded" /> : event?.title}
            </span>
          </nav>
        </div>
      </div>

      <div className="container-page py-10 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 max-w-6xl">

          {/* ════════════════════════════════════════
              LEFT: Poster + content
          ════════════════════════════════════════ */}
          <div className="lg:col-span-2 space-y-8">

            {/* Poster */}
            {loading ? (
              <Skeleton className="w-full h-72 md:h-[440px] rounded-2xl" />
            ) : (
              <div className="relative overflow-hidden rounded-2xl bg-canvas">
                {event.image_url ? (
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="w-full h-72 md:h-[440px] object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-72 md:h-[440px] flex items-center justify-center"
                    style={{ background: event.category?.color_hex ? `${event.category.color_hex}12` : '#F1EFE8' }}
                  >
                    <span
                      className="font-display text-[8rem] font-bold leading-none select-none"
                      style={{ color: event.category?.color_hex ?? '#AEADA9' }}
                    >
                      {event.title?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}

                {/* Past event ribbon */}
                {past && (
                  <div className="absolute inset-0 bg-black/20 flex items-start justify-end p-4">
                    <span className="badge bg-white/90 text-ink backdrop-blur-sm text-xs font-semibold">
                      Past event
                    </span>
                  </div>
                )}

                {/* Category pill */}
                {event?.category && (
                  <div className="absolute bottom-4 left-4">
                    <span
                      className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm"
                      style={{ background: `${event.category.color_hex ?? '#888780'}dd` }}
                    >
                      {event.category.name}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Title + description */}
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-3/4 rounded-xl" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : (
              <div>
                {/* Past warning */}
                {past && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-5 py-3.5 text-sm text-warning flex items-center gap-3 mb-6">
                    <WarnIcon />
                    This event has already taken place.
                  </div>
                )}

                <h1 className="text-3xl md:text-4xl font-display font-bold text-ink leading-tight mb-6">
                  {event.title}
                </h1>

                <div className="prose-sm max-w-none">
                  <p className="text-ink-muted leading-relaxed text-base whitespace-pre-line">
                    {event.description}
                  </p>
                </div>
              </div>
            )}

          </div>

          {/* ════════════════════════════════════════
              RIGHT: Sticky meta card
          ════════════════════════════════════════ */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-4">

              {/* Meta card */}
              <div className="card p-6 space-y-5">
                {loading ? (
                  <>
                    <Skeleton className="h-4 w-32 rounded-full" />
                    <Skeleton className="h-4 w-48 rounded-full" />
                    <Skeleton className="h-px w-full" />
                    <Skeleton className="h-4 w-36 rounded-full" />
                    <Skeleton className="h-4 w-44 rounded-full" />
                    <Skeleton className="h-4 w-28 rounded-full" />
                  </>
                ) : (
                  <>
                    {/* Category */}
                    {event.category && (
                      <Link
                        to={`/events?category_id=${event.category.id}`}
                        className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
                        style={{
                          background: `${event.category.color_hex ?? '#888780'}15`,
                          color:       event.category.color_hex ?? '#444441',
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: event.category.color_hex }}
                        />
                        {event.category.name}
                      </Link>
                    )}

                    {/* Date & time */}
                    <MetaItem icon={<CalIcon />} label="Date & time">
                      <p className="text-sm font-semibold text-ink">
                        {formatEventDate(event.event_date)}
                      </p>
                      {past && (
                        <p className="text-xs text-ink-faint mt-0.5">
                          {timeAgo(event.event_date)}
                        </p>
                      )}
                    </MetaItem>

                    {/* Location */}
                    <MetaItem icon={<PinIcon />} label="Location">
                      <p className="text-sm font-medium text-ink">{event.location}</p>
                      <Link
                        to={`/events?location=${encodeURIComponent(event.location)}`}
                        className="text-xs text-accent hover:text-accent-hover mt-0.5 inline-block"
                      >
                        More events here →
                      </Link>
                    </MetaItem>

                    <div className="border-t border-edge" />

                    {/* Organiser */}
                    <MetaItem icon={<UserIcon />} label="Organised by">
                      <p className="text-sm font-medium text-ink">{event.organizer_name}</p>
                      <a
                        href={`mailto:${event.organizer_email}`}
                        className="text-xs text-accent hover:text-accent-hover mt-0.5 inline-block truncate max-w-full"
                      >
                        {event.organizer_email}
                      </a>
                    </MetaItem>

                    {/* Submitted */}
                    <MetaItem icon={<ClockIcon />} label="Listed">
                      <p className="text-xs text-ink-muted">{timeAgo(event.submitted_at)}</p>
                    </MetaItem>
                  </>
                )}
              </div>

              {/* Share / contact CTA */}
              {!loading && event && (
                <div className="card p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                    Interested?
                  </p>
                  <a
                    href={`mailto:${event.organizer_email}?subject=Re: ${encodeURIComponent(event.title)}`}
                    className="btn-primary w-full justify-center py-2.5"
                  >
                    <MailIcon />
                    Contact organiser
                  </a>
                  <Link to="/events" className="btn-ghost w-full justify-center py-2">
                    ← Browse more events
                  </Link>
                </div>
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

// ── Shared sub-components ─────────────────────────────────────────────────

function MetaItem({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-ink-faint">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-2xs text-ink-faint uppercase tracking-wider mb-0.5">{label}</p>
        {children}
      </div>
    </div>
  )
}

// ── Icons ─────────────────────────────────────────────────────────────────

function ChevronRight() {
  return <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-ink-faint shrink-0"><path d="M4 2l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
function CalIcon() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><rect x="1" y="2.5" width="13" height="11" rx="2" stroke="currentColor" strokeWidth="1.3"/><path d="M5 1v3M10 1v3M1 6h13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
}
function PinIcon() {
  return <svg width="13" height="16" viewBox="0 0 13 16" fill="currentColor" className="shrink-0"><path d="M6.5 0A6.5 6.5 0 000 6.5C0 10.863 6.5 16 6.5 16S13 10.863 13 6.5A6.5 6.5 0 006.5 0zm0 9a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"/></svg>
}
function UserIcon() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="5" r="3" stroke="currentColor" strokeWidth="1.3"/><path d="M1.5 14c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
}
function ClockIcon() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.3"/><path d="M7.5 4V8l3 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
}
function MailIcon() {
  return <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="3" width="12" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M1 4l6 4.5L13 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
}
function WarnIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2L1.5 14h13L8 2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M8 6.5v3.5M8 11.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
}
