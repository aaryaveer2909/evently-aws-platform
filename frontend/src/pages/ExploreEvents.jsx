import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useEvents, useCategories, useLocations } from '../hooks/useEvents.js'
import EventCard from '../components/events/EventCard.jsx'
import CategoryCard from '../components/events/CategoryCard.jsx'
import { EventCardSkeleton } from '../components/ui/LoadingSkeleton.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import clsx from 'clsx'

/**
 * ExploreEvents
 * -------------
 * Public browse page — sticky sidebar filters + responsive card grid.
 *
 * Layout:
 *   Desktop: 260px sticky sidebar left + fluid card grid right
 *   Mobile:  collapsible filter drawer triggered by "Filters" button
 */
export default function ExploreEvents() {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sortBy, setSortBy] = useState('date_asc')

  const {
    events, total, pages, page, setPage,
    loading, error,
    filters, setFilter,
  } = useEvents(useInitialFilters())

  const { categories } = useCategories()
  const { locations  } = useLocations()

  const hasActiveFilters =
    filters.search || filters.category_id || filters.location ||
    filters.from_date || filters.to_date

  const clearAll = () => {
    setFilter('search',      '')
    setFilter('category_id', '')
    setFilter('location',    '')
    setFilter('from_date',   '')
    setFilter('to_date',     '')
  }

  return (
    <div className="animate-fade-in">

      {/* ── Page header ── */}
      <div className="border-b border-edge bg-surface">
        <div className="container-page py-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-display font-bold text-ink">Explore Events</h1>
              <p className="text-sm text-ink-muted mt-1">
                {loading
                  ? 'Loading events…'
                  : `${total} approved event${total !== 1 ? 's' : ''} in your community`}
              </p>
            </div>

            {/* Search bar in header */}
            <form
              onSubmit={e => { e.preventDefault() }}
              className="flex gap-2 w-full sm:w-auto sm:min-w-[320px]"
            >
              <div className="relative flex-1">
                <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input
                  type="search"
                  placeholder="Search events…"
                  value={filters.search}
                  onChange={e => setFilter('search', e.target.value)}
                  className="input pl-10 pr-4 py-2.5 text-sm w-full"
                  aria-label="Search events"
                />
              </div>
              {/* Mobile: toggle sidebar */}
              <button
                type="button"
                onClick={() => setFiltersOpen(v => !v)}
                className={clsx(
                  'btn-ghost sm:hidden shrink-0 gap-1.5 py-2.5 px-4',
                  hasActiveFilters && 'border-accent text-accent',
                )}
                aria-expanded={filtersOpen}
              >
                <FilterIcon />
                Filters
                {hasActiveFilters && (
                  <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white text-2xs font-bold">
                    {[filters.category_id, filters.location, filters.from_date, filters.to_date].filter(Boolean).length}
                  </span>
                )}
              </button>
            </form>
          </div>

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="mt-4 flex flex-wrap items-center gap-2 animate-fade-in">
              <span className="text-2xs text-ink-faint font-medium uppercase tracking-wider">Active:</span>
              {filters.category_id && (() => {
                const cat = categories.find(c => String(c.id) === String(filters.category_id))
                return cat ? (
                  <ActiveFilterChip
                    label={cat.name}
                    color={cat.color_hex}
                    onRemove={() => setFilter('category_id', '')}
                  />
                ) : null
              })()}
              {filters.location && (
                <ActiveFilterChip label={filters.location} onRemove={() => setFilter('location', '')} />
              )}
              {filters.from_date && (
                <ActiveFilterChip label={`From ${filters.from_date}`} onRemove={() => setFilter('from_date', '')} />
              )}
              {filters.to_date && (
                <ActiveFilterChip label={`Until ${filters.to_date}`} onRemove={() => setFilter('to_date', '')} />
              )}
              <button onClick={clearAll} className="text-2xs text-ink-faint hover:text-ink ml-1 underline underline-offset-2 transition-colors">
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="container-page py-8">
        <div className="flex gap-8">

          {/* ════════════════════════════════
              SIDEBAR — desktop sticky, mobile drawer
          ════════════════════════════════ */}
          <aside
            className={clsx(
              // Desktop: always visible sticky sidebar
              'shrink-0 w-[240px] hidden sm:block',
            )}
          >
            <div className="sticky top-24 space-y-6">
              <SidebarFilters
                categories={categories}
                locations={locations}
                filters={filters}
                setFilter={setFilter}
                clearAll={clearAll}
                hasActive={hasActiveFilters}
              />
            </div>
          </aside>

          {/* Mobile drawer */}
          {filtersOpen && (
            <div className="sm:hidden fixed inset-0 z-40 flex" aria-modal="true">
              {/* Backdrop */}
              <div
                className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
                onClick={() => setFiltersOpen(false)}
              />
              {/* Panel */}
              <div className="relative ml-auto h-full w-[300px] bg-surface overflow-y-auto p-6 shadow-card-hover animate-fade-in">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display font-bold text-lg text-ink">Filters</h2>
                  <button
                    onClick={() => setFiltersOpen(false)}
                    className="rounded-lg p-1.5 text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
                    aria-label="Close filters"
                  >
                    <CloseIcon />
                  </button>
                </div>
                <SidebarFilters
                  categories={categories}
                  locations={locations}
                  filters={filters}
                  setFilter={setFilter}
                  clearAll={clearAll}
                  hasActive={hasActiveFilters}
                />
              </div>
            </div>
          )}

          {/* ════════════════════════════════
              RESULTS GRID
          ════════════════════════════════ */}
          <div className="flex-1 min-w-0">

            {/* Results toolbar */}
            <div className="flex items-center justify-between gap-4 mb-6">
              <p className="text-sm text-ink-muted">
                {loading ? (
                  <span className="skeleton inline-block h-4 w-32 rounded" />
                ) : (
                  <>
                    <span className="font-medium text-ink">{total}</span>
                    {' '}result{total !== 1 ? 's' : ''}
                    {hasActiveFilters ? ' matching your filters' : ''}
                  </>
                )}
              </p>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="input w-auto text-xs py-1.5"
                aria-label="Sort events"
              >
                <option value="date_asc">Date: soonest first</option>
                <option value="date_desc">Date: latest first</option>
                <option value="newest">Recently submitted</option>
              </select>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-danger mb-6 flex items-center justify-between gap-4">
                <span>{error}</span>
                <button onClick={() => window.location.reload()} className="btn-ghost py-1 px-3 text-xs">Retry</button>
              </div>
            )}

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {Array.from({ length: 9 }).map((_, i) => <EventCardSkeleton key={i} />)}
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                icon="🗓️"
                title={hasActiveFilters ? 'No matching events' : 'No events yet'}
                message={
                  hasActiveFilters
                    ? 'Try adjusting your filters or search terms.'
                    : 'Events will appear here once they\'ve been approved.'
                }
                action={
                  hasActiveFilters && (
                    <button onClick={clearAll} className="btn-ghost">Clear all filters</button>
                  )
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {events.map((event, i) => (
                    <EventCard key={event.id} event={event} index={i} />
                  ))}
                </div>
                <Pagination page={page} pages={pages} total={total} limit={12} onPage={setPage} loading={loading} />
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

// ── Sidebar filter panel ──────────────────────────────────────────────────

function SidebarFilters({ categories, locations, filters, setFilter, clearAll, hasActive }) {
  return (
    <div className="space-y-7">

      {/* Clear all */}
      {hasActive && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Filters</span>
          <button onClick={clearAll} className="text-xs text-accent hover:text-accent-hover font-medium transition-colors">
            Clear all
          </button>
        </div>
      )}

      {/* Categories */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint mb-3">Category</h3>
        <div className="space-y-1.5">
          {categories.map(cat => (
            <CategoryCard
              key={cat.id}
              category={cat}
              variant="chip"
              active={String(filters.category_id) === String(cat.id)}
              onClick={() => setFilter('category_id', String(filters.category_id) === String(cat.id) ? '' : cat.id)}
            />
          ))}
        </div>
      </div>

      <div className="border-t border-edge" />

      {/* Location */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint mb-3">Location</h3>
        <select
          value={filters.location}
          onChange={e => setFilter('location', e.target.value)}
          className="input text-sm py-2"
          aria-label="Filter by location"
        >
          <option value="">All locations</option>
          {locations.map(loc => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>
      </div>

      <div className="border-t border-edge" />

      {/* Date range */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint mb-3">Date range</h3>
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs text-ink-muted mb-1">From</label>
            <input
              type="date"
              value={filters.from_date}
              onChange={e => setFilter('from_date', e.target.value)}
              className="input text-sm py-2"
            />
          </div>
          <div>
            <label className="block text-xs text-ink-muted mb-1">Until</label>
            <input
              type="date"
              value={filters.to_date}
              onChange={e => setFilter('to_date', e.target.value)}
              className="input text-sm py-2"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Active filter chip ────────────────────────────────────────────────────

function ActiveFilterChip({ label, color, onRemove }) {
  return (
    <span
      style={color ? { background: `${color}18`, color, border: `1px solid ${color}30` } : undefined}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
        !color && 'bg-canvas border border-edge text-ink-muted',
      )}
    >
      {label}
      <button
        onClick={onRemove}
        className="ml-0.5 rounded-full transition-opacity hover:opacity-60"
        aria-label={`Remove ${label} filter`}
      >
        <CloseIcon size={10} />
      </button>
    </span>
  )
}

// ── Hooks ─────────────────────────────────────────────────────────────────

function useInitialFilters() {
  // Read ?search= and ?category_id= from URL on mount
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  const out = {}
  if (params.get('search'))      out.search      = params.get('search')
  if (params.get('category_id')) out.category_id = params.get('category_id')
  if (params.get('location'))    out.location    = params.get('location')
  return out
}

// ── Icons ─────────────────────────────────────────────────────────────────

function SearchIcon({ className = '' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function FilterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function CloseIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3 3l8 8M11 3L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
