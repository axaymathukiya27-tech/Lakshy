import { Link } from 'react-router-dom';
import { HiOutlineTicket, HiOutlineArrowRight } from 'react-icons/hi';
import { formatIstTimestamp } from './formatters';

const STATUS_BADGE = {
  confirmed: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
  pending: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  waitlisted: 'bg-sky-400/15 text-sky-200 border-sky-300/30',
  cancelled: 'bg-rose-400/15 text-rose-300 border-rose-400/30',
};

export default function RecentRegistrationsPanel({ registrations = [] }) {
  return (
    <section
      className="ti-glass-data p-5 flex flex-col justify-between gap-4"
      aria-label="Recent Registrations"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HiOutlineTicket className="w-4 h-4 text-sky-300" />
          <h3 className="text-base font-bold text-white">Recent Registrations</h3>
        </div>
        <span className="text-[11px] text-slate-400">Latest {registrations.length}</span>
      </div>

      {registrations.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No registrations recorded yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {registrations.map((reg) => (
            <Link
              key={reg.id}
              to={`/registrations/${reg.id}`}
              className="block rounded-xl border border-sky-300/15 bg-slate-950/40 hover:border-sky-300/40 hover:bg-slate-900/60 p-3 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {reg.participantName}
                    {reg.teamName ? ` • ${reg.teamName}` : ''}
                  </p>
                  <p className="truncate text-[11px] text-slate-400 mt-0.5">
                    {reg.eventTitle}
                    {reg.college ? ` • ${reg.college}` : ''}
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold capitalize shrink-0 ${
                    STATUS_BADGE[reg.status] || 'bg-slate-500/20 text-slate-300 border-slate-500/30'
                  }`}
                >
                  {reg.status}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                <span className="uppercase tracking-wider">
                  {reg.registrationMode} • Payment: {reg.paymentStatus}
                </span>
                <span>{formatIstTimestamp(reg.createdAt)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-sky-300/15 text-xs">
        <span className="text-[11px] text-slate-400">Click any row to inspect</span>
        <Link
          to="/registrations"
          className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200"
        >
          All Registrations <HiOutlineArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}

