import { useCallback, useRef, useState } from 'react'
import clsx from 'clsx'
import { formatBytes } from '../../utils/formatters.js'

const ACCEPTED_TYPES  = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ACCEPTED_EXT    = '.jpg,.jpeg,.png,.webp,.gif'
const MAX_BYTES       = 8 * 1024 * 1024  // 8 MB

/**
 * ImageUploader
 * -------------
 * Drag-and-drop / click-to-browse image upload field.
 *
 * Props:
 *   value       File | null — currently selected file
 *   onChange    (file: File | null) => void
 *   uploading   boolean — shows progress bar
 *   progress    number 0-100 — upload progress percentage
 *   imageUrl    string | null — uploaded image URL (success state)
 *   error       string | null — error message from parent
 */
export default function ImageUploader({
  value,
  onChange,
  uploading = false,
  progress  = 0,
  imageUrl  = null,
  error     = null,
}) {
  const inputRef              = useRef(null)
  const [isDragging, setDrag] = useState(false)
  const [localError, setLocalError] = useState(null)

  const displayError = error || localError

  const validate = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return `${file.type || 'This file type'} is not supported. Please upload a JPEG, PNG, WebP, or GIF.`
    }
    if (file.size > MAX_BYTES) {
      return `File is ${formatBytes(file.size)} — must be under 8 MB.`
    }
    return null
  }

  const handleFile = useCallback((file) => {
    setLocalError(null)
    if (!file) { onChange(null); return }
    const err = validate(file)
    if (err) { setLocalError(err); return }
    onChange(file)
  }, [onChange])

  const onInputChange = (e) => {
    const file = e.target.files?.[0] ?? null
    handleFile(file)
    e.target.value = '' // reset so re-selecting same file fires onChange
  }

  // ── Drag events ──────────────────────────────────────────────────────────
  const onDragOver  = (e) => { e.preventDefault(); setDrag(true)  }
  const onDragLeave = (e) => { e.preventDefault(); setDrag(false) }
  const onDrop      = (e) => {
    e.preventDefault()
    setDrag(false)
    const file = e.dataTransfer.files?.[0] ?? null
    handleFile(file)
  }

  const clear = (e) => {
    e.stopPropagation()
    setLocalError(null)
    onChange(null)
  }

  // ── Render states ─────────────────────────────────────────────────────────

  // Success — uploaded image URL available
  if (imageUrl && !uploading) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-success/40 bg-green-50">
        <img
          src={imageUrl}
          alt="Event poster preview"
          className="h-56 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success">
              <CheckIcon />
            </span>
            <span className="text-xs font-medium text-white">Image uploaded</span>
          </div>
          <button
            type="button"
            onClick={clear}
            className="rounded-lg bg-white/20 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm hover:bg-white/30 transition-colors"
          >
            Change
          </button>
        </div>
      </div>
    )
  }

  // Uploading — progress bar
  if (uploading) {
    return (
      <div className="rounded-2xl border border-edge bg-canvas p-8 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10">
            <UploadIcon className="text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink truncate">{value?.name}</p>
            <p className="text-xs text-ink-faint">{formatBytes(value?.size ?? 0)}</p>
          </div>
          <span className="text-sm font-display font-bold text-accent tabular-nums">{progress}%</span>
        </div>
        {/* Progress bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-edge">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-ink-faint">Uploading to storage…</p>
      </div>
    )
  }

  // Preview — file selected, not yet uploaded
  if (value && !imageUrl) {
    const previewUrl = URL.createObjectURL(value)
    return (
      <div className="relative overflow-hidden rounded-2xl border border-edge">
        <img
          src={previewUrl}
          alt="Preview"
          className="h-56 w-full object-cover"
          onLoad={() => URL.revokeObjectURL(previewUrl)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between p-4">
          <div className="min-w-0 flex-1 mr-3">
            <p className="text-xs font-medium text-white truncate">{value.name}</p>
            <p className="text-2xs text-white/70">{formatBytes(value.size)}</p>
          </div>
          <button
            type="button"
            onClick={clear}
            className="shrink-0 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-white/30 transition-colors"
          >
            Remove
          </button>
        </div>
      </div>
    )
  }

  // Default — empty dropzone
  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={clsx(
          'group w-full rounded-2xl border-2 border-dashed p-10 text-center',
          'transition-all duration-200 cursor-pointer',
          isDragging
            ? 'border-accent bg-accent/5 scale-[1.01]'
            : displayError
            ? 'border-danger/50 bg-red-50/50 hover:border-danger/70'
            : 'border-edge bg-canvas hover:border-accent/50 hover:bg-accent/[0.02]',
        )}
        aria-label="Upload event image"
      >
        {/* Icon */}
        <div className={clsx(
          'mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl transition-colors duration-200',
          isDragging ? 'bg-accent/20' : displayError ? 'bg-red-100' : 'bg-edge group-hover:bg-accent/10',
        )}>
          <UploadIcon className={clsx(
            'transition-colors duration-200',
            isDragging ? 'text-accent' : displayError ? 'text-danger' : 'text-ink-faint group-hover:text-accent',
          )} />
        </div>

        {/* Text */}
        {isDragging ? (
          <p className="text-sm font-semibold text-accent">Drop it here</p>
        ) : (
          <>
            <p className="text-sm text-ink-muted">
              <span className="font-semibold text-accent">Click to browse</span>
              {' '}or drag and drop your event poster
            </p>
            <p className="mt-2 text-xs text-ink-faint">
              JPEG, PNG, WebP or GIF · Max 8 MB · Recommended 1200×630px
            </p>
          </>
        )}
      </button>

      {/* Error */}
      {displayError && (
        <p className="mt-2 text-xs text-danger animate-fade-in">{displayError}</p>
      )}

      {/* Skip hint */}
      {!displayError && (
        <p className="mt-2 text-xs text-ink-faint text-center">
          Optional — events without an image get a styled placeholder.
        </p>
      )}

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXT}
        onChange={onInputChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  )
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 6l3 3 4-4.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function UploadIcon({ className = '' }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
