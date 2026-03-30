import { axiosClient } from './axiosClient.js'

/**
 * POST /api/auth/login
 * Exchanges email + password for a JWT.
 *
 * @param {string} email
 * @param {string} password
 * @returns {{ access_token: string, token_type: string }}
 */
export async function login(email, password) {
  const { data } = await axiosClient.post('/api/auth/login', { email, password })
  return data
}

/**
 * GET /api/auth/me
 * Validates the current token and returns the admin profile.
 * Useful for re-verifying a stored token on app mount.
 *
 * @returns {{ id: number, email: string }}
 */
export async function getMe() {
  const { data } = await axiosClient.get('/api/auth/me')
  return data
}
