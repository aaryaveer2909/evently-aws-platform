import clsx from 'clsx'
import StatusBadge from '../ui/StatusBadge.jsx'
import { formatEventDate, formatTableDate, truncate } from '../../utils/formatters.js'

/**
 * EventPreviewPanel
 * -----------------
 * Right-side detail panel for a single admin event.
 * Used by both AdminDashboard (inline) and ReviewQueue (side panel).
 *
 * Props:
 *   event          AdminEventOut | null
 *   onApprove      (event) => void
 *   onReject       (event) => void
 *   onClose        () => void  — optional, shows X button when provided
 *   approvingId    number | null — id being approved (shows spinner)
 *   className      string
 */
export default function EventPreviewPanel({
  event,
  onApprove,
  onReject,
  onClose,
  approvingId = null,
  className = '',
}) {
  if (!event) {
    return (
      <div className={clsx(
        'flex flex-col items-center justify-center text-center py-16 px-6',
        'rounded-2xl border-2 border-dashed border-edge bg-canvas',
        className,
      )}>
        <div className="w-12 h-12 rounded-xl bg-edge flex items-center justify-center mb-4">
          <EyeIcon className="text-ink-faint" />
        </div>
        <p className="text-sm font-medium text-ink-muted">Select an event</p>
        <p className="text-xs text-ink-faint mt-1">Click any row to preview its details here</p>
      </div>
    )
  }

  const isPending  = event.status === 'pending'
  const isApproving = approvingId === event.id

  return (
    <div className={clsx('card overflow-hidden flex flex-col', className)}>

      {/* ── Image header ── */}
      <div className="relative h-44 shrink-0 bg-canvas overflow-hidden">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ background: event.category?.color_hex ? `${event.category.color_hex}12` : '#F1EFE8' }}
          >
            <span
              className="font-display text-6xl font-bold select-none"
              style={{ color: event.category?.color_hex ?? '#AEADA9' }}
            >
              {event.title?.charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* Status badge */}
        <div className="absolute top-3 left-3">
          <StatusBadge status={event.status} />
        </div>

        {/* Close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 transition-colors"
            aria-label="Close preview"
          >
            <CloseIcon size={12} />
          </button>
        )}

        {/* Category pill */}
        {event.category && (
          <div className="absolute bottom-3 left-3">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-1 text-2xs font-semibold text-white leading-none"
              style={{ background: `${event.category.color_hex ?? '#888780'}e0` }}
            >
              {event.category.name}
            </span>
          </div>
        )}
      </div>

      {/* ── Body ── */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">

        {/* Title + meta */}
        <div>
          <h3 className="font-display text-lg font-bold text-ink leading-snug mb-3">
            {event.title}
          </h3>

          <div className="grid grid-cols-1 gap-2">
            <MetaRow icon={<CalIcon />} label="Date">
              {formatEventDate(event.event_date)}
            </MetaRow>
            <MetaRow icon={<PinIcon />} label="Location">
              {event.location}
            </MetaRow>
            <MetaRow icon={<UserIcon />} label="Organiser">
              {event.organizer_name}
              <a
                href={`mailto:${event.organizer_email}`}
                className="ml-2 text-accent hover:underline"
              >
                {event.organizer_email}
              </a>
            </MetaRow>
            <MetaRow icon={<ClockIcon />} label="Submitted">
              {formatTableDate(event.submitted_at)}
            </MetaRow>
            {event.reviewed_at && (
              <MetaRow icon={<CheckCircleIcon />} label="Reviewed">
                {formatTableDate(event.reviewed_at)}
                {event.reviewed_by_email && (
                  <span className="ml-1 text-ink-faint">by {event.reviewed_by_email}</span>
                )}
              </MetaRow>
            )}
          </div>
        </div>

        <div className="border-t border-edge" />

        {/* Description */}
        <div>
          <p className="text-2xs font-semibold uppercase tracking-wider text-ink-faint mb-2">Description</p>
          <p className="text-sm text-ink-muted leading-relaxed">
            {event.description || <em className="text-ink-faint">No description provided.</em>}
          </p>
        </div>

        {/* Rejection reason — shown when rejected */}
        {event.status === 'rejected' && event.rejection_reason && (
          <>
            <div className="border-t border-edge" />
            <div className="rounded-xl bg-red-50 border border-red-200 p-4">
              <p className="text-2xs font-semibold uppercase tracking-wider text-danger mb-1.5">
                Rejection reason
              </p>
              <p className="text-sm text-danger/80 leading-relaxed">
                {event.rejection_reason}
              </p>
            </div>
          </>
        )}
      </div>

      {/* ── Action buttons — only for pending ── */}
      {isPending && (
        <div className="shrink-0 border-t border-edge p-4 flex gap-3">
          <button
            onClick={() => onApprove(event)}
            disabled={isApproving}
            className={clsx(
              'flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-colors',
              'bg-green-50 border border-green-200 text-success',
              'hover:bg-green-100 disabled:opacity-50 disabled:cursor-not-allowed',
            )}
          >
            {isApproving ? (
              <><SpinnerIcon className="text-success" /> Approving…</>
            ) : (
              <><ThumbUpIcon /> Approve</>
            )}
          </button>

          <button
            onClick={() => onReject(event)}
            disabled={isApproving}
            className={clsx(
              'flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-colors',
              'bg-red-50 border border-red-200 text-danger',
              'hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed',
            )}
          >
            <ThumbDownIcon /> Reject
          </button>
        </div>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────

function MetaRow({ icon, label, children }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-ink-faint">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="text-2xs text-ink-faint block">{label}</span>
        <div className="text-xs text-ink font-medium leading-snug mt-0.5">{children}</div>
      </div>
    </div>
  )
}

// ── Icons ─────────────────────────────────────────────────────────────────

function EyeIcon({ className = '' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className={className}>
      <path d="M1 10s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7z" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  )
}
function CloseIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <path d="M3 3l8 8M11 3L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function CalIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <rect x="0.75" y="2" width="11.5" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M4 0.75v2.5M9 0.75v2.5M0.75 5h11.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function PinIcon() {
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <path d="M6 0a6 6 0 016 6c0 4.5-6 8-6 8S0 10.5 0 6a6 6 0 016-6zm0 4a2 2 0 100 4 2 2 0 000-4z"/>
    </svg>
  )
}
function UserIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <circle cx="6.5" cy="4" r="2.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M1 12c0-2.485 2.462-4 5.5-4s5.5 1.515 5.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function ClockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M6.5 3.5V7l2.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function CheckCircleIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M3.5 6.5l2 2 4-4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function ThumbUpIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M4 13V6.5L7 1l.75.25c.5.166.75.583.75 1.25L8 5.5h4.5c.333.167.5.5.5 1v1l-.5 1.5-.5 1.5-.75 1.5-.75 1H4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
      <path d="M4 6.5H2a.75.75 0 00-.75.75V12.5c0 .414.336.5.75.5h2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function ThumbDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M10 1V7.5L7 13l-.75-.25c-.5-.166-.75-.583-.75-1.25L5.5 8.5H1c-.333-.167-.5-.5-.5-1v-1l.5-1.5.5-1.5.75-1.5.75-1H10z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
      <path d="M10 7.5h2a.75.75 0 01.75.75V1.5c0-.414-.336-.5-.75-.5H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function SpinnerIcon({ className = '' }) {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className={clsx('animate-spin', className)}>
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.3"/>
      <path d="M7 1.5A5.5 5.5 0 0112.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
