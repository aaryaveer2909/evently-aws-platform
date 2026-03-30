import axios from 'axios'

/**
 * axiosClient.js
 * --------------
 * Central Axios instance used by every API module.
 *
 * Base URL
 * --------
 *   Development  — leave VITE_API_BASE_URL empty; Vite proxy forwards
 *                  /api/* → http://localhost:8000
 *   Production   — set VITE_API_BASE_URL=https://api.yourdomain.com in .env
 *
 * Authentication
 * --------------
 *   AuthContext sets axiosClient.defaults.headers.common['Authorization']
 *   on login and deletes it on logout. No interceptor needed for outbound auth.
 *
 * Error normalisation
 * -------------------
 *   FastAPI can return errors as:
 *     { detail: "string" }                   — most API errors
 *     { detail: [{ msg, loc, type }] }       — Pydantic validation errors
 *   The response interceptor collapses both into a plain Error with:
 *     err.message   — human-readable string, safe to display in the UI
 *     err.status    — HTTP status code (number)
 *     err.detail    — raw FastAPI detail value (string | array | null)
 *
 * 401 auto-redirect
 * -----------------
 *   When the backend returns 401 (expired token, deleted admin account),
 *   the interceptor fires a custom DOM event 'auth:expired'. AuthContext
 *   listens for this event and calls logout(), which redirects to /login.
 *   This avoids importing navigate/router into the API layer.
 */

export const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  timeout: 20_000,
  headers: {
    'Content-Type': 'application/json',
    Accept:         'application/json',
  },
})

// ── Response interceptor ───────────────────────────────────────────────────
axiosClient.interceptors.response.use(
  // Pass successful responses through unchanged
  (response) => response,

  (error) => {
    const status = error.response?.status
    const data   = error.response?.data

    // ── 401 handling — token expired or admin deleted ──────────────────────
    // Fire a custom event instead of importing React Router here.
    // AuthContext listens for 'auth:expired' and calls logout().
    if (status === 401) {
      window.dispatchEvent(new CustomEvent('auth:expired'))
    }

    // ── Normalise error message ────────────────────────────────────────────
    let message = 'An unexpected error occurred.'

    if (typeof data?.detail === 'string') {
      message = data.detail
    } else if (Array.isArray(data?.detail) && data.detail.length > 0) {
      // Pydantic validation error — join all field messages
      message = data.detail
        .map((e) => e.msg ?? JSON.stringify(e))
        .join('; ')
    } else if (error.code === 'ECONNABORTED') {
      message = 'Request timed out. Please check your connection and try again.'
    } else if (!error.response) {
      message = 'Network error. The server may be unreachable.'
    } else if (status === 403) {
      message = 'You do not have permission to perform this action.'
    } else if (status === 404) {
      message = data?.detail ?? 'Resource not found.'
    } else if (status === 413) {
      message = data?.detail ?? 'File too large.'
    } else if (status === 422) {
      message = 'Validation error. Please check your inputs.'
    } else if (status >= 500) {
      message = 'Server error. Please try again in a moment.'
    } else if (error.message) {
      message = error.message
    }

    const normalised      = new Error(message)
    normalised.status     = status ?? null
    normalised.detail     = data?.detail ?? null
    normalised.isAxiosError = true

    return Promise.reject(normalised)
  },
)
