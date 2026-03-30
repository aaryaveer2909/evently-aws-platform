import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext.jsx'

/**
 * useAuth
 * -------
 * Returns everything from AuthContext.
 * Throws a clear error if used outside <AuthProvider>.
 *
 * Usage:
 *   const { isAuthenticated, admin, login, logout, isLoading } = useAuth()
 */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return ctx
}
