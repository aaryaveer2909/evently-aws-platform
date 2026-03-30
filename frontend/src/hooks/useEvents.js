import { useState, useEffect, useCallback, useRef } from 'react'
import { getEvents, getCategories, getLocations } from '../api/events.js'

/**
 * useEvents
 * ---------
 * Fetches paginated approved events with filter support.
 * Debounces the search input so we don't fire on every keystroke.
 *
 * Usage:
 *   const {
 *     events, total, pages,
 *     filters, setFilter,
 *     page, setPage,
 *     loading, error,
 *     refetch,
 *   } = useEvents()
 */
export function useEvents(initialFilters = {}) {
  const [events,   setEvents]  = useState([])
  const [total,    setTotal]   = useState(0)
  const [pages,    setPages]   = useState(1)
  const [page,     setPage]    = useState(1)
  const [loading,  setLoading] = useState(true)
  const [error,    setError]   = useState(null)
  const [filters,  setFilters] = useState({
    search:      '',
    category_id: '',
    location:    '',
    from_date:   '',
    to_date:     '',
    ...initialFilters,
  })

  // Debounce search — don't fetch on every keypress
  const debounceRef = useRef(null)

  const fetch = useCallback(async (currentPage, currentFilters) => {
    setLoading(true)
    setError(null)
    try {
      // Strip empty strings from params before sending
      const params = { page: currentPage, limit: 12 }
      Object.entries(currentFilters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) params[k] = v
      })
      const result = await getEvents(params)
      setEvents(result.items)
      setTotal(result.total)
      setPages(result.pages)
    } catch (err) {
      setError(err.message ?? 'Failed to load events.')
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Re-fetch when page changes (immediate)
  useEffect(() => {
    fetch(page, filters)
  }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch when non-search filters change (immediate) or search changes (debounced)
  useEffect(() => {
    clearTimeout(debounceRef.current)
    const delay = filters.search !== '' ? 350 : 0
    debounceRef.current = setTimeout(() => {
      setPage(1) // reset to page 1 on filter change
      fetch(1, filters)
    }, delay)
    return () => clearTimeout(debounceRef.current)
  }, [filters]) // eslint-disable-line react-hooks/exhaustive-deps

  const setFilter = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }, [])

  const refetch = useCallback(() => fetch(page, filters), [page, filters, fetch])

  return { events, total, pages, page, setPage, loading, error, filters, setFilter, refetch }
}


/**
 * useCategories
 * -------------
 * Fetches the static category list once for filter dropdowns.
 */
export function useCategories() {
  const [categories, setCategories] = useState([])
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]))
      .finally(() => setLoading(false))
  }, [])

  return { categories, loading }
}


/**
 * useLocations
 * ------------
 * Fetches distinct approved-event locations for the filter dropdown.
 */
export function useLocations() {
  const [locations, setLocations] = useState([])

  useEffect(() => {
    getLocations()
      .then(setLocations)
      .catch(() => setLocations([]))
  }, [])

  return { locations }
}
