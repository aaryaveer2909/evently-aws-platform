import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import EventCard from '../components/events/EventCard.jsx'
import CategoryCard from '../components/events/CategoryCard.jsx'
import { EventCardSkeleton } from '../components/ui/LoadingSkeleton.jsx'
import { useCategories } from '../hooks/useEvents.js'
import { getEvents } from '../api/events.js'

// ── Mock preview cards for the hero decoration ────────────────────────────
const HERO_PREVIEWS = [
  { label: 'Sat 12 Apr', title: 'Sydney Jazz Festival', cat: 'Music',     color: '#534AB7' },
  { label: 'Sun 20 Apr', title: 'Tech Founders Summit', cat: 'Tech',      color: '#185FA5' },
  { label: 'Fri 18 Apr', title: 'Night Food Market',    cat: 'Food',      color: '#854F0B' },
]

export default function Home() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [featuredEvents, setFeaturedEvents] = useState([])
  const [eventsLoading, setEventsLoading]   = useState(true)
  const { categories } = useCategories()

  useEffect(() => {
    getEvents({ page: 1, limit: 6 })
      .then(res => setFeaturedEvents(res.items ?? []))
      .catch(() => setFeaturedEvents([]))
      .finally(() => setEventsLoading(false))
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/events?search=${encodeURIComponent(searchQuery.trim())}`)
    } else {
      navigate('/events')
    }
  }

  const handleCategoryClick = (cat) => {
    navigate(`/events?category_id=${cat.id}`)
  }

  return (
    <div className="animate-fade-in">

      {/* ════════════════════════════════════════════════════════════════
          HERO
      ════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden border-b border-edge bg-canvas">

        {/* Background dot grid — decorative, aria-hidden */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: 'radial-gradient(circle, #0F0F0E 1px, transparent 1px)',
            backgroundSize:  '28px 28px',
          }}
        />

        {/* Accent blob — top right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full opacity-[0.06]"
          style={{ background: '#E84028' }}
        />

        <div className="container-page py-20 md:py-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">

            {/* ── Left: Text + search ── */}
            <div className="max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-4 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                <span className="text-xs font-semibold text-accent">Community events platform</span>
              </div>

              <h1 className="mb-6 font-display text-5xl font-bold leading-[1.05] tracking-tight text-ink md:text-6xl lg:text-[4.25rem]">
                Find your next<br />
                <span className="text-accent">local event.</span>
              </h1>

              <p className="mb-10 max-w-md text-base leading-relaxed text-ink-muted">
                Music, tech, food, community — discover events submitted by real
                people in your city and share what you're organising.
              </p>

              {/* Search bar */}
              <form onSubmit={handleSearch} className="flex gap-2 mb-8">
                <div className="relative flex-1">
                  <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input
                    type="search"
                    placeholder="Search events, venues, categories…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="input pl-11 pr-4 py-3 text-sm w-full rounded-xl"
                    aria-label="Search events"
                  />
                </div>
                <button type="submit" className="btn-primary px-6 py-3 shrink-0">
                  Search
                </button>
              </form>

              {/* CTA row */}
              <div className="flex flex-wrap items-center gap-3">
                <Link to="/events" className="btn-ghost px-5 py-2.5">
                  Browse all events
                </Link>
                <Link to="/submit" className="text-sm font-medium text-ink-muted hover:text-accent transition-colors">
                  Submit your event →
                </Link>
              </div>
            </div>

            {/* ── Right: Floating preview cards ── */}
            <div aria-hidden="true" className="hidden lg:block relative h-[420px]">
              {HERO_PREVIEWS.map((item, i) => (
                <div
                  key={i}
                  className="absolute card overflow-hidden w-[240px] shadow-card-hover"
                  style={{
                    top:       i === 0 ? '0px'    : i === 1 ? '120px'  : '260px',
                    left:      i === 0 ? '80px'   : i === 1 ? '30px'   : '130px',
                    transform: i === 0 ? 'rotate(-2deg)' : i === 1 ? 'rotate(1.5deg)' : 'rotate(-1deg)',
                    animationDelay: `${i * 120}ms`,
                    zIndex: 3 - i,
                  }}
                >
                  {/* Preview card image placeholder */}
                  <div className="h-28 w-full flex items-center justify-center" style={{ background: `${item.color}15` }}>
                    <span className="font-display text-4xl font-bold" style={{ color: `${item.color}60` }}>
                      {item.title.charAt(0)}
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-2xs font-semibold uppercase tracking-wider" style={{ color: item.color }}>
                      {item.cat}
                    </span>
                    <p className="font-display font-bold text-sm text-ink mt-1 leading-snug">{item.title}</p>
                    <p className="text-2xs text-ink-faint mt-1">{item.label}</p>
                  </div>
                </div>
              ))}
              {/* Decorative ring behind cards */}
              <div
                className="absolute rounded-full border-2 border-dashed border-edge"
                style={{ width: 320, height: 320, top: 40, left: 0, opacity: 0.5 }}
              />
            </div>

          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          CATEGORIES
      ════════════════════════════════════════════════════════════════ */}
      <section className="section-sm border-b border-edge">
        <div className="container-page">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-2xl font-display font-bold text-ink">Browse by category</h2>
              <p className="text-sm text-ink-muted mt-1">Find events that match your interests.</p>
            </div>
            <Link to="/events" className="hidden sm:block text-sm font-medium text-accent hover:text-accent-hover transition-colors">
              View all →
            </Link>
          </div>

          {categories.length === 0 ? (
            // Skeleton
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="skeleton h-28 rounded-2xl" style={{ animationDelay: `${i * 40}ms` }} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {categories.map((cat, i) => (
                <div key={cat.id} className="animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                  <CategoryCard
                    category={cat}
                    variant="tile"
                    onClick={() => handleCategoryClick(cat)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          FEATURED / UPCOMING EVENTS
      ════════════════════════════════════════════════════════════════ */}
      <section className="section-sm">
        <div className="container-page">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-2xl font-display font-bold text-ink">Upcoming events</h2>
              <p className="text-sm text-ink-muted mt-1">What's on in your community right now.</p>
            </div>
            <Link to="/events" className="text-sm font-medium text-accent hover:text-accent-hover transition-colors">
              See all events →
            </Link>
          </div>

          {eventsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => <EventCardSkeleton key={i} />)}
            </div>
          ) : featuredEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-edge bg-canvas py-16 text-center">
              <p className="text-sm text-ink-faint">No approved events yet. Be the first to submit one!</p>
              <Link to="/submit" className="btn-primary mt-6 inline-flex">Submit an event</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredEvents.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>
          )}

          {featuredEvents.length > 0 && (
            <div className="mt-10 text-center">
              <Link to="/events" className="btn-ghost px-8">
                Explore all events
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          SUBMIT CTA BAND
      ════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden border-y border-edge" style={{ background: '#0F0F0E' }}>
        {/* Dot grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
            backgroundSize:  '24px 24px',
          }}
        />
        <div className="container-page py-20 relative z-10">
          <div className="max-w-2xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="text-xs font-semibold text-white/70">Open to everyone</span>
            </span>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-white mb-5 leading-tight">
              Organising something?<br />
              <span className="text-accent">Share it with us.</span>
            </h2>
            <p className="text-white/60 text-base leading-relaxed mb-10 max-w-md mx-auto">
              Submit your event and reach the whole community.
              All events are reviewed and approved before going live.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/submit" className="btn-primary px-8 py-3 text-base">
                Submit your event
              </Link>
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-8 py-3 text-base font-medium text-white transition-colors hover:bg-white/10"
              >
                Browse first
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          HOW IT WORKS
      ════════════════════════════════════════════════════════════════ */}
      <section className="section-sm bg-surface border-b border-edge">
        <div className="container-page">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-display font-bold text-ink mb-2">How it works</h2>
            <p className="text-sm text-ink-muted">Three steps from idea to live event listing.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-edge rounded-2xl overflow-hidden">
            {[
              {
                step: '01',
                title: 'Browse events',
                body:  'Filter by category, location, or date to find exactly what you\'re looking for.',
                cta:   { label: 'Browse now', to: '/events' },
              },
              {
                step: '02',
                title: 'Submit yours',
                body:  'Fill in your event details and upload a poster. Takes less than 3 minutes.',
                cta:   { label: 'Submit event', to: '/submit' },
              },
              {
                step: '03',
                title: 'Get discovered',
                body:  'Once our team approves it, your event goes live and reaches the whole community.',
                cta:   null,
              },
            ].map(({ step, title, body, cta }) => (
              <div key={step} className="bg-surface p-8 flex flex-col gap-4">
                <span className="font-display text-5xl font-bold text-edge leading-none select-none">
                  {step}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink mb-2">{title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{body}</p>
                </div>
                {cta && (
                  <Link to={cta.to} className="mt-auto text-sm font-medium text-accent hover:text-accent-hover transition-colors">
                    {cta.label} →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}

function SearchIcon({ className = '' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
