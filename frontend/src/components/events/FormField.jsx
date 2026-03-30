import clsx from 'clsx'

/**
 * FormField
 * ---------
 * Labeled form field wrapper with inline validation feedback.
 * Wraps any <input>, <select>, or <textarea> passed as `children`.
 *
 * Props:
 *   label       string — visible label text
 *   required    boolean — adds accent asterisk
 *   hint        string — helper text below the field
 *   error       string — error message (shows red state)
 *   valid       boolean — shows green tick (field has value + no error)
 *   htmlFor     string — id of the associated input
 *   counter     { current, max } — optional character counter
 *   className   string — passed to the wrapper div
 */
export default function FormField({
  label,
  required = false,
  hint,
  error,
  valid = false,
  htmlFor,
  counter,
  className = '',
  children,
}) {
  const hasError = Boolean(error)

  return (
    <div className={clsx('space-y-1.5', className)}>
      {/* Label row */}
      <div className="flex items-center justify-between">
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-ink"
        >
          {label}
          {required && (
            <span className="ml-1 text-accent" aria-hidden="true">*</span>
          )}
        </label>

        {/* Character counter */}
        {counter && (
          <span className={clsx(
            'text-2xs tabular-nums transition-colors',
            counter.current > counter.max * 0.9
              ? 'text-warning'
              : counter.current > counter.max * 0.75
              ? 'text-ink-muted'
              : 'text-ink-faint',
          )}>
            {counter.current}/{counter.max}
          </span>
        )}

        {/* Valid tick */}
        {valid && !hasError && (
          <span className="flex items-center gap-1 text-2xs text-success font-medium animate-fade-in">
            <ValidIcon />
            Looks good
          </span>
        )}
      </div>

      {/* Field — inject error/valid classes via data attributes the CSS targets */}
      <div className="relative">
        <FieldWrapper hasError={hasError} valid={valid}>
          {children}
        </FieldWrapper>

        {/* Error icon inside field */}
        {hasError && (
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            <ErrorDot />
          </div>
        )}
      </div>

      {/* Hint / error message */}
      {(hint || error) && (
        <p className={clsx(
          'text-xs leading-relaxed',
          hasError ? 'text-danger animate-fade-in' : 'text-ink-faint',
        )}>
          {hasError ? error : hint}
        </p>
      )}
    </div>
  )
}

/**
 * FieldWrapper
 * Injects border-color override classes so the .input class can be
 * overridden cleanly without re-specifying the full input styles.
 */
function FieldWrapper({ hasError, valid, children }) {
  return (
    <div
      className={clsx(
        '[&_.field-input]:transition-colors',
        hasError && '[&_.field-input]:border-danger [&_.field-input]:ring-2 [&_.field-input]:ring-danger/15 [&_.field-input]:focus:border-danger',
        valid && !hasError && '[&_.field-input]:border-success/50',
      )}
    >
      {children}
    </div>
  )
}

function ValidIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="5.5" fill="#1A7F55" />
      <path d="M3.5 6l2 2 3-3" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function ErrorDot() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="#C0392B" />
      <path d="M8 4.5v4M8 10.5v1" stroke="#fff" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
