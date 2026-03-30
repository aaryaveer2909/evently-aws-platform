import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'

/**
 * Layout
 * ------
 * The persistent shell around every page.
 * Renders Navbar → <Outlet /> (page content) → Footer.
 *
 * Admin pages reuse the same shell — the Navbar shows an "Admin" indicator
 * when the user is authenticated (handled inside Navbar via AuthContext).
 */
export default function Layout() {
  const { pathname } = useLocation()
  const isAdminRoute = pathname.startsWith('/admin')

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar isAdminRoute={isAdminRoute} />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
