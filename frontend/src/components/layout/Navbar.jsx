import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'

const NAV_LINKS = [
  { to: '/events', label: 'Explore' },
  { to: '/submit', label: 'Submit Event' },
]

const ADMIN_LINKS = [
  { to: '/admin/queue',     label: 'Review Queue' },
  { to: '/admin/analytics', label: 'Analytics' },
]

export default function Navbar({ isAdminRoute = false }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const activeLinks = isAdminRoute && isAuthenticated ? ADMIN_LINKS : NAV_LINKS

  return (
    <header className="sticky top-0 z-50 border-b border-edge bg-surface/95 backdrop-blur-md">
      <div className="container-page">
        <div className="flex h-16 items-center justify-between gap-8">

          {/* ── Logo ── */}
          <Link
            to="/"
            className="flex items-center gap-2 select-none"
            aria-label="Evently home"
          >
            {/* Wordmark — Syne font, accent dot */}
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              Event<span className="text-accent">ly</span>
            </span>
          </Link>

          {/* ── Desktop nav ── */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {activeLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-accent/10 text-accent'
                      : 'text-ink-muted hover:text-ink hover:bg-canvas'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* ── Right side actions ── */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {!isAdminRoute && (
                  <Link to="/admin/queue" className="btn-ghost text-xs py-2 px-4">
                    Admin
                  </Link>
                )}
                <button onClick={handleLogout} className="btn-ghost text-xs py-2 px-4">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-xs py-2 px-4">
                  Admin login
                </Link>
                <Link to="/submit" className="btn-primary text-xs py-2 px-4">
                  Submit event
                </Link>
              </>
            )}
          </div>

          {/* ── Mobile hamburger ── */}
          <button
            onClick={() => setMenuOpen(v => !v)}
            className="md:hidden rounded-lg p-2 text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

      {/* ── Mobile menu ── */}
      {menuOpen && (
        <div className="md:hidden border-t border-edge bg-surface animate-fade-in">
          <nav className="container-page py-4 flex flex-col gap-1">
            {activeLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-accent/10 text-accent' : 'text-ink-muted'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <div className="mt-3 pt-3 border-t border-edge flex flex-col gap-2">
              {isAuthenticated ? (
                <button onClick={handleLogout} className="btn-ghost w-full justify-center">
                  Sign out
                </button>
              ) : (
                <>
                  <Link to="/login"  onClick={() => setMenuOpen(false)} className="btn-ghost w-full justify-center">Admin login</Link>
                  <Link to="/submit" onClick={() => setMenuOpen(false)} className="btn-primary w-full justify-center">Submit event</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

function IconMenu() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}

function IconClose() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
