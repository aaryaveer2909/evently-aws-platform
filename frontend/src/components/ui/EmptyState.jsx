/**
 * EmptyState
 * Props:
 *   icon    ReactNode — optional decorative icon/emoji area
 *   title   string
 *   message string
 *   action  ReactNode — optional CTA button
 */
export default function EmptyState({ icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6 gap-4">
      {icon && (
        <div className="w-16 h-16 rounded-2xl bg-canvas flex items-center justify-center text-3xl border border-edge">
          {icon}
        </div>
      )}
      <div className="space-y-1">
        <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
        {message && <p className="text-sm text-ink-muted max-w-sm">{message}</p>}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
