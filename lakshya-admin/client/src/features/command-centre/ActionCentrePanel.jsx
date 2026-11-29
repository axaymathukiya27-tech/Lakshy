import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineExclamation,
  HiOutlineCheckCircle,
  HiOutlineRefresh,
  HiOutlineArrowRight,
} from 'react-icons/hi';

const SEVERITY_STYLE = {
  critical: 'border-rose-400/40 bg-rose-500/12 text-rose-200',
  high: 'border-amber-400/40 bg-amber-500/12 text-amber-200',
  warning: 'border-sky-300/35 bg-sky-500/10 text-sky-200',
  info: 'border-slate-400/30 bg-slate-500/15 text-slate-200',
};

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'capacity', label: 'Capacity' },
  { id: 'deadline', label: 'Deadlines' },
  { id: 'staffing', label: 'Staffing' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'payments', label: 'Payments' },
];

export default function ActionCentrePanel({ actionCentre, onRefresh, refreshing }) {
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const alerts = useMemo(() => actionCentre?.alerts || [], [actionCentre]);
  const counts = actionCentre?.countsBySeverity || {};

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [alerts, severityFilter, categoryFilter]);

  return (
    <section
      className="ti-glass-analytics p-5 sm:p-6 flex flex-col gap-4"
      aria-label="Operational Action Centre"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <HiOutlineExclamation className="w-5 h-5 text-amber-300" />
            <h3 className="text-base font-bold text-white">Operational Action Centre</h3>
            <span className="rounded-full border border-sky-300/30 bg-sky-400/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-100">
              {alerts.length} Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Derived rules: Capacity ≥{actionCentre?.thresholds?.nearCapacityPct ?? 80}% / ≥
            {actionCentre?.thresholds?.criticalCapacityPct ?? 95}% / &gt;100%, Closing &lt;
            {actionCentre?.thresholds?.closingSoonHours ?? 24}h, Upcoming &lt;
            {actionCentre?.thresholds?.upcomingEventHours ?? 48}h
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-400/10 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-400/20 disabled:opacity-50 transition-colors"
        >
          <HiOutlineRefresh className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Re-evaluate
        </button>
      </div>

      {/* Severity & Category Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${alerts.length})` },
            { id: 'critical', label: `Critical (${counts.critical || 0})` },
            { id: 'high', label: `High (${counts.high || 0})` },
            { id: 'warning', label: `Warning (${counts.warning || 0})` },
            { id: 'info', label: `Info (${counts.info || 0})` },
          ].map((sev) => (
            <button
              key={sev.id}
              type="button"
              onClick={() => setSeverityFilter(sev.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                severityFilter === sev.id
                  ? 'border-sky-300/50 bg-sky-400/25 text-white'
                  : 'border-sky-300/15 bg-slate-950/40 text-slate-400 hover:text-sky-100'
              }`}
            >
              {sev.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-sky-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alert List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-5 flex items-center gap-3">
          <HiOutlineCheckCircle className="w-6 h-6 text-emerald-300 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-100">All systems nominal</p>
            <p className="text-xs text-emerald-200/75">
              No operational alerts match the selected severity or category filter.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((alert) => (
            <div
              key={alert.id}
              className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                SEVERITY_STYLE[alert.severity] || SEVERITY_STYLE.info
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                    {alert.severity} • {alert.category}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-white mt-0.5">
                    {alert.title}
                  </h4>
                  <p className="text-[11px] opacity-85 mt-0.5">{alert.detail}</p>
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  to={alert.actionPath}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-slate-950/45 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-900/70 transition-colors"
                >
                  {alert.actionLabel} <HiOutlineArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

