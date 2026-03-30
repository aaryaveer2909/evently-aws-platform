import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { login as loginApi } from '../api/auth.js'

/**
 * Login
 * -----
 * Admin login form.
 * On success: stores token in AuthContext + localStorage, redirects to
 * the originally requested admin route (or /admin/queue).
 */
export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const from      = location.state?.from?.pathname ?? '/admin/queue'

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  // Already logged in — go straight to admin
  if (isAuthenticated) {
    navigate(from, { replace: true })
    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { access_token } = await loginApi(email, password)
      // Decode the admin id/email from the JWT payload
      const payload = JSON.parse(atob(access_token.split('.')[1]))
      login(access_token, { id: parseInt(payload.sub), email: payload.email })
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message ?? 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-in flex items-center justify-center min-h-[calc(100vh-12rem)] py-16 px-4">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-block mb-8">
            <span className="font-display text-2xl font-bold text-ink">
              Event<span className="text-accent">ly</span>
            </span>
          </Link>
          <h1 className="text-3xl font-display font-bold text-ink mb-2">Admin sign in</h1>
          <p className="text-sm text-ink-muted">Access the review queue and analytics.</p>
        </div>

        {/* Form card */}
        <div className="card p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">

            {/* Error banner */}
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-danger animate-fade-in">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="label">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input"
                placeholder="admin@eventplatform.com"
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="password" className="label">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="btn-primary w-full justify-center py-3"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>

          </form>
        </div>

        <p className="text-center text-xs text-ink-faint mt-6">
          <Link to="/" className="hover:text-ink-muted transition-colors">
            ← Back to Evently
          </Link>
        </p>

      </div>
    </div>
  )
}
