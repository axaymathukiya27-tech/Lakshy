import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineCalendar, HiOutlineArrowRight } from 'react-icons/hi';
import { formatNumber } from './formatters';

export default function EventPerformancePanel({ events = [] }) {
  const [sortBy, setSortBy] = useState('utilization');

  const sorted = useMemo(() => {
    const copy = [...events];
    if (sortBy === 'registrations') {
      copy.sort((a, b) => (b.allTimeRegistrations || 0) - (a.allTimeRegistrations || 0));
    } else {
      copy.sort((a, b) => (b.capacityPercent ?? -1) - (a.capacityPercent ?? -1));
    }
    return copy.slice(0, 6);
  }, [events, sortBy]);

  return (
    <section
      className="ti-glass-data p-5 flex flex-col justify-between gap-4"
      aria-label="Event Performance"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HiOutlineCalendar className="w-4 h-4 text-sky-300" />
          <h3 className="text-base font-bold text-white">Event Performance</h3>
        </div>

        <div className="inline-flex rounded-xl border border-sky-300/20 bg-slate-950/50 p-0.5">
          <button
            type="button"
            onClick={() => setSortBy('utilization')}
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              sortBy === 'utilization'
                ? 'bg-sky-400/25 text-white'
                : 'text-slate-400 hover:text-sky-100'
            }`}
          >
            Utilization
          </button>
          <button
            type="button"
            onClick={() => setSortBy('registrations')}
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              sortBy === 'registrations'
                ? 'bg-sky-400/25 text-white'
                : 'text-slate-400 hover:text-sky-100'
            }`}
          >
            Volume
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No events found for the current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((ev) => {
            const pct = ev.capacityPercent;
            const barWidth = pct !== null ? Math.min(100, Math.max(0, pct)) : 0;
            const barColor = ev.isOverCapacity
              ? 'bg-rose-400'
              : pct >= 95
              ? 'bg-amber-400'
              : pct >= 80
              ? 'bg-sky-300'
              : 'bg-emerald-400';

            return (
              <div
                key={ev.eventId}
                className="rounded-xl border border-sky-300/15 bg-slate-950/35 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="truncate text-xs font-semibold text-white">
                      {ev.title}
                    </span>
                    <span className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase bg-sky-400/15 text-sky-200 border border-sky-300/20 shrink-0">
                      {ev.eventType}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      ev.isOverCapacity
                        ? 'text-rose-300'
                        : pct >= 95
                        ? 'text-amber-300'
                        : 'text-sky-200'
                    }`}
                  >
                    {pct !== null ? `${pct}%` : '—'}
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-800/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {formatNumber(ev.allTimeRegistrations)} / {formatNumber(ev.capacity)}{' '}
                    {ev.eventType === 'team' ? 'teams' : 'spots'}
                  </span>
                  <span>+{formatNumber(ev.periodRegistrations)} in range</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-sky-300/15 text-xs">
        <span className="text-[11px] text-slate-400">
          Showing {sorted.length} of {events.length} events
        </span>
        <Link
          to="/events"
          className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200"
        >
          Manage Events <HiOutlineArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}

