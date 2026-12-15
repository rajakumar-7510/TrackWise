import { Briefcase, CalendarClock, Users, TrendingUp } from 'lucide-react';

export default function KpiSummary({ stats, loading }) {
  const total = stats?.total ?? 0;
  const interviews = stats?.byStatus?.Interview ?? 0;
  const assessments = stats?.byStatus?.Assessment ?? 0;
  const offers = stats?.byStatus?.Offer ?? 0;
  const responseRate = stats?.responseRate ?? 0;
  const urgentCount = stats?.urgentApplications?.length ?? 0;

  const cards = [
    {
      label: 'Total Applications',
      value: String(total),
      subtext: `${offers} offer${offers === 1 ? '' : 's'} received`,
      icon: Briefcase,
      highlight: false,
    },
    {
      label: 'Active Interviews',
      value: String(interviews),
      subtext: `${assessments} in assessment stage`,
      icon: Users,
      highlight: false,
    },
    {
      label: 'Response Rate',
      value: `${Number(responseRate).toFixed(1)}%`,
      subtext: 'Assessment, Interview & Offer share',
      icon: TrendingUp,
      highlight: false,
    },
    {
      label: 'Due Within 48h',
      value: String(urgentCount),
      subtext: urgentCount > 0 ? 'Action required before deadline' : 'No immediate deadlines',
      icon: CalendarClock,
      highlight: urgentCount > 0,
    },
  ];

  if (loading && !stats) {
    return (
      <section aria-label="Pipeline metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-[116px] animate-pulse rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="h-4 w-28 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section aria-label="Pipeline metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`rounded-xl border p-5 transition-colors ${
              card.highlight
                ? 'border-amber-300 bg-amber-50/70'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className={`text-sm font-medium ${
                  card.highlight ? 'text-amber-900' : 'text-slate-600'
                }`}
              >
                {card.label}
              </span>
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  card.highlight ? 'text-amber-700' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
            </div>

            <div
              className={`mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums ${
                card.highlight ? 'text-amber-950' : 'text-slate-900'
              }`}
            >
              {card.value}
            </div>

            <p
              className={`mt-1.5 text-xs ${
                card.highlight ? 'font-medium text-amber-800' : 'text-slate-500'
              }`}
            >
              {card.subtext}
            </p>
          </div>
        );
      })}
    </section>
  );
}
