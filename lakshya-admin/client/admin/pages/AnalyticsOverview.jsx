import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../src/services/api';
import { useAuth } from '../context/AuthContext';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { TI_CHART_PALETTE, tiChartOptions, tiScaleOptions } from '../../src/design-system/chartTheme';
import { 
  HiOutlineUsers, 
  HiOutlineCalendar, 
  HiOutlineTicket, 
  HiOutlineCurrencyRupee, 
  HiOutlineClipboardCheck, 
  HiOutlineUserGroup, 
  HiOutlineCreditCard, 
  HiOutlineSparkles,
  HiOutlineRefresh,
  HiOutlineTrendingUp,
  HiOutlineFilter,
  HiOutlineArrowRight,
  HiOutlineGlobeAlt,
  HiOutlineInformationCircle,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineClock,
  HiOutlineReply,
} from 'react-icons/hi';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

ChartJS.defaults.color = '#A9C4D6';
ChartJS.defaults.font.family = "'Inter', sans-serif";
ChartJS.defaults.plugins.tooltip.backgroundColor = 'rgba(10, 24, 38, 0.94)';
ChartJS.defaults.plugins.tooltip.borderColor = 'rgba(131, 216, 255, 0.35)';
ChartJS.defaults.plugins.tooltip.borderWidth = 1;
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 10;

const CHART_COLORS = TI_CHART_PALETTE;
const baseOptions = tiChartOptions;
const doughnutOptions = { ...tiChartOptions, cutout: '74%' };

export default function Dashboard() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'superadmin';
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [eventId, setEventId] = useState('');
  const [events, setEvents] = useState([]);
  const [reconOpen, setReconOpen] = useState(false);
  const [reconLoading, setReconLoading] = useState(false);
  const [reconData, setReconData] = useState(null);
  const [reconError, setReconError] = useState('');
  const [eventSummary, setEventSummary] = useState(null);

  useEffect(() => {
    api.get('/events', { params: { limit: 200 } }).then(({ data }) => setEvents(data.events || [])).catch(() => {});
    // Event summary depends on the selected filters (date range + event).
    // Refetch is handled by a dedicated effect below.
  }, []);

  const fetchEventSummary = async () => {
    try {
      const params = {};
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      if (eventId) params.eventId = eventId;

      const { data } = await api.get('/admin/event-summary', { params });
      if (data.success) {
        setEventSummary(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch event summary:', err);
    }
  };

  const fetchStats = () => {
    setLoading(true);
    const params = {};
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (eventId) params.eventId = eventId;
    api.get('/analytics/dashboard', { params })
      .then(({ data }) => setStats(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStats(); }, [dateFrom, dateTo, eventId]);
  useEffect(() => { fetchEventSummary(); }, [dateFrom, dateTo, eventId]);

  const openReconciliation = async () => {
    setReconOpen(true);
    if (reconData || reconLoading) return;
    setReconLoading(true);
    setReconError('');
    try {
      const { data } = await api.get('/orders/reconcile/report', { params: { limit: 50 } });
      setReconData(data.data);
    } catch (err) {
      setReconError(err?.response?.data?.message || 'Failed to load reconciliation report');
    } finally {
      setReconLoading(false);
    }
  };

  if (loading && !stats) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <HiOutlineRefresh className="w-10 h-10 text-sky-300 animate-spin" />
      <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider animate-pulse">Loading analytics...</p>
    </div>
  );

  const canViewPaymentFailures = !!stats?.canViewPaymentFailures;

  const mainStats = [
    { label: 'Total Users', value: stats?.totalUsers || 0, icon: HiOutlineUsers, accent: 'from-blue-500/10 to-blue-600/10', color: 'text-blue-400' },
    { label: 'Total Events', value: stats?.totalEvents || 0, icon: HiOutlineCalendar, accent: 'from-emerald-500/10 to-emerald-600/10', color: 'text-emerald-400' },
    { label: 'Total Participants', value: stats?.totalParticipants || 0, icon: HiOutlineUserGroup, accent: 'from-violet-500/10 to-violet-600/10', color: 'text-violet-400' },
    { label: 'Total Revenue', value: `₹${(Number((stats?.orderRevenue || stats?.totalRevenue) || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, icon: HiOutlineCurrencyRupee, accent: 'from-amber-500/10 to-amber-600/10', color: 'text-amber-400' },
  ];

  const getOrderCount = (statuses) => {
    if (!stats?.orderStatusBreakdown) return 0;
    return stats.orderStatusBreakdown
      .filter((b) => statuses.includes(b._id))
      .reduce((sum, b) => sum + b.count, 0);
  };

  const transactionStats = [
    { label: 'Paid Transactions', value: getOrderCount(['success']), icon: HiOutlineCheckCircle, color: 'text-emerald-400' },
    ...(canViewPaymentFailures ? [
      { label: 'Pending Transactions', value: getOrderCount(['pending', 'payment_initiated', 'fulfilling']), icon: HiOutlineClock, color: 'text-amber-400' },
      { label: 'Failed Transactions', value: getOrderCount(['failed', 'cancelled']), icon: HiOutlineXCircle, color: 'text-red-400' },
      { label: 'Refunded Transactions', value: getOrderCount(['refunded']), icon: HiOutlineReply, color: 'text-slate-400' },
    ] : []),
  ];

  const secondaryStats = [
    { label: 'Tickets Issued', value: stats?.ticketsIssued || 0, icon: HiOutlineSparkles, color: 'text-blue-400' },
    { label: 'Check-in Rate', value: `${stats?.ticketsIssued > 0 ? Math.round((stats.ticketsUsed / stats.ticketsIssued) * 100) : 0}%`, icon: HiOutlineClipboardCheck, color: 'text-emerald-400' },
    { label: 'Unique Users', value: stats?.uniqueUsersRegistered || 0, icon: HiOutlineUserGroup, color: 'text-violet-400' },
    { label: 'Successful Orders', value: `${stats?.orderStatusBreakdown?.find(b => b._id === 'success')?.count || 0}`, icon: HiOutlineCreditCard, color: 'text-amber-400' },
  ];

  const regTrendData = {
    labels: stats?.registrationTrend?.map((d) => d._id) || [],
    datasets: [{
      label: 'Registrations',
      data: stats?.registrationTrend?.map((d) => d.count) || [],
      fill: true,
      backgroundColor: 'rgba(131, 216, 255, 0.14)',
      borderColor: '#83D8FF',
      borderWidth: 2.5,
      tension: 0.4,
      pointBackgroundColor: '#C2F4FF',
      pointBorderColor: '#07121C',
      pointBorderWidth: 1.5,
      pointRadius: 3.5,
    }],
  };

  const revenueTrendData = {
    labels: stats?.revenueTrend?.map((d) => d._id) || [],
    datasets: [{
      label: 'Revenue',
      data: stats?.revenueTrend?.map((d) => (d.total || 0)) || [],
      backgroundColor: 'rgba(66, 217, 155, 0.32)',
      borderColor: '#42D99B',
      borderWidth: 1,
      borderRadius: 6,
      hoverBackgroundColor: '#42D99B',
    }],
  };

  const regStatusData = {
    labels: stats?.registrationStatusBreakdown?.map(d => d._id) || [],
    datasets: [{
      data: stats?.registrationStatusBreakdown?.map(d => d.count) || [],
      backgroundColor: CHART_COLORS,
      borderWidth: 0,
      hoverOffset: 15
    }]
  };

  const participantLabelObjects = (stats?.topColleges || []).slice(0, 10).map((d) => ({
    rawId: d._id,
    label: d._id.slice(0, 15) + '...',
    count: d.count,
  }));
  const teamsByRawId = new Map((stats?.topCollegesTeams || []).map((d) => [d._id, d.count]));
  const teamCountsForParticipantsLabels = participantLabelObjects.map((p) => teamsByRawId.get(p.rawId) || 0);

  const topCollegesData = {
    labels: participantLabelObjects.map((d) => d.label),
    datasets: [
      {
        label: 'Participants',
        data: participantLabelObjects.map((d) => d.count),
        backgroundColor: 'rgba(131, 216, 255, 0.45)',
        borderColor: '#83D8FF',
        borderWidth: 1,
        borderRadius: 8,
      },
      {
        label: 'Teams',
        data: teamCountsForParticipantsLabels,
        backgroundColor: 'rgba(55, 185, 244, 0.35)',
        borderColor: '#37B9F4',
        borderWidth: 1,
        borderRadius: 8,
      },
    ],
  };

  const chartOptions = {
    ...tiChartOptions,
    plugins: { ...tiChartOptions.plugins, legend: { display: false } },
    scales: tiScaleOptions,
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300 mb-1">Command Centre · Live Operations</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-none">Analytics Overview</h1>
          <p className="text-slate-300 text-sm mt-1">Real-time performance, revenue, and registration metrics</p>
        </div>
        
        <div className="ti-glass-data flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/[0.04] rounded-lg group transition-all cursor-pointer flex-1 sm:flex-none">
             <HiOutlineFilter className="w-4 h-4 text-slate-300" />
             <select 
               value={eventId} 
               onChange={(e) => setEventId(e.target.value)}
               className="bg-transparent text-xs font-semibold text-slate-400 outline-none cursor-pointer w-full sm:w-auto"
             >
               <option value="" className="bg-sky-950/45">All Events</option>
               {events.map((ev) => <option key={ev._id} value={ev._id} className="bg-sky-950/45">{ev.title}</option>)}
             </select>
          </div>
          <div className="h-6 w-px bg-slate-800 hidden sm:block"></div>
          <div className="flex items-center gap-2 sm:gap-3 px-2">
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="bg-transparent text-[10px] sm:text-[11px] font-bold text-slate-300 uppercase tracking-wider outline-none cursor-pointer hover:text-white transition-all invert opacity-70 flex-1 sm:flex-none" />
            <span className="text-slate-400 font-medium text-xs sm:text-sm hidden sm:inline">to</span>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="bg-transparent text-[10px] sm:text-[11px] font-bold text-slate-300 uppercase tracking-wider outline-none cursor-pointer hover:text-white transition-all invert opacity-70 flex-1 sm:flex-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {mainStats.map((card, i) => (
          <div key={i} className="ti-glass-primary p-4 sm:p-5 relative overflow-hidden group transition-all duration-200">
            <div className="flex items-start justify-between relative z-10">
               <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold text-sky-200/80 uppercase tracking-wider mb-1.5">{card.label}</p>
                  <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight tabular-nums">{card.value}</p>
                  {card.label === 'Total Participants' && eventSummary && (
                    <p className="text-xs text-slate-300 mt-1.5 font-medium">
                      Teams: {eventSummary.totalTeams} • Solo: {eventSummary.totalSolo} • Total: {eventSummary.totalParticipants}
                    </p>
                  )}
               </div>
               <div className={`w-10 h-10 rounded-xl bg-sky-400/10 border border-sky-300/25 flex items-center justify-center ${card.color} flex-shrink-0 ml-3`}>
                  <card.icon className="w-5 h-5" />
               </div>
            </div>
            <div className="mt-3 flex items-center gap-2 relative z-10">
               <div className={`w-1.5 h-1.5 rounded-full ${card.color.replace('text', 'bg')} opacity-80`}></div>
               <span className="text-[11px] font-medium text-slate-300/80">Updated live</span>
            </div>
          </div>
        ))}
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 ${transactionStats.length > 1 ? 'lg:grid-cols-4' : 'lg:grid-cols-1'} gap-4`}>
        {transactionStats.map((card, i) => (
          <div key={`tx-${i}`} className="ti-glass-data p-4 sm:p-5 relative overflow-hidden group transition-all duration-200">
            <div className="flex items-start justify-between relative z-10">
               <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold text-sky-200/80 uppercase tracking-wider mb-1.5">{card.label}</p>
                  <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight tabular-nums">{card.value}</p>
               </div>
               <div className={`w-10 h-10 rounded-xl bg-sky-400/10 border border-sky-300/20 flex items-center justify-center ${card.color} flex-shrink-0 ml-3`}>
                  <card.icon className="w-5 h-5" />
               </div>
            </div>
            <div className="mt-3 flex items-center gap-2 relative z-10">
               <div className={`w-1.5 h-1.5 rounded-full ${card.color.replace('text', 'bg')} opacity-80`}></div>
               <span className="text-[11px] font-medium text-slate-300/80">Live tracking</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="ti-glass-analytics p-5 space-y-4 flex flex-col relative overflow-hidden">
             <div className="flex items-center justify-between relative z-10">
                <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-sky-300" />
                  Registration Trends
                </h3>
                <HiOutlineTrendingUp className="w-5 h-5 text-sky-300/70" />
             </div>
             <div className="flex-1 min-h-[240px] sm:min-h-[300px] relative z-10">
                <Line data={regTrendData} options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales.y, ticks: { ...chartOptions.scales.y.ticks, padding: 8 } } } }} />
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
             <div className="ti-glass-analytics p-5 space-y-4">
                <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider text-center">Revenue Distribution</h3>
                <div className="h-48 sm:h-56">
                   <Bar data={revenueTrendData} options={chartOptions} />
                </div>
                <div className="pt-3 border-t border-sky-300/15 flex items-center justify-between">
                   <p className="text-xs font-medium text-slate-300">Revenue Trend</p>
                   <p className="text-sm font-bold text-emerald-400 tabular-nums">₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}</p>
                </div>
             </div>

             <div className="ti-glass-analytics p-5 space-y-4">
                <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider text-center">Registration Status</h3>
                <div className="relative h-48 sm:h-56">
                   <Doughnut data={regStatusData} options={doughnutOptions} />
                   <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-2xl sm:text-3xl font-bold text-sky-200 tracking-tight tabular-nums">
                        {stats?.totalParticipants || 0}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider mt-1">Participants</p>
                   </div>
                </div>
             </div>
          </div>

          <div className="ti-glass-analytics p-5 space-y-4 overflow-hidden relative">
             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider flex items-center gap-2.5">
                   <HiOutlineGlobeAlt className="w-4 h-4 text-sky-300" /> Geographical Reach (Top Institutions)
                </h3>
                <Link to="/users" className="text-xs font-semibold text-sky-300 hover:text-white transition-colors">View Users →</Link>
             </div>
             <div className="h-56 sm:h-72">
                <Bar
                  data={topCollegesData}
                  options={{
                    ...chartOptions,
                    indexAxis: 'y',
                    plugins: {
                      ...chartOptions.plugins,
                      legend: { display: true, position: 'bottom', labels: { color: '#D2E8F5', usePointStyle: true } },
                    },
                  }}
                />
             </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3.5">
             {secondaryStats.map((s, i) => (
                <div key={i} className="ti-glass-data p-4 text-center space-y-2 group">
                   <div className={`w-9 h-9 rounded-lg mx-auto flex items-center justify-center ${s.color} bg-sky-400/10 border border-sky-300/20`}>
                      <s.icon className="w-4 h-4" />
                   </div>
                   <div>
                      <p className="text-lg sm:text-xl font-bold text-white tracking-tight tabular-nums">{s.value}</p>
                      <p className="text-[11px] font-medium text-slate-300">{s.label}</p>
                   </div>
                </div>
             ))}
          </div>

          <div className="ti-glass-analytics p-5 space-y-4">
            <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider text-center border-b border-sky-300/15 pb-3">Event Popularity</h3>
            <div className="relative h-48 sm:h-60">
              <Doughnut 
                data={{
                  labels: stats?.eventPopularity?.map(d => d.eventTitle) || [],
                  datasets: [{
                    data: stats?.eventPopularity?.map(d => d.count) || [],
                    backgroundColor: CHART_COLORS,
                    borderWidth: 0,
                    hoverOffset: 12
                  }]
                }} 
                options={doughnutOptions} 
              />
            </div>
          </div>

          <div className="ti-glass-data p-5 flex flex-col gap-4">
             <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider flex items-center gap-2.5">
                <HiOutlineUserGroup className="w-4 h-4 text-sky-300" /> Registration Mode
             </h3>
             <div className="space-y-3.5">
                {stats?.teamVsIndividual?.map((s, i) => (
                  <div key={i} className="space-y-1.5">
                     <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-slate-300">
                          {s._id === 'team' ? 'Team Participants' : 'Solo Participants'}
                        </p>
                        <p className="text-xs font-bold text-white tabular-nums">
                          {s.count} <span className="text-slate-400 font-normal">Participants</span>
                        </p>
                     </div>
                     <div className="w-full h-2 bg-slate-950/60/75 rounded-full overflow-hidden border border-sky-300/20">
                        <div 
                          className="h-full bg-gradient-to-r from-sky-300 to-sky-500 transition-all duration-700"
                          style={{ width: `${stats.totalRegistrations > 0 ? (s.count / stats.totalRegistrations) * 100 : 0}%` }}
                        ></div>
                     </div>
                  </div>
                ))}
             </div>
          </div>

          {isSuperadmin && (
          <div className="ti-glass-primary p-5 space-y-3.5 relative overflow-hidden">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-300 to-sky-500 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                  <HiOutlineSparkles className="w-5 h-5" />
               </div>
               <h4 className="text-base font-bold text-white tracking-tight">System Status</h4>
             </div>
             <p className="text-xs text-slate-300 leading-relaxed">
                Security metrics are within normal parameters. Last sync completed at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
             </p>
             <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
               <Link to="/audit-logs" className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white transition-colors">
                View audit logs <HiOutlineArrowRight className="w-3.5 h-3.5" />
               </Link>
               <button
                 type="button"
                 onClick={openReconciliation}
                 className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-white transition-colors"
                 title="Open reconciliation report (captured but not fulfilled)"
               >
                 Reconcile <HiOutlineArrowRight className="w-3.5 h-3.5" />
               </button>
             </div>
          </div>
          )}
        </div>
      </div>

      {reconOpen && (
        <div className="modal-overlay animate-fade-in">
          <div className="modal-panel ti-glass-dialog max-w-5xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="p-6 border-b border-sky-300/15 flex items-start justify-between gap-6">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <HiOutlineInformationCircle className="w-5 h-5 text-amber-400" />
                  Reconciliation Report
                </h3>
                <p className="text-[11px] text-slate-300 font-semibold mt-1">
                  Captured payments (SUCCESS) that are not fulfilled, and successful transactions missing an order.
                </p>
              </div>
              <button
                onClick={() => setReconOpen(false)}
                className="px-4 py-2 rounded-xl bg-sky-950/45 border border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider hover:text-white hover:border-slate-700 transition-all"
              >
                Close
              </button>
            </div>

            <div className="p-6 space-y-6">
              {reconLoading && (
                <div className="flex items-center justify-center py-12 gap-3">
                  <HiOutlineRefresh className="w-6 h-6 text-amber-400 animate-spin" />
                  <p className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Loading report...</p>
                </div>
              )}

              {!reconLoading && reconError && (
                <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/20">
                  <p className="text-xs font-bold text-red-400 uppercase tracking-wider">{reconError}</p>
                </div>
              )}

              {!reconLoading && !reconError && reconData && (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="p-6 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                      <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-2">
                        Stuck Orders (paid but not fulfilled)
                      </p>
                      <p className="text-2xl font-bold text-white tabular-nums">
                        {reconData.stuckOrders?.length || 0}
                      </p>
                    </div>
                    <div className="p-6 rounded-2xl bg-sky-400/5 border border-sky-400/20">
                      <p className="text-[10px] font-bold text-sky-300 uppercase tracking-wider mb-2">
                        Orphan Transactions (paid, missing order)
                      </p>
                      <p className="text-2xl font-bold text-white tabular-nums">
                        {reconData.orphanTransactions?.length || 0}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-500/5 border border-slate-500/20">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Orders Missing SUCCESS Transaction (likely sync issue)
                    </p>
                    <p className="text-2xl font-bold text-white tabular-nums">
                      {reconData.ordersMissingSuccessTx?.length || 0}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                      Stuck Orders (latest {reconData.limit})
                    </p>
                    <div className="overflow-x-auto rounded-2xl border border-slate-800">
                      <table className="w-full text-left">
                        <thead className="bg-white/[0.02]">
                          <tr>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Order</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Status</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Amount</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Razorpay IDs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {(reconData.stuckOrders || []).map((o) => (
                            <tr key={o._id} className="hover:bg-white/[0.02]">
                              <td className="px-5 py-4">
                                <a href={`/orders/${o._id}`} className="text-xs font-bold text-white hover:text-amber-400 transition-colors">
                                  {o._id}
                                </a>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{o.status}</span>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[11px] font-bold text-white tabular-nums">₹{Number(o.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                              </td>
                              <td className="px-5 py-4">
                                <div className="text-[10px] font-mono text-slate-300 space-y-1">
                                  <div>order: {o.razorpayOrderId || '—'}</div>
                                  <div>payment: {o.razorpayPaymentId || '—'}</div>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {(reconData.stuckOrders || []).length === 0 && (
                            <tr>
                              <td colSpan="4" className="px-5 py-10 text-center text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                                No stuck orders found
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                      Orphan Transactions (latest {reconData.limit})
                    </p>
                    <div className="overflow-x-auto rounded-2xl border border-slate-800">
                      <table className="w-full text-left">
                        <thead className="bg-white/[0.02]">
                          <tr>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Transaction</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Amount</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Razorpay IDs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {(reconData.orphanTransactions || []).map((t) => (
                            <tr key={t._id} className="hover:bg-white/[0.02]">
                              <td className="px-5 py-4">
                                <span className="text-[11px] font-bold text-white font-mono">{t.transaction_id}</span>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[11px] font-bold text-white tabular-nums">₹{Number(t.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                              </td>
                              <td className="px-5 py-4">
                                <div className="text-[10px] font-mono text-slate-300 space-y-1">
                                  <div>order: {t.razorpay_order_id || '—'}</div>
                                  <div>payment: {t.razorpay_payment_id || '—'}</div>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {(reconData.orphanTransactions || []).length === 0 && (
                            <tr>
                              <td colSpan="3" className="px-5 py-10 text-center text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                                No orphan transactions found
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                      Orders Missing SUCCESS Transaction (latest {reconData.limit})
                    </p>
                    <div className="overflow-x-auto rounded-2xl border border-slate-800">
                      <table className="w-full text-left">
                        <thead className="bg-white/[0.02]">
                          <tr>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Order</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Status</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Amount</th>
                            <th className="px-5 py-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Razorpay IDs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {(reconData.ordersMissingSuccessTx || []).map((o) => (
                            <tr key={o._id} className="hover:bg-white/[0.02]">
                              <td className="px-5 py-4">
                                <a href={`/orders/${o._id}`} className="text-xs font-bold text-white hover:text-slate-300 transition-colors">
                                  {o._id}
                                </a>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{o.status}</span>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[11px] font-bold text-white tabular-nums">₹{Number(o.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                              </td>
                              <td className="px-5 py-4">
                                <div className="text-[10px] font-mono text-slate-300 space-y-1">
                                  <div>order: {o.razorpayOrderId || '—'}</div>
                                  <div>payment: {o.razorpayPaymentId || '—'}</div>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {(reconData.ordersMissingSuccessTx || []).length === 0 && (
                            <tr>
                              <td colSpan="4" className="px-5 py-10 text-center text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                                No orders missing SUCCESS transaction found
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
