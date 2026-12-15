import { AlertTriangle, Clock } from 'lucide-react';

function formatTimeRemaining(deadlineIso) {
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Due now';

  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours < 1) {
    return `${minutes}m left`;
  }
  if (hours < 24) {
    return `${hours}h ${minutes}m left`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}d ${remHours}h left`;
}

function formatDeadlineDate(deadlineIso) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(deadlineIso));
}

export default function UrgentBanner({ urgentApplications = [], onSelectApplication }) {
  if (!urgentApplications || urgentApplications.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Urgent deadlines within 48 hours"
      className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-amber-100 text-amber-800">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-950">
              {urgentApplications.length}{' '}
              {urgentApplications.length === 1 ? 'Application Deadline' : 'Application Deadlines'} Due Within 48 Hours
            </h2>
            <p className="mt-0.5 text-xs text-amber-800">
              Complete upcoming assessments and interview prep before the window closes.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {urgentApplications.map((app) => {
          const hoursLeft = (new Date(app.nextDeadline).getTime() - Date.now()) / (1000 * 60 * 60);
          const isCritical = hoursLeft <= 24;

          return (
            <button
              key={app._id}
              type="button"
              onClick={() => onSelectApplication?.(app)}
              className={`flex items-center justify-between gap-3 rounded-lg border bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                isCritical ? 'border-red-300' : 'border-amber-200'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold text-slate-900">{app.company}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate text-xs font-medium text-slate-600">{app.role}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <span>{app.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDeadlineDate(app.nextDeadline)}</span>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-medium tabular-nums whitespace-nowrap ${
                  isCritical
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                {formatTimeRemaining(app.nextDeadline)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
