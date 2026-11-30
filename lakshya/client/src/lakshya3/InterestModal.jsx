import { useEffect, useRef } from 'react';
import { ACADEMIC_YEARS } from './interestValidation.js';

export default function InterestModal({
  open,
  onClose,
  form,
  onChange,
  fieldErrors,
  submitError,
  submitting,
  submitted,
  onSubmit,
  onReset,
}) {
  const firstInputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => firstInputRef.current?.focus(), 20);
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="l3-register-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-sm px-4 py-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="l3-dialog l3-interest-dialog w-full max-w-lg max-h-[90dvh] overflow-y-auto p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="l3-dialog-kicker">Lakshya 3.0 · Updates</p>
            <h2 id="l3-register-title" className="l3-dialog-title">Register Interest</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close registration dialog"
            className="l3-dialog-x"
          >
            ✕
          </button>
        </div>

        {submitted ? (
          <div role="status" className="space-y-4">
            <p className="l3-dialog-body !mb-2">
              Thank you, <strong>{submitted.fullName}</strong>. Your interest has been recorded for{' '}
              <strong>{submitted.email}</strong>. We will notify you when Lakshya 3.0 registrations open.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button type="button" onClick={onClose} className="l3-dialog-close">
                Done
              </button>
              <button type="button" onClick={onReset} className="l3-dialog-secondary">
                Register another person
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-3.5">
            {submitError && (
              <div role="alert" className="l3-form-alert">
                {submitError}
              </div>
            )}

            <div>
              <label htmlFor="l3-fullName" className="l3-label">
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                ref={firstInputRef}
                id="l3-fullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                maxLength={100}
                value={form.fullName}
                onChange={(e) => onChange('fullName', e.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'l3-err-fullName' : undefined}
                className="l3-input"
                placeholder="e.g. Aarav Patel"
              />
              {fieldErrors.fullName && (
                <p id="l3-err-fullName" className="l3-field-err">{fieldErrors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="l3-email" className="l3-label">
                  Email <span aria-hidden="true">*</span>
                </label>
                <input
                  id="l3-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={160}
                  value={form.email}
                  onChange={(e) => onChange('email', e.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'l3-err-email' : undefined}
                  className="l3-input"
                  placeholder="you@college.edu"
                />
                {fieldErrors.email && (
                  <p id="l3-err-email" className="l3-field-err">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="l3-phone" className="l3-label">
                  Mobile Number <span aria-hidden="true">*</span>
                </label>
                <input
                  id="l3-phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  maxLength={18}
                  value={form.phone}
                  onChange={(e) => onChange('phone', e.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? 'l3-err-phone' : undefined}
                  className="l3-input"
                  placeholder="9876543210"
                />
                {fieldErrors.phone && (
                  <p id="l3-err-phone" className="l3-field-err">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="l3-institution" className="l3-label">
                College or Institution <span aria-hidden="true">*</span>
              </label>
              <input
                id="l3-institution"
                name="institution"
                type="text"
                required
                autoComplete="organization"
                maxLength={160}
                value={form.institution}
                onChange={(e) => onChange('institution', e.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.institution)}
                aria-describedby={fieldErrors.institution ? 'l3-err-institution' : undefined}
                className="l3-input"
                placeholder="L. D. College of Engineering"
              />
              {fieldErrors.institution && (
                <p id="l3-err-institution" className="l3-field-err">{fieldErrors.institution}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="l3-branch" className="l3-label">
                  Branch or Course <span className="opacity-60">(Optional)</span>
                </label>
                <input
                  id="l3-branch"
                  name="branch"
                  type="text"
                  maxLength={100}
                  value={form.branch}
                  onChange={(e) => onChange('branch', e.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.branch)}
                  aria-describedby={fieldErrors.branch ? 'l3-err-branch' : undefined}
                  className="l3-input"
                  placeholder="Computer Engineering"
                />
                {fieldErrors.branch && (
                  <p id="l3-err-branch" className="l3-field-err">{fieldErrors.branch}</p>
                )}
              </div>

              <div>
                <label htmlFor="l3-academicYear" className="l3-label">
                  Academic Year <span className="opacity-60">(Optional)</span>
                </label>
                <select
                  id="l3-academicYear"
                  name="academicYear"
                  value={form.academicYear}
                  onChange={(e) => onChange('academicYear', e.target.value)}
                  disabled={submitting}
                  className="l3-input"
                >
                  <option value="">Select year</option>
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs leading-relaxed">
                <input
                  id="l3-consent"
                  name="consent"
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => onChange('consent', e.target.checked)}
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.consent)}
                  aria-describedby={fieldErrors.consent ? 'l3-err-consent' : undefined}
                  className="mt-0.5 h-4 w-4 accent-[var(--accent)] shrink-0"
                />
                <span className="opacity-85">
                  I agree to receive Lakshya 3.0 festival-related updates and announcements.{' '}
                  <span aria-hidden="true">*</span>
                </span>
              </label>
              {fieldErrors.consent && (
                <p id="l3-err-consent" className="l3-field-err mt-1">{fieldErrors.consent}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="l3-dialog-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="l3-dialog-close"
              >
                {submitting ? 'Submitting...' : 'Submit Interest'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
