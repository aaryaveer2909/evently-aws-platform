import { Link } from 'react-router-dom'

const FOOTER_LINKS = {
  Platform: [
    { to: '/events',  label: 'Explore Events' },
    { to: '/submit',  label: 'Submit an Event' },
  ],
  Admin: [
    { to: '/login',            label: 'Admin Login' },
    { to: '/admin/queue',      label: 'Review Queue' },
    { to: '/admin/analytics',  label: 'Analytics' },
  ],
}

export default function Footer() {
  return (
    <footer className="border-t border-edge bg-surface mt-auto">
      <div className="container-page py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">

          {/* Brand column */}
          <div className="col-span-2 md:col-span-2">
            <Link to="/" className="inline-block mb-4">
              <span className="font-display text-xl font-bold text-ink">
                Event<span className="text-accent">ly</span>
              </span>
            </Link>
            <p className="text-sm text-ink-muted max-w-xs leading-relaxed">
              Discover, share, and celebrate local events in your community.
              From music to tech to food — find what's happening near you.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([group, links]) => (
            <div key={group}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-ink-faint mb-4">
                {group}
              </h3>
              <ul className="space-y-2.5">
                {links.map(({ to, label }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="text-sm text-ink-muted hover:text-ink transition-colors duration-150"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-edge flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-xs text-ink-faint">
            © {new Date().getFullYear()} Evently. Built for the community.
          </p>
          <p className="text-xs text-ink-faint">
            University Cloud Project · AWS EC2 + RDS + S3
          </p>
        </div>
      </div>
    </footer>
  )
}
