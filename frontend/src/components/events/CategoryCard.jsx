import clsx from 'clsx'

/**
 * CategoryCard
 * ------------
 * Clickable category tile. Two variants:
 *   tile    — square card for the Home category grid
 *   chip    — compact pill for the Explore sidebar filter
 *
 * Props:
 *   category  { id, name, slug, color_hex }
 *   variant   'tile' | 'chip'  (default 'tile')
 *   active    boolean — highlights as selected
 *   onClick   () => void
 *   count     number — optional event count label
 */
export default function CategoryCard({
  category,
  variant = 'tile',
  active  = false,
  onClick,
  count,
}) {
  const Icon  = CATEGORY_ICONS[category.slug] ?? CATEGORY_ICONS.other
  const color = category.color_hex ?? '#888780'

  if (variant === 'chip') {
    return (
      <button
        onClick={onClick}
        className={clsx(
          'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium',
          'border transition-all duration-150 select-none w-full text-left',
          active
            ? 'border-transparent text-white'
            : 'border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink',
        )}
        style={active ? { background: color, borderColor: color } : undefined}
        aria-pressed={active}
      >
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
          style={{ background: active ? 'rgba(255,255,255,0.25)' : `${color}18`, color: active ? '#fff' : color }}
        >
          <Icon size={12} />
        </span>
        <span className="flex-1 truncate">{category.name}</span>
        {count !== undefined && (
          <span
            className={clsx(
              'ml-auto rounded-full px-1.5 py-px text-2xs font-semibold leading-none',
              active ? 'bg-white/20 text-white' : 'bg-canvas text-ink-faint',
            )}
          >
            {count}
          </span>
        )}
      </button>
    )
  }

  // ── Tile variant ──────────────────────────────────────────────────────────
  return (
    <button
      onClick={onClick}
      className={clsx(
        'group flex flex-col items-start gap-3 rounded-2xl p-5',
        'border transition-all duration-200 text-left select-none',
        active
          ? 'border-transparent text-white'
          : 'card-hover border-edge',
      )}
      style={
        active
          ? { background: color }
          : { '--hover-bg': `${color}0A` }
      }
      aria-pressed={active}
    >
      {/* Icon circle */}
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-200"
        style={{
          background: active ? 'rgba(255,255,255,0.2)' : `${color}15`,
          color:       active ? '#fff' : color,
        }}
      >
        <Icon size={18} />
      </span>

      {/* Name */}
      <div>
        <p
          className={clsx(
            'font-display font-bold text-sm leading-tight',
            active ? 'text-white' : 'text-ink',
          )}
        >
          {category.name}
        </p>
        {count !== undefined && (
          <p className={clsx('text-2xs mt-0.5', active ? 'text-white/70' : 'text-ink-faint')}>
            {count} events
          </p>
        )}
      </div>
    </button>
  )
}

// ── SVG icons keyed by category slug ─────────────────────────────────────
function Icon({ d, size = 16, viewBox = '0 0 24 24' }) {
  return (
    <svg width={size} height={size} viewBox={viewBox} fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const CATEGORY_ICONS = {
  music:       ({ size }) => <Icon size={size} d="M9 18V5l12-2v13M9 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm12-2c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z" />,
  sports:      ({ size }) => <Icon size={size} d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M2.1 12.5l4.9-1.5 3 3-1.5 4.9M21.9 11.5l-4.9 1.5-3-3 1.5-4.9M8.5 2.5l1.5 5-3 3-5-1.5" />,
  arts:        ({ size }) => <Icon size={size} d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />,
  food:        ({ size }) => <Icon size={size} d="M3 11l19-9-9 19-2-8-8-2z" />,
  tech:        ({ size }) => <Icon size={size} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
  community:   ({ size }) => <Icon size={size} d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />,
  education:   ({ size }) => <Icon size={size} d="M22 10v6M2 10l10-5 10 5-10 5-10-5zM6 12v5c3.333 2 8.667 2 12 0v-5" />,
  health:      ({ size }) => <Icon size={size} d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />,
  environment: ({ size }) => <Icon size={size} d="M12 22V12M12 12C12 7 17 3 17 3s1 5-2 8c3-1 7 1 7 1s-3 3-7 2M12 12C12 7 7 3 7 3S6 8 9 11C6 10 2 12 2 12s3 3 7 2" />,
  other:       ({ size }) => <Icon size={size} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093M12 21a1 1 0 100-2 1 1 0 000 2z" />,
}
