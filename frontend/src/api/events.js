import { axiosClient } from './axiosClient.js'

/**
 * events.js
 * ---------
 * Public event API calls — no auth required.
 *
 * All functions return the data payload directly (not the Axios response
 * wrapper) so callers can destructure immediately:
 *   const { items, total } = await getEvents({ page: 1 })
 */

/**
 * GET /api/events
 * Returns a paginated list of approved events.
 *
 * @param {object} params
 * @param {number} [params.page=1]
 * @param {number} [params.limit=12]
 * @param {number} [params.category_id]
 * @param {string} [params.location]
 * @param {string} [params.from_date]  ISO-8601 datetime string
 * @param {string} [params.to_date]    ISO-8601 datetime string
 * @param {string} [params.search]
 * @returns {{ items, total, page, limit, pages }}
 */
export async function getEvents(params = {}) {
  const { data } = await axiosClient.get('/api/events', { params })
  return data
}

/**
 * GET /api/events/:id
 * Returns a single approved event.
 *
 * @param {number} id
 * @returns {EventDetailOut}
 */
export async function getEvent(id) {
  const { data } = await axiosClient.get(`/api/events/${id}`)
  return data
}

/**
 * POST /api/events
 * Submit a new public event (status starts as 'pending').
 *
 * @param {object} payload  matches EventCreate schema
 * @returns {{ id, status, message }}
 */
export async function submitEvent(payload) {
  const { data } = await axiosClient.post('/api/events', payload)
  return data
}

/**
 * GET /api/categories
 * Returns the full list of event categories for the filter dropdowns.
 *
 * @returns {CategoryOut[]}
 */
export async function getCategories() {
  const { data } = await axiosClient.get('/api/categories')
  return data
}

/**
 * GET /api/categories/locations
 * Returns distinct approved-event location strings for the filter dropdown.
 *
 * @returns {string[]}
 */
export async function getLocations() {
  const { data } = await axiosClient.get('/api/categories/locations')
  return data
}
