import { format, formatDistanceToNow, isPast, parseISO } from 'date-fns'

/**
 * formatters.js
 * -------------
 * Pure utility functions — no React, no side effects.
 * Import only what you need to keep bundle size minimal.
 */

// ── Date helpers ──────────────────────────────────────────────────────────

/**
 * Format an event date for display.
 * Input:  ISO-8601 string or Date object
 * Output: "Sat 12 Apr 2026 · 7:00 PM"
 */
export function formatEventDate(dateInput) {
  const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  return format(d, "EEE d MMM yyyy · h:mm a")
}

/**
 * Short date — "12 Apr 2026"
 */
export function formatShortDate(dateInput) {
  const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  return format(d, 'd MMM yyyy')
}

/**
 * Relative time — "3 days ago", "in 2 weeks"
 */
export function timeAgo(dateInput) {
  const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  return formatDistanceToNow(d, { addSuffix: true })
}

/**
 * Returns true if the event date is in the past.
 */
export function isEventPast(dateInput) {
  const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  return isPast(d)
}

/**
 * Format a UTC ISO string for display in a table — "23 Mar 2026, 11:45"
 */
export function formatTableDate(dateInput) {
  const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  return format(d, 'd MMM yyyy, HH:mm')
}


// ── Text helpers ──────────────────────────────────────────────────────────

/**
 * Truncate a string to maxLength, appending '…' if needed.
 */
export function truncate(str, maxLength = 120) {
  if (!str || str.length <= maxLength) return str ?? ''
  return str.slice(0, maxLength).trimEnd() + '…'
}

/**
 * Title-case a slug — "tech-and-science" → "Tech And Science"
 */
export function slugToTitle(slug) {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}


// ── Number helpers ────────────────────────────────────────────────────────

/**
 * Format a file size in bytes to a human-readable string.
 * 284571 → "277.9 KB"
 */
export function formatBytes(bytes, decimals = 1) {
  if (bytes === 0) return '0 B'
  const k     = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i     = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`
}

/**
 * Format a 0–1 float as a percentage string — 0.8317 → "83.2%"
 */
export function formatRate(rate, decimals = 1) {
  return `${(rate * 100).toFixed(decimals)}%`
}

/**
 * Compact large numbers — 12400 → "12.4k"
 */
export function formatCount(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
