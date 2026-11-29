import { Link } from 'react-router-dom';
import {
  HiOutlineCalendar,
  HiOutlineCheckCircle,
  HiOutlineChartBar,
  HiOutlineUsers,
  HiOutlineTicket,
} from 'react-icons/hi';
import { formatDelta, formatNumber } from './formatters';

export default function FestivalOverviewPanel({ overview, kpis }) {
  const isOpen = (overview?.openRegistrationEvents || 0) > 0;
  const regDelta = formatDelta(kpis?.registrationsDeltaPct, kpis?.registrationsDeltaStatus);

  return (
    <section
      className="ti-glass-primary relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between gap-5"
      aria-label="Festival Overview"
    >
      {/* Campus visual backdrop + mandala watermark */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <img
          src="/assets/ldce1.jpg"
          alt=""
          className="h-full w-full object-cover opacity-20 mix-blend-luminosity scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(8, 22, 36, 0.92) 15%, rgba(11, 30, 48, 0.78) 55%, rgba(7, 17, 29, 0.94) 100%)',
          }}
        />
        <img
          src="/assets/mandala.svg"
          alt=""
          className="absolute -right-12 -top-12 w-56 h-56 opacity-[0.07] select-none"
        />
      </div>

      {/* Top identity row */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {overview?.editionStatus && (
              <span className="rounded-full border border-sky-300/35 bg-sky-400/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-sky-100">
                {overview.editionStatus}
              </span>
            )}
            {overview?.isActiveOperational && (
              <span className="rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                Active Operational
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                isOpen
                  ? 'bg-emerald-400/15 text-emerald-200 border-emerald-400/35'
                  : 'bg-slate-400/15 text-slate-300 border-slate-400/30'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOpen ? 'bg-emerald-300 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {isOpen ? 'Registrations Open' : 'Registrations Closed'}
            </span>
            <span className="rounded-full border border-sky-300/25 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
              {overview?.timezone || 'Asia/Kolkata'}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {overview?.title || 'Lakshya 2026'}
          </h2>
          <p className="text-xs sm:text-sm text-sky-100/75">
            {overview?.institution || 'L. D. College of Engineering'} •{' '}
            {overview?.location || 'Ahmedabad, Gujarat'}
          </p>
        </div>

        <Link
          to="/analytics-overview"
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-400/10 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-400/20 transition-colors"
        >
          <HiOutlineChartBar className="w-4 h-4 text-sky-300" />
          Legacy Analytics
        </Link>
      </div>

      {/* Embedded 4-metric glass strip */}
      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-sky-300/20 bg-slate-950/45 backdrop-blur-md p-3.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200/70">
            <span>Registrations</span>
            <HiOutlineTicket className="w-4 h-4 text-sky-300" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-bold text-white tabular-nums">
              {formatNumber(kpis?.totalRegistrations)}
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                regDelta.tone === 'positive'
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : regDelta.tone === 'negative'
                  ? 'bg-rose-400/15 text-rose-300'
                  : 'bg-sky-400/15 text-sky-200'
              }`}
            >
              {regDelta.label}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            All-time: {formatNumber(overview?.allTimeRegistrations)}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-300/20 bg-slate-950/45 backdrop-blur-md p-3.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200/70">
            <span>Participants</span>
            <HiOutlineUsers className="w-4 h-4 text-sky-300" />
          </div>
          <div className="mt-1.5 text-xl sm:text-2xl font-bold text-white tabular-nums">
            {formatNumber(kpis?.totalParticipants)}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {formatNumber(kpis?.distinctParticipants)} unique users
          </p>
        </div>

        <div className="rounded-2xl border border-sky-300/20 bg-slate-950/45 backdrop-blur-md p-3.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200/70">
            <span>Active Events</span>
            <HiOutlineCalendar className="w-4 h-4 text-sky-300" />
          </div>
          <div className="mt-1.5 text-xl sm:text-2xl font-bold text-white tabular-nums">
            {formatNumber(overview?.openRegistrationEvents)}
            <span className="text-sm font-medium text-slate-400">
              {' '}
              / {formatNumber(overview?.totalEvents)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {formatNumber(overview?.closedRegistrationEvents)} closed
          </p>
        </div>

        <div className="rounded-2xl border border-sky-300/20 bg-slate-950/45 backdrop-blur-md p-3.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200/70">
            <span>Confirmation</span>
            <HiOutlineCheckCircle className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="mt-1.5 text-xl sm:text-2xl font-bold text-white tabular-nums">
            {formatNumber(kpis?.confirmedRegistrations)}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {formatNumber(kpis?.pendingRegistrations)} pending •{' '}
            {formatNumber(kpis?.freeRegistrations)} free
          </p>
        </div>
      </div>
    </section>
  );
}

