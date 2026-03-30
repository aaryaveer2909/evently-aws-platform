import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import clsx from 'clsx'

import FormField   from '../components/events/FormField.jsx'
import ImageUploader from '../components/events/ImageUploader.jsx'
import { useCategories } from '../hooks/useEvents.js'
import { submitEvent }   from '../api/events.js'
import { uploadImagePresign } from '../api/uploads.js'
import { formatShortDate }    from '../utils/formatters.js'

// ── Steps definition ──────────────────────────────────────────────────────
const STEPS = [
  { id: 'details',  label: 'Event details', icon: InfoIcon  },
  { id: 'location', label: 'Location & date', icon: PinIcon  },
  { id: 'image',    label: 'Poster image',  icon: ImageIcon },
  { id: 'review',   label: 'Review & submit', icon: CheckIcon },
]

// Step 0 fields (for validation on "Continue")
const STEP_FIELDS = {
  0: ['title', 'description', 'category_id', 'organizer_name', 'organizer_email'],
  1: ['location', 'event_date'],
  2: [],   // image is optional
  3: [],
}

export default function SubmitEvent() {
  const [step,           setStep]           = useState(0)
  const [imageFile,      setImageFile]      = useState(null)
  const [imageUrl,       setImageUrl]       = useState(null)
  const [uploading,      setUploading]      = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [imageError,     setImageError]     = useState(null)
  const [submitting,     setSubmitting]     = useState(false)
  const [submitError,    setSubmitError]    = useState(null)
  const [submitted,      setSubmitted]      = useState(null) // success payload

  const { categories } = useCategories()

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    formState: { errors, dirtyFields, touchedFields },
  } = useForm({
    mode: 'onTouched',
    defaultValues: {
      title:           '',
      description:     '',
      category_id:     '',
      organizer_name:  '',
      organizer_email: '',
      location:        '',
      event_date:      '',
    },
  })

  // Live-watch for the preview card
  const watched = watch()

  // ── Field valid helper — has value AND no error ──────────────────────────
  const isValid = (name) =>
    (touchedFields[name] || dirtyFields[name]) &&
    !errors[name] &&
    Boolean(watched[name])

  // ── Navigation ────────────────────────────────────────────────────────────
  const goBack = () => setStep(s => Math.max(0, s - 1))

  const goNext = async () => {
    const fields = STEP_FIELDS[step]
    if (fields.length > 0) {
      const valid = await trigger(fields)
      if (!valid) return
    }
    setStep(s => Math.min(STEPS.length - 1, s + 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── Image upload (triggered when moving FROM step 2 to step 3) ──────────
  const handleImageAndContinue = async () => {
    setImageError(null)
    if (!imageFile) { goNext(); return }  // image is optional
    setUploading(true)
    try {
      const url = await uploadImagePresign(imageFile, setUploadProgress)
      setImageUrl(url)
      setStep(3)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setImageError(err.message ?? 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  // ── Final submit ──────────────────────────────────────────────────────────
  const onSubmit = async (data) => {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const payload = {
        title:           data.title.trim(),
        description:     data.description.trim(),
        category_id:     parseInt(data.category_id),
        organizer_name:  data.organizer_name.trim(),
        organizer_email: data.organizer_email.trim(),
        location:        data.location.trim(),
        event_date:      new Date(data.event_date).toISOString(),
        image_url:       imageUrl ?? null,
      }
      const result = await submitEvent(payload)
      setSubmitted(result)
    } catch (err) {
      setSubmitError(err.message ?? 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Derived preview data ──────────────────────────────────────────────────
  const selectedCategory = categories.find(c => String(c.id) === String(watched.category_id))

  // ══════════════════════════════════════════════════════════════════════════
  // SUCCESS SCREEN
  // ══════════════════════════════════════════════════════════════════════════
  if (submitted) {
    return (
      <div className="animate-fade-in">
        <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center py-16 px-4">
          <div className="max-w-lg w-full text-center space-y-8">

            {/* Celebration mark */}
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-50 border-4 border-white shadow-card-hover animate-fade-up">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path d="M8 20l9 9 15-16" stroke="#1A7F55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>

            <div className="animate-fade-up" style={{ animationDelay: '80ms' }}>
              <h1 className="text-4xl font-display font-bold text-ink mb-3">
                Event submitted!
              </h1>
              <p className="text-ink-muted leading-relaxed">
                Thanks for sharing{watched.title ? ` <strong class="text-ink">${watched.title}</strong>` : ''} with the community.
                Our team will review it and it'll be live within 24 hours.
              </p>
            </div>

            {/* Submission ID */}
            <div className="card px-6 py-5 text-left space-y-3 animate-fade-up" style={{ animationDelay: '160ms' }}>
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-muted">Submission ID</span>
                <span className="font-display font-bold text-ink">#{submitted.id}</span>
              </div>
              <div className="divider" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-muted">Status</span>
                <span className="badge badge-warning">Pending review</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-muted">Review time</span>
                <span className="text-ink text-sm">Usually within 24 hours</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center animate-fade-up" style={{ animationDelay: '240ms' }}>
              <Link to="/events" className="btn-primary px-8 py-3">
                Browse other events
              </Link>
              <button
                onClick={() => {
                  setSubmitted(null)
                  setStep(0)
                  setImageFile(null)
                  setImageUrl(null)
                }}
                className="btn-ghost px-8 py-3"
              >
                Submit another
              </button>
            </div>

          </div>
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // MAIN FORM
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="animate-fade-in">

      {/* ── Page header ── */}
      <div className="border-b border-edge bg-surface">
        <div className="container-page py-8">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div>
              <h1 className="text-3xl font-display font-bold text-ink mb-1">
                Submit an event
              </h1>
              <p className="text-sm text-ink-muted max-w-sm">
                Share what's happening in your community.
                All events are reviewed before going public.
              </p>
            </div>
            {/* Review time badge */}
            <div className="flex items-center gap-2 rounded-xl bg-canvas border border-edge px-4 py-2.5 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              <span className="text-ink-muted">Reviewed within <strong className="text-ink">24 hours</strong></span>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-10">
        <div className="flex gap-12 max-w-6xl">

          {/* ══════════════════════════════════════════════════════════════
              LEFT: Step rail + form card
          ══════════════════════════════════════════════════════════════ */}
          <div className="flex flex-1 gap-8 min-w-0">

            {/* Vertical step rail — hidden on mobile */}
            <div className="hidden md:flex flex-col items-center pt-1" style={{ width: 48 }}>
              {STEPS.map((s, i) => {
                const done    = i < step
                const current = i === step
                return (
                  <div key={s.id} className="flex flex-col items-center">
                    {/* Circle */}
                    <button
                      type="button"
                      onClick={() => done && setStep(i)}
                      disabled={!done}
                      className={clsx(
                        'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-200',
                        done    ? 'border-accent bg-accent text-white cursor-pointer hover:bg-accent-hover'
                                : current ? 'border-accent bg-accent/5 text-accent'
                                : 'border-edge bg-canvas text-ink-faint cursor-default',
                      )}
                      aria-label={done ? `Go back to ${s.label}` : s.label}
                      title={done ? `Edit: ${s.label}` : s.label}
                    >
                      {done
                        ? <SmallCheck />
                        : <s.icon size={16} />
                      }
                    </button>

                    {/* Connector line */}
                    {i < STEPS.length - 1 && (
                      <div className={clsx(
                        'w-px flex-1 my-1 transition-colors duration-300',
                        i < step ? 'bg-accent' : 'bg-edge',
                      )}
                      style={{ minHeight: 32 }}
                      />
                    )}
                  </div>
                )
              })}
            </div>

            {/* Form area */}
            <div className="flex-1 min-w-0">

              {/* Mobile step indicator */}
              <div className="md:hidden flex items-center gap-2 mb-6">
                {STEPS.map((s, i) => (
                  <div
                    key={s.id}
                    className={clsx(
                      'h-1.5 flex-1 rounded-full transition-all duration-300',
                      i < step  ? 'bg-accent'
                      : i === step ? 'bg-accent/40'
                      : 'bg-edge',
                    )}
                  />
                ))}
              </div>

              {/* Step label */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-ink-faint">
                    Step {step + 1} of {STEPS.length}
                  </span>
                </div>
                <h2 className="text-2xl font-display font-bold text-ink">
                  {STEPS[step].label}
                </h2>
              </div>

              {/* ── STEP 0: Event details ── */}
              {step === 0 && (
                <div className="card p-7 space-y-6 animate-fade-up">

                  <FormField
                    label="Event title"
                    required
                    htmlFor="title"
                    error={errors.title?.message}
                    valid={isValid('title')}
                    counter={{ current: watched.title?.length ?? 0, max: 255 }}
                  >
                    <input
                      id="title"
                      type="text"
                      placeholder="e.g. Sydney Craft Beer Festival 2026"
                      className="input field-input"
                      maxLength={255}
                      {...register('title', {
                        required: 'Event title is required.',
                        minLength: { value: 3, message: 'Title must be at least 3 characters.' },
                        maxLength: { value: 255, message: 'Title cannot exceed 255 characters.' },
                      })}
                    />
                  </FormField>

                  <FormField
                    label="Description"
                    required
                    htmlFor="description"
                    hint="Tell attendees what to expect — lineup, schedule, vibe, anything useful."
                    error={errors.description?.message}
                    valid={isValid('description')}
                    counter={{ current: watched.description?.length ?? 0, max: 5000 }}
                  >
                    <textarea
                      id="description"
                      rows={5}
                      placeholder="Describe your event in detail. What can attendees expect?"
                      className="input field-input resize-none leading-relaxed"
                      maxLength={5000}
                      {...register('description', {
                        required: 'Description is required.',
                        minLength: { value: 20, message: 'Description must be at least 20 characters.' },
                        maxLength: { value: 5000, message: 'Description cannot exceed 5000 characters.' },
                      })}
                    />
                  </FormField>

                  <FormField
                    label="Category"
                    required
                    htmlFor="category_id"
                    error={errors.category_id?.message}
                    valid={isValid('category_id')}
                  >
                    <select
                      id="category_id"
                      className="input field-input"
                      {...register('category_id', {
                        required: 'Please select a category.',
                        validate: v => v !== '' || 'Please select a category.',
                      })}
                    >
                      <option value="">Select a category…</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField
                      label="Organiser name"
                      required
                      htmlFor="organizer_name"
                      error={errors.organizer_name?.message}
                      valid={isValid('organizer_name')}
                    >
                      <input
                        id="organizer_name"
                        type="text"
                        placeholder="Your name or organisation"
                        className="input field-input"
                        maxLength={255}
                        {...register('organizer_name', {
                          required: 'Organiser name is required.',
                          minLength: { value: 2, message: 'Name must be at least 2 characters.' },
                        })}
                      />
                    </FormField>

                    <FormField
                      label="Contact email"
                      required
                      htmlFor="organizer_email"
                      hint="Shown publicly so attendees can reach you."
                      error={errors.organizer_email?.message}
                      valid={isValid('organizer_email')}
                    >
                      <input
                        id="organizer_email"
                        type="email"
                        placeholder="hello@example.com"
                        className="input field-input"
                        {...register('organizer_email', {
                          required: 'Contact email is required.',
                          pattern: {
                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            message: 'Please enter a valid email address.',
                          },
                        })}
                      />
                    </FormField>
                  </div>
                </div>
              )}

              {/* ── STEP 1: Location & Date ── */}
              {step === 1 && (
                <div className="card p-7 space-y-6 animate-fade-up">

                  <FormField
                    label="Location"
                    required
                    htmlFor="location"
                    hint="City, venue name, or address — as specific as you like."
                    error={errors.location?.message}
                    valid={isValid('location')}
                  >
                    <input
                      id="location"
                      type="text"
                      placeholder="e.g. The Rocks, Sydney NSW"
                      className="input field-input"
                      maxLength={255}
                      {...register('location', {
                        required: 'Location is required.',
                        minLength: { value: 2, message: 'Location must be at least 2 characters.' },
                      })}
                    />
                  </FormField>

                  <FormField
                    label="Event date & time"
                    required
                    htmlFor="event_date"
                    hint="All times are in your local timezone. Must be a future date."
                    error={errors.event_date?.message}
                    valid={isValid('event_date')}
                  >
                    <input
                      id="event_date"
                      type="datetime-local"
                      className="input field-input"
                      min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)}
                      {...register('event_date', {
                        required: 'Event date and time is required.',
                        validate: (v) => {
                          if (!v) return 'Event date and time is required.'
                          const d = new Date(v)
                          if (isNaN(d.getTime())) return 'Invalid date.'
                          if (d <= new Date()) return 'Event date must be in the future.'
                          return true
                        },
                      })}
                    />
                  </FormField>

                  {/* Helpful context box */}
                  <div className="rounded-xl bg-canvas border border-edge p-4 flex gap-3">
                    <span className="mt-0.5 shrink-0">
                      <InfoSmallIcon />
                    </span>
                    <div className="text-xs text-ink-muted leading-relaxed space-y-1">
                      <p className="font-medium text-ink">Getting your listing noticed</p>
                      <p>Events with a specific venue name and time get significantly more engagement than vague listings. Be as detailed as you can.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── STEP 2: Image ── */}
              {step === 2 && (
                <div className="card p-7 space-y-4 animate-fade-up">
                  <div className="mb-2">
                    <p className="text-sm text-ink-muted leading-relaxed">
                      A great poster gets your event noticed. Upload a high-quality image
                      — 1200×630px works best for all display sizes.
                    </p>
                  </div>

                  <ImageUploader
                    value={imageFile}
                    onChange={setImageFile}
                    uploading={uploading}
                    progress={uploadProgress}
                    imageUrl={imageUrl}
                    error={imageError}
                  />

                  {/* Tips */}
                  {!imageFile && !imageUrl && (
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      {[
                        { tip: 'Use a clear, high-contrast image', emoji: '🖼️' },
                        { tip: 'Include your event name in the image', emoji: '✏️' },
                        { tip: 'Avoid heavy text — it may be cropped', emoji: '✂️' },
                      ].map(({ tip, emoji }) => (
                        <div key={tip} className="rounded-xl bg-canvas border border-edge p-3 text-center">
                          <span className="text-lg block mb-1" aria-hidden="true">{emoji}</span>
                          <p className="text-2xs text-ink-muted leading-snug">{tip}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── STEP 3: Review & Submit ── */}
              {step === 3 && (
                <div className="space-y-5 animate-fade-up">

                  {/* Summary card */}
                  <div className="card overflow-hidden p-0">
                    {/* Image preview strip */}
                    {imageUrl ? (
                      <div className="h-40 overflow-hidden">
                        <img src={imageUrl} alt="Event poster" className="h-full w-full object-cover" />
                      </div>
                    ) : (
                      <div
                        className="h-24 flex items-center justify-center"
                        style={{ background: selectedCategory ? `${selectedCategory.color_hex}12` : '#F1EFE8' }}
                      >
                        <span
                          className="font-display text-4xl font-bold select-none"
                          style={{ color: selectedCategory?.color_hex ?? '#AEADA9' }}
                        >
                          {watched.title?.charAt(0) || '?'}
                        </span>
                      </div>
                    )}

                    <div className="p-6">
                      {selectedCategory && (
                        <span
                          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-2xs font-semibold mb-3 text-white"
                          style={{ background: selectedCategory.color_hex }}
                        >
                          {selectedCategory.name}
                        </span>
                      )}
                      <h3 className="font-display text-xl font-bold text-ink mb-1">
                        {watched.title || <em className="text-ink-faint">No title yet</em>}
                      </h3>
                      <p className="text-sm text-ink-muted leading-relaxed line-clamp-3 mb-4">
                        {watched.description || <em className="text-ink-faint">No description</em>}
                      </p>

                      {/* Meta grid */}
                      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm border-t border-edge pt-4">
                        <ReviewRow icon={<CalIcon />} label="Date" value={watched.event_date ? formatShortDate(new Date(watched.event_date)) : '—'} />
                        <ReviewRow icon={<PinIconSm />} label="Location" value={watched.location || '—'} />
                        <ReviewRow icon={<UserIcon />} label="Organiser" value={watched.organizer_name || '—'} />
                        <ReviewRow icon={<MailIcon />} label="Email" value={watched.organizer_email || '—'} />
                      </div>
                    </div>
                  </div>

                  {/* Edit shortcuts */}
                  <div className="flex flex-wrap gap-2">
                    {STEPS.slice(0, 3).map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStep(i)}
                        className="btn-ghost text-xs py-1.5 px-3 gap-1.5"
                      >
                        <PencilIcon />
                        Edit {s.label}
                      </button>
                    ))}
                  </div>

                  {/* Submission agreement */}
                  <div className="rounded-xl bg-canvas border border-edge p-4 text-xs text-ink-muted leading-relaxed">
                    By submitting, you confirm that this event is real, your contact details are accurate,
                    and you have the right to list it. Our team reviews all submissions before they go live.
                  </div>

                  {/* Submit error */}
                  {submitError && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-danger flex items-start gap-3 animate-fade-in">
                      <span className="shrink-0 mt-0.5"><AlertIcon /></span>
                      <span>{submitError}</span>
                    </div>
                  )}
                </div>
              )}

              {/* ── Step navigation ── */}
              <div className={clsx(
                'flex mt-6',
                step === 0 ? 'justify-end' : 'justify-between',
              )}>
                {step > 0 && (
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={submitting || uploading}
                    className="btn-ghost"
                  >
                    ← Back
                  </button>
                )}

                {step < STEPS.length - 1 && (
                  <button
                    type="button"
                    onClick={step === 2 ? handleImageAndContinue : goNext}
                    disabled={uploading}
                    className="btn-primary px-7"
                  >
                    {uploading ? (
                      <>
                        <SpinnerIcon />
                        Uploading…
                      </>
                    ) : step === 2 && imageFile && !imageUrl ? (
                      'Upload & continue'
                    ) : (
                      'Continue →'
                    )}
                  </button>
                )}

                {step === STEPS.length - 1 && (
                  <button
                    type="button"
                    onClick={handleSubmit(onSubmit)}
                    disabled={submitting}
                    className="btn-primary px-8 py-3"
                  >
                    {submitting ? (
                      <>
                        <SpinnerIcon />
                        Submitting…
                      </>
                    ) : (
                      'Submit event'
                    )}
                  </button>
                )}
              </div>

            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              RIGHT: Sticky live preview (desktop only)
          ══════════════════════════════════════════════════════════════ */}
          <aside className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-24 space-y-4">

              <p className="text-2xs font-semibold uppercase tracking-wider text-ink-faint px-1">
                Live preview
              </p>

              {/* Preview card */}
              <div className="card overflow-hidden p-0 ring-2 ring-accent/10">

                {/* Image strip */}
                {imageUrl ? (
                  <div className="h-36 overflow-hidden">
                    <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                  </div>
                ) : imageFile ? (
                  <div className="h-36 overflow-hidden">
                    <img src={URL.createObjectURL(imageFile)} alt="" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div
                    className="h-36 flex items-center justify-center transition-colors duration-500"
                    style={{ background: selectedCategory ? `${selectedCategory.color_hex}15` : '#F1EFE8' }}
                  >
                    {watched.title ? (
                      <span
                        className="font-display text-5xl font-bold select-none transition-all duration-300"
                        style={{ color: selectedCategory?.color_hex ?? '#AEADA9' }}
                      >
                        {watched.title.charAt(0).toUpperCase()}
                      </span>
                    ) : (
                      <span className="text-2xl text-edge select-none">?</span>
                    )}
                  </div>
                )}

                {/* Preview body */}
                <div className="p-4 space-y-2">
                  {selectedCategory && (
                    <span
                      className="inline-flex items-center rounded-full px-2 py-0.5 text-2xs font-semibold text-white"
                      style={{ background: selectedCategory.color_hex }}
                    >
                      {selectedCategory.name}
                    </span>
                  )}

                  <h3 className="font-display font-bold text-ink text-sm leading-snug min-h-[1.2em]">
                    {watched.title || <span className="text-ink-faint italic text-xs">Event title…</span>}
                  </h3>

                  {watched.description && (
                    <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                      {watched.description}
                    </p>
                  )}

                  <div className="pt-1 space-y-1">
                    {watched.event_date && (
                      <p className="text-2xs text-ink-faint flex items-center gap-1.5">
                        <CalIcon size={10} />
                        {formatShortDate(new Date(watched.event_date))}
                      </p>
                    )}
                    {watched.location && (
                      <p className="text-2xs text-ink-faint flex items-center gap-1.5">
                        <PinIconSm size={10} />
                        {watched.location}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress summary */}
              <div className="card p-4 space-y-2.5">
                <p className="text-2xs font-semibold uppercase tracking-wider text-ink-faint mb-3">
                  Completion
                </p>
                {[
                  { label: 'Title',       done: Boolean(watched.title && !errors.title) },
                  { label: 'Description', done: Boolean(watched.description?.length >= 20 && !errors.description) },
                  { label: 'Category',    done: Boolean(watched.category_id) },
                  { label: 'Location',    done: Boolean(watched.location && !errors.location) },
                  { label: 'Date',        done: Boolean(watched.event_date && !errors.event_date) },
                  { label: 'Organiser',   done: Boolean(watched.organizer_name && watched.organizer_email && !errors.organizer_name && !errors.organizer_email) },
                  { label: 'Image',       done: Boolean(imageUrl), optional: true },
                ].map(({ label, done, optional }) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <span className={clsx('text-xs', done ? 'text-ink-muted' : 'text-ink-faint')}>
                      {label}
                      {optional && <span className="ml-1 text-2xs text-ink-faint">(optional)</span>}
                    </span>
                    <span className={clsx(
                      'h-4 w-4 rounded-full flex items-center justify-center shrink-0',
                      done ? 'bg-success' : 'bg-edge',
                    )}>
                      {done && (
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                          <path d="M1.5 4l2 2 3-3" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────

function ReviewRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-ink-faint">{icon}</span>
      <div className="min-w-0">
        <p className="text-2xs text-ink-faint">{label}</p>
        <p className="text-sm text-ink font-medium truncate">{value}</p>
      </div>
    </div>
  )
}

// ── Icons ─────────────────────────────────────────────────────────────────

function InfoIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M10 9v6M10 7v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function PinIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 2a6 6 0 016 6c0 4.5-6 10-6 10S4 12.5 4 8a6 6 0 016-6zm0 4a2 2 0 100 4 2 2 0 000-4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  )
}
function ImageIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="7" cy="8" r="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2 13l5-4 3 3 2-2 6 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function CheckIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10l5 5 7-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function SmallCheck() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.5 7l3.5 3.5 5.5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function SpinnerIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="animate-spin" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.3"/>
      <path d="M7 1.5A5.5 5.5 0 0112.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function PencilIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M8.5 1.5l2 2-7 7H1.5v-2l7-7z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2L1 14h14L8 2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M8 7v3M8 11.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function InfoSmallIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="#6B6B68" strokeWidth="1.3"/>
      <path d="M8 7v5M8 5.5v.5" stroke="#6B6B68" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
function CalIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="2.5" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M4.5 1v3M9.5 1v3M1 5.5h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function PinIconSm({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <path d="M6 0a4.5 4.5 0 014.5 4.5C10.5 7.5 6 12 6 12S1.5 7.5 1.5 4.5A4.5 4.5 0 016 0zm0 3a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"/>
    </svg>
  )
}
function UserIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M1.5 12.5c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
function MailIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="3" width="12" height="8.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M1 4l6 4.5L13 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}
