import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Search, Trash2, X } from 'lucide-react';

const STAGE_TABS = ['All', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
const TYPE_OPTIONS = ['All', 'Internship', 'Full-Time'];
const EDITABLE_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

const STATUS_STYLES = {
  Applied: 'border-slate-300 bg-slate-100 text-slate-800',
  Assessment: 'border-amber-300 bg-amber-50 text-amber-900',
  Interview: 'border-blue-300 bg-blue-50 text-blue-800',
  Offer: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  Rejected: 'border-red-300 bg-red-50 text-red-800',
};

const isSafeHttpUrl = (url) => typeof url === 'string' && /^https?:\/\//i.test(url.trim());

const formatShortDate = (dateIso) => {
  if (!dateIso) return '—';
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

const formatDeadlineInfo = (deadlineIso, status) => {
  if (!deadlineIso) {
    return { label: 'No deadline', urgent: false, overdue: false };
  }

  const deadlineMs = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadlineMs)) {
    return { label: 'Invalid date', urgent: false, overdue: false };
  }

  const nowMs = Date.now();
  const diffHours = (deadlineMs - nowMs) / (1000 * 60 * 60);
  const isClosed = status === 'Offer' || status === 'Rejected';
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(deadlineMs));

  if (!isClosed && diffHours >= 0 && diffHours <= 48) {
    const roundedHours = Math.max(1, Math.round(diffHours));
    return {
      label: `${formatted} (${roundedHours}h left)`,
      urgent: true,
      overdue: false,
    };
  }

  if (!isClosed && diffHours < 0) {
    return {
      label: `${formatted} (Past due)`,
      urgent: false,
      overdue: true,
    };
  }

  return { label: formatted, urgent: false, overdue: false };
};

export default function ApplicationBoard({
  applications,
  stats,
  loading,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
  onStatusChange,
  onEdit,
  onDelete,
  onAddNew,
  onClearFilters,
}) {
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || typeFilter !== 'All' || statusFilter !== 'All';

  const getStageCount = (stage) => {
    if (!stats) return null;
    if (stage === 'All') return stats.total ?? 0;
    return stats.byStatus?.[stage] ?? 0;
  };

  const handleInlineStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    try {
      await onStatusChange(id, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-label="Applications pipeline"
      className="rounded-xl border border-slate-200 bg-white"
    >
      {/* Toolbar: Stage Tabs, Search, Type Filter */}
      <div className="border-b border-slate-200 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Stage Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter applications by stage"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {STAGE_TABS.map((stage) => {
              const active = statusFilter === stage;
              const count = getStageCount(stage);

              return (
                <button
                  key={stage}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusFilterChange(stage)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{stage}</span>
                  {count !== null && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-slate-700' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search & Type Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-[230px] flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search company or role"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search company or role..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {TYPE_OPTIONS.map((option) => {
                const active = typeFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onTypeFilterChange(option)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="divide-y divide-slate-100 p-4 sm:p-5">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex animate-pulse items-center justify-between gap-4 py-4">
              <div className="space-y-2">
                <div className="h-4 w-48 rounded bg-slate-200" />
                <div className="h-3 w-64 rounded bg-slate-100" />
              </div>
              <div className="h-8 w-28 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : applications.length === 0 ? (
        /* Empty State */
        <div className="px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            {hasActiveFilters ? 'No matching applications' : 'No applications logged yet'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            {hasActiveFilters
              ? 'Try clearing your search query or adjusting the stage and role type filters.'
              : 'Start tracking your internship and full-time applications to monitor deadlines and response rates.'}
          </p>
          <div className="mt-5 flex justify-center">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Application
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Company &amp; Role</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Next Deadline</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {applications.map((app) => {
                  const deadline = formatDeadlineInfo(app.nextDeadline, app.status);
                  const safeUrl = isSafeHttpUrl(app.jobUrl);
                  const isConfirming = confirmDeleteId === app._id;

                  return (
                    <tr
                      key={app._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{app.company}</span>
                          {safeUrl && (
                            <a
                              href={app.jobUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${app.company} job posting`}
                              className="text-slate-400 transition-colors hover:text-blue-600"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">{app.role}</div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                            app.type === 'Full-Time'
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {app.type}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatShortDate(app.appliedDate)}
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            deadline.urgent
                              ? 'font-semibold text-amber-800'
                              : deadline.overdue
                                ? 'font-semibold text-red-700'
                                : app.nextDeadline
                                  ? 'text-slate-700'
                                  : 'text-slate-400'
                          }`}
                        >
                          {deadline.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <select
                          aria-label={`Change stage for ${app.company}`}
                          value={app.status}
                          disabled={updatingId === app._id}
                          onChange={(e) => handleInlineStatusChange(app._id, e.target.value)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:opacity-60 ${
                            STATUS_STYLES[app.status] || STATUS_STYLES.Applied
                          }`}
                        >
                          {EDITABLE_STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="max-w-[240px] px-4 py-3.5 align-top">
                        {app.notes ? (
                          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {app.notes}
                          </p>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 align-top text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === app._id}
                              onClick={() => handleConfirmDelete(app._id)}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                            >
                              {deletingId === app._id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === app._id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(app)}
                              aria-label={`Edit ${app.company} application`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(app._id)}
                              aria-label={`Delete ${app.company} application`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="divide-y divide-slate-200 md:hidden">
            {applications.map((app) => {
              const deadline = formatDeadlineInfo(app.nextDeadline, app.status);
              const safeUrl = isSafeHttpUrl(app.jobUrl);
              const isConfirming = confirmDeleteId === app._id;

              return (
                <div key={app._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-slate-900">
                          {app.company}
                        </h3>
                        {safeUrl && (
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${app.company} job posting`}
                            className="text-slate-400 hover:text-blue-600"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{app.role}</p>
                    </div>

                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                        app.type === 'Full-Time'
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {app.type}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      Applied {formatShortDate(app.appliedDate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-mono tabular-nums ${
                        deadline.urgent
                          ? 'font-semibold text-amber-800'
                          : deadline.overdue
                            ? 'font-semibold text-red-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {deadline.label}
                    </span>
                  </div>

                  {app.notes && (
                    <p className="text-xs leading-relaxed text-slate-600">{app.notes}</p>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <select
                      aria-label={`Change stage for ${app.company}`}
                      value={app.status}
                      disabled={updatingId === app._id}
                      onChange={(e) => handleInlineStatusChange(app._id, e.target.value)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                        STATUS_STYLES[app.status] || STATUS_STYLES.Applied
                      }`}
                    >
                      {EDITABLE_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-white text-slate-900">
                          {s}
                        </option>
                      ))}
                    </select>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === app._id}
                          onClick={() => handleConfirmDelete(app._id)}
                          className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          {deletingId === app._id ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === app._id}
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(app)}
                          aria-label={`Edit ${app.company}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(app._id)}
                          aria-label={`Delete ${app.company}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
