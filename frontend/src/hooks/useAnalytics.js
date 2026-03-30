import { useState, useEffect, useCallback } from 'react'
import { getDashboard } from '../api/analytics.js'

/**
 * useAnalytics
 * ------------
 * Fetches the unified analytics dashboard payload.
 * Re-fetches when period or date range changes.
 *
 * Usage:
 *   const { data, loading, error, refetch } = useAnalytics({ period: 'week' })
 */
export function useAnalytics({ period = 'week', from_date = '', to_date = '' } = {}) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = { period }
      if (from_date) params.from_date = from_date
      if (to_date)   params.to_date   = to_date
      const result = await getDashboard(params)
      setData(result)
    } catch (err) {
      setError(err.message ?? 'Failed to load analytics.')
    } finally {
      setLoading(false)
    }
  }, [period, from_date, to_date])

  useEffect(() => { fetch() }, [fetch])

  return { data, loading, error, refetch: fetch }
}
