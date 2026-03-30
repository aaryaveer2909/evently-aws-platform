import { createContext, useCallback, useEffect, useReducer } from 'react'
import { axiosClient } from '../api/axiosClient.js'

// ── Context export (consumed by useAuth hook) ─────────────────────────────
export const AuthContext = createContext(null)

// ── State shape ───────────────────────────────────────────────────────────
const INITIAL_STATE = {
  token:           null,   // raw JWT string
  admin:           null,   // { id, email }
  isAuthenticated: false,
  isLoading:       true,   // true while reading localStorage on mount
}

// ── Reducer ───────────────────────────────────────────────────────────────
function authReducer(state, action) {
  switch (action.type) {
    case 'INIT_DONE':
      return { ...state, isLoading: false }

    case 'LOGIN':
      return {
        token:           action.token,
        admin:           action.admin,
        isAuthenticated: true,
        isLoading:       false,
      }

    case 'LOGOUT':
      return { ...INITIAL_STATE, isLoading: false }

    default:
      return state
  }
}

const TOKEN_KEY = 'ep_token'
const ADMIN_KEY = 'ep_admin'

// ── Provider ──────────────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, INITIAL_STATE)

  // Rehydrate from localStorage on first mount
  useEffect(() => {
    try {
      const token = localStorage.getItem(TOKEN_KEY)
      const admin = JSON.parse(localStorage.getItem(ADMIN_KEY) ?? 'null')

      if (token && admin) {
        axiosClient.defaults.headers.common['Authorization'] = `Bearer ${token}`
        dispatch({ type: 'LOGIN', token, admin })
      } else {
        dispatch({ type: 'INIT_DONE' })
      }
    } catch {
      dispatch({ type: 'INIT_DONE' })
    }
  }, [])

  // ── login: called by the Login page after POST /api/auth/login ────────
  const login = useCallback((token, admin) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin))
    axiosClient.defaults.headers.common['Authorization'] = `Bearer ${token}`
    dispatch({ type: 'LOGIN', token, admin })
  }, [])

  // ── logout: clears all state and storage ──────────────────────────────
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ADMIN_KEY)
    delete axiosClient.defaults.headers.common['Authorization']
    dispatch({ type: 'LOGOUT' })
  }, [])

  // Listen for 401 events fired by the Axios interceptor
  // When the JWT expires mid-session, axiosClient fires 'auth:expired'.
  // We call logout() which clears state + storage; the AuthGuard then
  // redirects the user to /login automatically.
  useEffect(() => {
    const handle = () => logout()
    window.addEventListener('auth:expired', handle)
    return () => window.removeEventListener('auth:expired', handle)
  }, [logout])

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
