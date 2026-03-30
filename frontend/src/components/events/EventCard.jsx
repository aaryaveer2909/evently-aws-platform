import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { formatShortDate, isEventPast, truncate } from '../../utils/formatters.js'

/**
 * EventCard
 * ---------
 * Primary event display unit. Three variants:
 *   default    — standard grid card (poster + body)
 *   compact    — shorter image, less body text
 *   horizontal — side-by-side thumbnail + text (sidebar / list)
 *
 * Props:
 *   event    EventOut
 *   variant  'default' | 'compact' | 'horizontal'
 *   index    number — staggered animation delay
 */
export default function EventCard({ event, variant = 'default', index = 0 }) {
  const past  = isEventPast(event.event_date)
  const delay = `${Math.min(index, 7) * 60}ms`

  // ── Horizontal (list/sidebar) ──────────────────────────────────────────
  if (variant === 'horizontal') {
    return (
      <Link
        to={`/events/${event.id}`}
        className={clsx(
          'card-hover group flex gap-4 overflow-hidden p-4',
          past && 'opacity-60',
        )}
      >
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-canvas">
          {event.image_url
            ? <img src={event.image_url} alt={event.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
            : <ImagePlaceholder title={event.title} color={event.category?.color_hex} small />
          }
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-1">
          {event.category && (
            <span className="text-2xs font-semibold uppercase tracking-wider" style={{ color: event.category.color_hex }}>
              {event.category.name}
            </span>
          )}
          <h3 className="font-display font-bold text-sm text-ink leading-snug group-hover:text-accent transition-colors duration-150 line-clamp-2">
            {event.title}
          </h3>
          <p className="text-2xs text-ink-faint">{formatShortDate(event.event_date)} · {event.location}</p>
        </div>
      </Link>
    )
  }

  // ── Default / Compact ──────────────────────────────────────────────────
  return (
    <Link
      to={`/events/${event.id}`}
      className={clsx(
        'card-hover group flex flex-col overflow-hidden p-0 animate-fade-up',
        past && 'opacity-70',
      )}
      style={{ animationDelay: delay }}
    >
      {/* Poster */}
      <div className={clsx(
        'relative overflow-hidden bg-canvas',
        variant === 'compact' ? 'h-44' : 'h-52',
      )}>
        {event.image_url
          ? <img src={event.image_url} alt={event.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
          : <ImagePlaceholder title={event.title} color={event.category?.color_hex} />
        }

        {/* Subtle gradient on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {past && (
          <div className="absolute top-3 right-3">
            <span className="badge badge-neutral text-2xs bg-white/90 backdrop-blur-sm">Past</span>
          </div>
        )}

        {event.category && (
          <div className="absolute bottom-3 left-3">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-1 text-2xs font-semibold leading-none text-white backdrop-blur-sm"
              style={{ background: `${event.category.color_hex ?? '#888780'}dd` }}
            >
              {event.category.name}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className={clsx('flex flex-1 flex-col', variant === 'compact' ? 'p-4' : 'p-5')}>
        <p className="text-2xs font-semibold uppercase tracking-wider text-ink-faint mb-2">
          {formatShortDate(event.event_date)}
        </p>

        <h3 className={clsx(
          'font-display font-bold text-ink leading-snug mb-2 group-hover:text-accent transition-colors duration-150',
          variant === 'compact' ? 'text-base line-clamp-2' : 'text-lg',
        )}>
          {event.title}
        </h3>

        {variant !== 'compact' && (
          <p className="text-sm text-ink-muted leading-relaxed mb-4 line-clamp-2 flex-1">
            {truncate(event.description, 110)}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs text-ink-faint min-w-0">
            <PinIcon />
            <span className="truncate">{event.location}</span>
          </span>
          <span className="text-accent text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-150 shrink-0">→</span>
        </div>
      </div>
    </Link>
  )
}

function ImagePlaceholder({ title, color, small = false }) {
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ background: color ? `${color}12` : '#F1EFE8' }}>
      <span className={clsx('font-display font-bold select-none', small ? 'text-2xl' : 'text-5xl')} style={{ color: color ?? '#888780' }}>
        {title?.charAt(0).toUpperCase() ?? '?'}
      </span>
    </div>
  )
}

function PinIcon() {
  return (
    <svg width="10" height="13" viewBox="0 0 10 13" fill="currentColor" aria-hidden="true" className="shrink-0">
      <path d="M5 0a5 5 0 015 5c0 3.5-5 8-5 8S0 8.5 0 5a5 5 0 015-5zm0 3a2 2 0 100 4 2 2 0 000-4z"/>
    </svg>
  )
}
