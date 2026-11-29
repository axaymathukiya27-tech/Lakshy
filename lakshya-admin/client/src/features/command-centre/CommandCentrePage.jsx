import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineRefresh,
  HiOutlineLightningBolt,
  HiOutlinePlusCircle,
  HiOutlineMail,
  HiOutlineShieldCheck,
  HiOutlineTicket,
  HiOutlineCurrencyRupee,
  HiOutlineChartBar,
} from 'react-icons/hi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useEdition } from '../../context/EditionContext';
import { ErrorState, LoadingState } from '../../components/feedback/States';
import FestivalOverviewPanel from './FestivalOverviewPanel';
import RegistrationIntelligencePanel from './RegistrationIntelligencePanel';
import RevenueOverviewPanel from './RevenueOverviewPanel';
import EventPerformancePanel from './EventPerformancePanel';
import WebsiteStatusPanel from './WebsiteStatusPanel';
import RecentRegistrationsPanel from './RecentRegistrationsPanel';
import ActionCentrePanel from './ActionCentrePanel';
import { formatIstTimestamp } from './formatters';

const PRESET_RANGES = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'custom', label: 'Custom' },
];

export default function CommandCentrePage() {
  const { user } = useAuth();
  const { selectedEditionId } = useEdition();
  const isSuperadmin = user?.role === 'superadmin';

  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [eventId, setEventId] = useState('');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);

  const abortRef = useRef(null);

  const fetchCommandCentre = useCallback(
    async ({ silent = false } = {}) => {
      if (range === 'custom' && (!customFrom || !customTo)) {
        return;
      }

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      if (silent) {
        setRefreshing(true);
      } else if (!data) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError('');

      try {
        const params = { range };
        if (range === 'custom') {
          params.from = customFrom;
          params.to = customTo;
        }
        if (eventId) {
          params.eventId = eventId;
        }
        if (selectedEditionId) {
          params.editionId = selectedEditionId;
        }

        const res = await api.get('/dashboard/command-centre', {
          params,
          signal: controller.signal,
        });
        setData(res.data?.data || null);
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        setError(err.response?.data?.message || err.message || 'Failed to load Command Centre.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range, customFrom, customTo, eventId, selectedEditionId]
  );

  useEffect(() => {
    fetchCommandCentre();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [fetchCommandCentre]);

  // 60-second visibility-aware auto-refresh
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchCommandCentre({ silent: true });
      }
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, [fetchCommandCentre]);

  const quickActions = useMemo(() => {
    const base = [
      { label: 'Registrations', to: '/registrations', icon: HiOutlineTicket, superOnly: false },
      { label: 'Payments', to: '/payments', icon: HiOutlineCurrencyRupee, superOnly: false },
      { label: 'Legacy Analytics', to: '/analytics-overview', icon: HiOutlineChartBar, superOnly: false },
      { label: 'Create Event', to: '/events/new', icon: HiOutlinePlusCircle, superOnly: true },
      { label: 'Bulk Email', to: '/bulk-email', icon: HiOutlineMail, superOnly: true },
      { label: 'Audit Logs', to: '/audit-logs', icon: HiOutlineShieldCheck, superOnly: true },
    ];
    return base.filter((a) => !a.superOnly || isSuperadmin);
  }, [isSuperadmin]);

  if (loading && !data) {
    return <LoadingState label="Initializing Lakshya Command Centre..." />;
  }

  return (
    <div className="space-y-5">
      {/* Command Strip Controls */}
      <div className="ti-glass-data relative z-20 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-sky-300/20 bg-slate-950/55 p-1">
            {PRESET_RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  range === r.id
                    ? 'bg-sky-400/25 text-white border border-sky-300/40'
                    : 'text-slate-400 hover:text-sky-100'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                aria-label="From date"
                className="ti-input px-2.5 py-1.5 text-xs"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                aria-label="To date"
                className="ti-input px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            aria-label="Filter by event"
            className="ti-input px-3 py-1.5 text-xs min-w-[180px] max-w-xs"
          >
            <option value="">All Events ({data?.eventsFilterOptions?.length || 0})</option>
            {(data?.eventsFilterOptions || []).map((ev) => (
              <option key={ev.eventId} value={ev.eventId}>
                {ev.title} ({ev.eventType})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
          <span className="text-[11px] text-slate-400">
            Updated: {formatIstTimestamp(data?.generatedAt)} IST
          </span>

          <button
            type="button"
            onClick={() => fetchCommandCentre({ silent: true })}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-400/10 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-400/20 disabled:opacity-50 transition-colors"
          >
            <HiOutlineRefresh className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setQuickOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/40 bg-sky-400/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-400/30 transition-colors"
            >
              <HiOutlineLightningBolt className="w-3.5 h-3.5 text-sky-200" />
              Quick Actions
            </button>

            {quickOpen && (
              <div className="ti-glass-menu absolute right-0 mt-2 w-52 p-1.5 z-30 shadow-xl">
                {quickActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <Link
                      key={act.to}
                      to={act.to}
                      onClick={() => setQuickOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-sky-100 hover:bg-sky-400/20 transition-colors"
                    >
                      <Icon className="w-4 h-4 text-sky-300" />
                      {act.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <ErrorState
          title="Command Centre Refresh Failed"
          message={error}
          onRetry={() => fetchCommandCentre()}
        />
      )}

      {data && (
        <>
          {/* Panel 1: Festival Overview */}
          <FestivalOverviewPanel
            overview={data.festivalOverview}
            kpis={data.kpis}
          />

          {/* Panel 2 & 3: Registration Intelligence + Revenue Overview */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-8">
              <RegistrationIntelligencePanel intelligence={data.registrationIntelligence} />
            </div>
            <div className="xl:col-span-4">
              <RevenueOverviewPanel
                revenue={data.revenueOverview}
                kpis={data.kpis}
                isSuperadmin={isSuperadmin}
              />
            </div>
          </div>

          {/* Panel 4, 5, 6: Event Performance + Website Status + Recent Registrations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5">
              <EventPerformancePanel events={data.eventPerformance} />
            </div>
            <div className="lg:col-span-3">
              <WebsiteStatusPanel website={data.websiteStatus} />
            </div>
            <div className="lg:col-span-4">
              <RecentRegistrationsPanel registrations={data.recentRegistrations} />
            </div>
          </div>

          {/* Operational Action Centre */}
          <ActionCentrePanel
            actionCentre={data.actionCentre}
            onRefresh={() => fetchCommandCentre({ silent: true })}
            refreshing={refreshing}
          />
        </>
      )}
    </div>
  );
}

