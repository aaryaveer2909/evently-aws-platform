import { axiosClient } from './axiosClient.js'

/**
 * analytics.js
 * ------------
 * Analytics API calls — all require JWT (admin only).
 */

/**
 * GET /api/admin/analytics
 * Returns the unified dashboard payload in a single request.
 *
 * @param {object} params
 * @param {'day'|'week'|'month'} [params.period='week']
 * @param {string}               [params.from_date]      ISO-8601 datetime
 * @param {string}               [params.to_date]        ISO-8601 datetime
 * @param {number}               [params.location_limit=10]
 * @returns {AnalyticsDashboardOut}
 */
export async function getDashboard(params = {}) {
  const { data } = await axiosClient.get('/api/admin/analytics', { params })
  return data
}

/**
 * GET /api/analytics/summary
 * Standalone KPI summary — used for the small stats widget.
 *
 * @param {object} params  from_date, to_date
 * @returns {SummaryOut}
 */
export async function getSummary(params = {}) {
  const { data } = await axiosClient.get('/api/analytics/summary', { params })
  return data
}
