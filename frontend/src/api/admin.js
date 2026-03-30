import { axiosClient } from './axiosClient.js'

/**
 * admin.js
 * --------
 * Admin event review API calls — all require a valid JWT in the
 * Authorization header (set by AuthContext on login).
 */

/**
 * GET /api/admin/events/pending
 * Returns paginated pending events for the review queue.
 *
 * @param {object} params
 * @param {number} [params.page=1]
 * @param {number} [params.limit=20]
 * @param {string} [params.from_date]  ISO-8601 datetime string
 * @returns {{ items, total, page, limit, pages }}
 */
export async function getPendingEvents(params = {}) {
  const { data } = await axiosClient.get('/api/admin/events/pending', { params })
  return data
}

/**
 * GET /api/admin/events
 * Returns all events (any status) for the admin full-history view.
 *
 * @param {object} params
 * @param {number} [params.page=1]
 * @param {number} [params.limit=20]
 * @param {string} [params.status]     'pending' | 'approved' | 'rejected'
 * @param {string} [params.from_date]
 * @param {string} [params.to_date]
 * @returns {{ items, total, page, limit, pages }}
 */
export async function getAllEvents(params = {}) {
  const { data } = await axiosClient.get('/api/admin/events', { params })
  return data
}

/**
 * GET /api/admin/events/:id
 * Returns a single event (any status) for the admin detail view.
 *
 * @param {number} id
 * @returns {AdminEventOut}
 */
export async function getAdminEvent(id) {
  const { data } = await axiosClient.get(`/api/admin/events/${id}`)
  return data
}

/**
 * PATCH /api/admin/events/:id/approve
 * Approves a pending event.
 *
 * @param {number} id
 * @returns {{ id, status, reviewed_by_email, reviewed_at, message }}
 */
export async function approveEvent(id) {
  const { data } = await axiosClient.patch(`/api/admin/events/${id}/approve`)
  return data
}

/**
 * PATCH /api/admin/events/:id/reject
 * Rejects an event with a mandatory reason.
 *
 * @param {number} id
 * @param {string} reason  5–1000 chars
 * @returns {{ id, status, rejection_reason, reviewed_by_email, reviewed_at, message }}
 */
export async function rejectEvent(id, reason) {
  const { data } = await axiosClient.patch(`/api/admin/events/${id}/reject`, { reason })
  return data
}

/**
 * DELETE /api/admin/events/:id  (via events router, not admin)
 * Hard-deletes an event.
 *
 * @param {number} id
 * @returns {void}  — 204 No Content
 */
export async function deleteEvent(id) {
  await axiosClient.delete(`/api/events/${id}`)
}
