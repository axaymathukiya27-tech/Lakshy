/**
 * PaymentSuccessPage — Lakshya 2026
 * ─────────────────────────────────────────────────────────────────────────
 * Official Payment Confirmation for Techfest Participants.
 */

import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock, ShieldCheck, ArrowLeft, RefreshCw } from 'lucide-react';
import { paymentGetStatus } from '../api';

const STATUS_META = {
  success: { icon: CheckCircle, color: 'text-green-400', bg: 'border-green-900/50 bg-green-950/20', bar: 'via-green-500', label: 'PAYMENT SUCCESSFUL' },
  failed: { icon: XCircle, color: 'text-red-400', bg: 'border-red-900/50 bg-red-950/20', bar: 'via-red-500', label: 'PAYMENT FAILED' },
  pending: { icon: Clock, color: 'text-amber-400', bg: 'border-amber-900/50 bg-amber-950/20', bar: 'via-amber-500', label: 'PAYMENT PENDING' },
  unknown: { icon: Clock, color: 'text-white/40', bg: 'border-white/10 bg-white/5', bar: 'via-white/30', label: 'STATUS UNKNOWN' },
};

export default function PaymentSuccessPage({ onBack, onNavigate, currentUser }) {
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retrying, setRetrying] = useState(false);

  // Read orderId from query string
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('orderId');
  const urlStatus = params.get('status');

  const fetchStatus = async () => {
    if (!orderId) {
      if (urlStatus === 'failed') {
        setOrderData({ dbStatus: 'failed', orderId: 'N/A' });
        setLoading(false);
        return;
      }
      setError('No Order ID found. Please try again or contact support.');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const res = await paymentGetStatus(orderId);
      setOrderData(res.data);

      if (res.data?.dbStatus?.toLowerCase() === 'success') {
        localStorage.removeItem('lakshya_cart');
        localStorage.removeItem('lakshya_pending_rzp_orderMongoId');
        window.dispatchEvent(new Event('lakshya:cart-cleared'));
        window.dispatchEvent(new Event('lakshya:payment-success'));
      }
    } catch (err) {
      setError(err.message || 'Could not fetch payment status. Please check Order ID.');
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handleRetry = () => {
    setRetrying(true);
    setLoading(true);
    fetchStatus();
  };

  // ── Derive display values ────────────────────────────────────────────
  const rawStatus = (orderData?.dbStatus || orderData?.order?.status || 'unknown').toLowerCase();
  const normStatus = rawStatus === 'success' ? 'success'
    : rawStatus === 'failed' ? 'failed'
      : rawStatus === 'pending' || rawStatus === 'payment_initiated' ? 'pending'
        : 'unknown';

  const meta = STATUS_META[normStatus];
  const StatusIcon = meta.icon;

  const displayOrderId = orderData?.orderId || orderData?.order?.orderId || orderId || '—';
  const displayPayId = orderData?.paymentId || '—';
  const rawAmount = orderData?.amount || orderData?.order?.totalAmount || 0;
  // Amount may be in paise (>10000) or rupees
  const displayAmount = rawAmount > 5000 ? Math.round(rawAmount / 100) : rawAmount;
  const displayTimestamp = orderData?.timestamp
    ? new Date(orderData.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'medium' })
    : orderData?.order?.createdAt
      ? new Date(orderData.order.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'medium' })
      : '—';

  // ── Loading ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-[#050810] flex items-center justify-center">
        <div className="text-center">
          <div className="relative inline-flex mb-6">
            <div className="w-16 h-16 border-2 border-amber-500/20 border-t-amber-400 rounded-full animate-spin" />
            <ShieldCheck size={20} className="absolute inset-0 m-auto text-amber-400/60" />
          </div>
          <p className="text-amber-200/50 font-mono text-xs tracking-widest uppercase">Fetching payment status...</p>
          <p className="text-amber-100/20 font-mono text-[10px] mt-2">Order: {orderId || 'No ID'}</p>
        </div>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="min-h-screen bg-[#050810] flex items-center justify-center p-6">
        <div className="w-full max-w-md text-center">
          <XCircle size={48} className="text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-cinzel text-red-300 mb-2">Could Not Load Status</h2>
          <p className="text-red-400/60 font-mono text-sm mb-6">{error}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={handleRetry} disabled={retrying}
              className="flex items-center justify-center gap-2 px-6 py-3 border border-amber-500/40 text-amber-300 rounded-lg hover:bg-amber-900/20 transition-all font-cinzel text-sm tracking-widest uppercase disabled:opacity-50">
              <RefreshCw size={14} className={retrying ? 'animate-spin' : ''} /> Retry
            </button>
            <button onClick={onBack}
              className="flex items-center justify-center gap-2 px-6 py-3 border border-white/10 text-white/50 rounded-lg hover:bg-white/5 transition-all font-cinzel text-sm tracking-widest uppercase">
              <ArrowLeft size={14} /> Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#050810] py-12 px-4 sm:px-6 flex justify-center items-start overflow-y-auto w-full">
      <div className="w-full max-w-2xl mt-10 space-y-6 animate-fadeIn">

        {/* Back button */}
        <button onClick={() => { if (onBack) onBack(); if (onNavigate) onNavigate(0); else window.location.href = '/'; }}
          className="flex items-center gap-2 text-white/30 hover:text-amber-400 transition-colors font-mono text-xs tracking-widest uppercase">
          <ArrowLeft size={14} /> Return to Portal
        </button>

        {/* ═══ STATUS HEADER ══════════════════════════════════════════════════ */}
        <div className={`border rounded-t-xl p-8 text-center relative overflow-hidden ${meta.bg}`}>
          <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent ${meta.bar} to-transparent`} />
          <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full border mb-4 relative
            ${normStatus === 'success' ? 'bg-green-900/30 border-green-500/40 shadow-[0_0_40px_rgba(34,197,94,0.2)]'
              : normStatus === 'failed' ? 'bg-red-900/30 border-red-500/40 shadow-[0_0_40px_rgba(239,68,68,0.2)]'
                : 'bg-amber-900/30 border-amber-500/40 shadow-[0_0_40px_rgba(251,191,36,0.15)]'}`}>
            <StatusIcon size={36} className={meta.color} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-cinzel font-bold text-white tracking-wider mb-1">
            {normStatus === 'success' ? 'Payment Successful' : normStatus === 'failed' ? 'Payment Failed' : 'Payment Pending'}
          </h1>
          <p className={`font-mono text-[11px] tracking-widest uppercase mt-1 ${meta.color} opacity-70`}>
            Lakshya 2026 · {meta.label}
          </p>
        </div>

        {/* ═══ TRANSACTION SUMMARY ═══════════════════════════════════════════ */}
        <div className="bg-stone-950/70 border border-amber-900/30 rounded-xl overflow-hidden shadow-2xl"
          style={{ borderLeft: '4px solid #fbbf24', borderRight: '1px solid rgba(251,191,36,0.1)' }}>

          {/* ── TRANSACTION DETAILS ── */}
          <div className="p-6 sm:p-8">
            <h3 className="text-[10px] tracking-[0.25em] uppercase font-bold text-amber-500/70 mb-5 flex items-center gap-2">
              <Clock size={12} className="text-amber-500" /> Payment Summary
            </h3>

            <div className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-4 font-mono text-xs sm:text-sm">
              <span className="text-amber-100/40 whitespace-nowrap self-center">Order Number</span>
              <span className="text-amber-50 font-bold font-sans break-all">{displayOrderId}</span>

              <span className="text-amber-100/40 whitespace-nowrap self-center">Transaction ID</span>
              <span className="text-amber-50 font-sans break-all">{displayPayId}</span>

              <span className="text-amber-100/40 whitespace-nowrap self-center">Status</span>
              <span className={`font-bold ${meta.color}`}>
                {normStatus === 'success' ? 'SUCCESSFUL'
                  : normStatus === 'failed' ? 'FAILED'
                    : 'PENDING'}
              </span>

              <span className="text-amber-100/40 whitespace-nowrap self-center">Amount</span>
              <span className="text-amber-300 font-bold text-lg font-sans">₹{displayAmount}</span>

              <span className="text-amber-100/40 whitespace-nowrap self-center">Issued On</span>
              <span className="text-amber-50/60 font-sans">{displayTimestamp}</span>
            </div>
          </div>
        </div>

        {/* ═══ RETRY / REFRESH ══════════════════════════════════════════════════ */}
        {normStatus === 'pending' && (
          <div className="flex items-center justify-center">
            <button onClick={handleRetry} disabled={retrying}
              className="flex items-center gap-2 px-6 py-3 border border-amber-500/40 text-amber-300 rounded-lg hover:bg-amber-900/20 transition-all font-cinzel text-sm tracking-widest uppercase disabled:opacity-50">
              <RefreshCw size={14} className={retrying ? 'animate-spin' : ''} />
              {retrying ? 'Checking...' : 'Refresh Status'}
            </button>
          </div>
        )}

        {/* ═══ ACTIONS ════════════════════════════════════════════════════════ */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={() => { if (onBack) onBack(); if (onNavigate) onNavigate('profile'); else window.location.href = '/profile'; }}
            className="flex-1 py-4 font-cinzel tracking-widest uppercase border border-amber-500/40 text-amber-300 rounded-lg hover:bg-amber-900/20 hover:border-amber-500/60 transition-all font-bold text-sm bg-black/40">
            [ View Tickets In Profile ]
          </button>
        </div>

        <p className="text-center text-amber-100/20 font-sans text-[10px] pb-8 tracking-widest uppercase">
          Lakshya 2026 · LDCE Techfest · Official Confirmation
        </p>
      </div>
    </div>
  );
}
