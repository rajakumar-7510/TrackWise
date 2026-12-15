import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const URL_REGEX = /^https?:\/\/(?:[\w-]+\.)+[\w-]+(?::\d{1,5})?(?:\/[^\s]*)?$/i;
const TYPES = ['Internship', 'Full-Time'];
const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

const toLocalDatetimeInput = (isoValue) => {
  if (!isoValue) return '';
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

const toDateInput = (isoValue) => {
  if (!isoValue) return new Date().toISOString().slice(0, 10);
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return date.toISOString().slice(0, 10);
};

export default function ApplicationForm({
  isOpen,
  initialData,
  onClose,
  onSubmit,
  submitting,
  serverError,
}) {
  const isEditing = Boolean(initialData?._id);

  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [type, setType] = useState('Internship');
  const [status, setStatus] = useState('Applied');
  const [jobUrl, setJobUrl] = useState('');
  const [appliedDate, setAppliedDate] = useState(toDateInput());
  const [nextDeadline, setNextDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setCompany(initialData.company || '');
      setRole(initialData.role || '');
      setType(initialData.type || 'Internship');
      setStatus(initialData.status || 'Applied');
      setJobUrl(initialData.jobUrl || '');
      setAppliedDate(toDateInput(initialData.appliedDate));
      setNextDeadline(toLocalDatetimeInput(initialData.nextDeadline));
      setNotes(initialData.notes || '');
    } else {
      setCompany('');
      setRole('');
      setType('Internship');
      setStatus('Applied');
      setJobUrl('');
      setAppliedDate(toDateInput());
      setNextDeadline('');
      setNotes('');
    }
    setValidationError('');
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedCompany = company.trim();
    const trimmedRole = role.trim();
    const trimmedUrl = jobUrl.trim();
    const trimmedNotes = notes.trim();

    if (!trimmedCompany) {
      setValidationError('Company name is required.');
      return;
    }
    if (!trimmedRole) {
      setValidationError('Role title is required.');
      return;
    }
    if (trimmedUrl && !URL_REGEX.test(trimmedUrl)) {
      setValidationError('Job URL must start with http:// or https:// and include a valid domain.');
      return;
    }
    if (trimmedNotes.length > 1000) {
      setValidationError('Notes cannot exceed 1000 characters.');
      return;
    }

    setValidationError('');

    onSubmit({
      company: trimmedCompany,
      role: trimmedRole,
      type,
      status,
      jobUrl: trimmedUrl,
      appliedDate: appliedDate ? new Date(appliedDate).toISOString() : undefined,
      nextDeadline: nextDeadline ? new Date(nextDeadline).toISOString() : null,
      notes: trimmedNotes,
    });
  };

  const displayError = validationError || serverError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="application-modal-title" className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit Application' : 'Add New Application'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? 'Update pipeline stage, upcoming deadline, or interview prep notes.'
                : 'Log a job or internship application to track stages and deadlines.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
          {displayError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {displayError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="app-company" className="block text-xs font-medium text-slate-700">
                Company <span className="text-red-600">*</span>
              </label>
              <input
                id="app-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="app-role" className="block text-xs font-medium text-slate-700">
                Role <span className="text-red-600">*</span>
              </label>
              <input
                id="app-role"
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Software Engineering Intern"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="app-type" className="block text-xs font-medium text-slate-700">
                Role Type
              </label>
              <select
                id="app-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-status" className="block text-xs font-medium text-slate-700">
                Current Stage
              </label>
              <select
                id="app-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="app-url" className="block text-xs font-medium text-slate-700">
              Job Posting URL
            </label>
            <input
              id="app-url"
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://company.com/careers/role"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="app-applied-date" className="block text-xs font-medium text-slate-700">
                Applied Date
              </label>
              <input
                id="app-applied-date"
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="app-deadline" className="block text-xs font-medium text-slate-700">
                  Next Deadline
                </label>
                {nextDeadline && (
                  <button
                    type="button"
                    onClick={() => setNextDeadline('')}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="app-deadline"
                type="datetime-local"
                value={nextDeadline}
                onChange={(e) => setNextDeadline(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="app-notes" className="block text-xs font-medium text-slate-700">
                Notes &amp; Prep Checklist
              </label>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {notes.length}/1000
              </span>
            </div>
            <textarea
              id="app-notes"
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referral details, recruiter contact, technical topics to review..."
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Save Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
