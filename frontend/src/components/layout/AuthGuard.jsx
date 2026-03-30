import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'

/**
 * AuthGuard
 * ---------
 * Wraps admin routes. Redirects to /login if the user has no valid JWT.
 * Passes the attempted URL as `state.from` so Login can redirect back after
 * successful authentication.
 */
export default function AuthGuard() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  // Wait for auth state to initialise (token read from localStorage)
  if (isLoading) return null

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
