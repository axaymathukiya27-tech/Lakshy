import { Link } from 'react-router-dom';
import { HiOutlineCurrencyRupee, HiOutlineArrowRight } from 'react-icons/hi';
import { formatDelta, formatINR, formatNumber } from './formatters';

export default function RevenueOverviewPanel({ revenue, kpis, isSuperadmin }) {
  const revDelta = formatDelta(kpis?.revenueDeltaPct, kpis?.revenueDeltaStatus);

  return (
    <section
      className="ti-glass-data p-5 flex flex-col justify-between gap-4"
      aria-label="Revenue Overview"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <HiOutlineCurrencyRupee className="w-4 h-4 text-sky-300" />
            <h3 className="text-base font-bold text-white">Revenue Overview</h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Captured Razorpay / verified transactions
          </p>
        </div>
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
            revDelta.tone === 'positive'
              ? 'bg-emerald-400/15 text-emerald-300'
              : revDelta.tone === 'negative'
              ? 'bg-rose-400/15 text-rose-300'
              : 'bg-sky-400/15 text-sky-200'
          }`}
        >
          {revDelta.label}
        </span>
      </div>

      <div>
        <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
          {formatINR(revenue?.grossCapturedRevenue)}
        </div>
        <p className="text-xs text-slate-400 mt-1">
          {formatNumber(revenue?.capturedTransactionCount)} verified transactions
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3">
          <span className="text-[11px] text-slate-400 block">Net Revenue</span>
          <span className="text-sm font-bold text-emerald-300 tabular-nums">
            {formatINR(revenue?.netRevenue)}
          </span>
          <span className="block text-[10px] text-slate-500 mt-0.5">
            {formatNumber(revenue?.refundedOrdersCount)} refunded orders
          </span>
        </div>

        <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3">
          <span className="text-[11px] text-slate-400 block">Pending Orders</span>
          <span className="text-sm font-bold text-amber-300 tabular-nums">
            {formatINR(revenue?.pendingPaymentAmount)}
          </span>
          <span className="block text-[10px] text-slate-500 mt-0.5">
            {formatNumber(revenue?.pendingPaymentCount)} awaiting payment
          </span>
        </div>
      </div>

      {isSuperadmin && revenue?.failedPaymentCount !== null && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-rose-200">Failed Attempts</span>
          <span className="font-bold text-rose-100 tabular-nums">
            {formatNumber(revenue?.failedPaymentCount)} ({formatINR(revenue?.failedPaymentAmount)})
          </span>
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-sky-300/15 text-xs">
        <span className="text-[10px] text-slate-400 line-clamp-1" title={revenue?.refundTrackingNote}>
          {revenue?.revenueScopeNote || 'Database-verified INR ledger'}
        </span>
        <Link
          to="/payments"
          className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200 shrink-0 ml-2"
        >
          Payments <HiOutlineArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}

