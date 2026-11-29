import { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import api from '../../src/services/api';
import toast from 'react-hot-toast';
import {
  HiOutlineTrendingUp,
  HiOutlineUsers,
  HiOutlineRefresh,
  HiOutlineStar,
} from 'react-icons/hi';
import { TI_CHART_PALETTE, tiChartOptions, tiScaleOptions } from '../../src/design-system/chartTheme';
import { PageHeader } from '../../src/components/layout/PageHeader';
import { ContentContainer } from '../../src/components/layout/GlassPanel';
import { PrimaryButton } from '../../src/components/ui/Buttons';
import { LoadingState } from '../../src/components/feedback/States';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

export default function EventInsights() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/event-insights');
      if (data.success && Array.isArray(data.data)) {
        const sanitizedMetrics = data.data.map((item) => ({
          eventId: item.eventId || 'unknown',
          eventName: item.eventName || 'Unnamed Event',
          eventType: item.eventType || 'solo',
          totalRegistrations: item.totalRegistrations || 0,
          totalTeams: item.totalTeams || 0,
          totalSoloRegistrations: item.totalSoloRegistrations || 0,
          totalParticipants: item.totalParticipants || 0,
          paidParticipants: item.paidParticipants || 0,
          confirmedParticipants: item.confirmedParticipants || 0,
        }));
        setMetrics(sanitizedMetrics);
      } else {
        setMetrics([]);
        toast.error('Invalid data format received');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load event insights');
      setMetrics([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalRegistrations = metrics.reduce((acc, curr) => acc + (curr.totalRegistrations || 0), 0);
  const totalParticipants = metrics.reduce((acc, curr) => acc + (curr.totalParticipants || 0), 0);

  const barData = {
    labels: metrics.slice(0, 10).map((m) => m.eventName || 'Unnamed'),
    datasets: [
      {
        label: 'Registration Units (Teams/Solo)',
        data: metrics.slice(0, 10).map((m) => m.totalRegistrations || 0),
        backgroundColor: 'rgba(131, 216, 255, 0.42)',
        borderColor: '#83D8FF',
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

  const pieData = {
    labels: metrics.slice(0, 5).map((m) => m.eventName || 'Unnamed'),
    datasets: [
      {
        data: metrics.slice(0, 5).map((m) => m.totalParticipants || 0),
        backgroundColor: TI_CHART_PALETTE,
        borderWidth: 0,
      },
    ],
  };

  if (loading) return <LoadingState label="Analyzing Event Data..." fullScreen />;

  return (
    <ContentContainer>
      <PageHeader
        eyebrow="Analytics · Event Breakdown"
        title="Event Insights"
        subtitle="Registration unit and participant distribution across all festival events."
        actions={
          <PrimaryButton onClick={fetchData}>
            <HiOutlineRefresh className="w-4 h-4" />
            Refresh Data
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Registration Units" value={totalRegistrations.toLocaleString('en-IN')} icon={HiOutlineUsers} color="text-sky-300" />
        <StatCard title="Total Participants" value={totalParticipants.toLocaleString('en-IN')} icon={HiOutlineUsers} color="text-cyan-300" />
        <StatCard
          title="Top Event"
          value={metrics[0]?.eventName || 'N/A'}
          icon={HiOutlineTrendingUp}
          color="text-amber-300"
          subtitle={metrics[0] ? `${metrics[0].totalRegistrations || 0} units` : '0 units'}
        />
        <StatCard
          title="Leading Format"
          value={metrics[0] ? (metrics[0].eventType === 'team' ? 'Team' : 'Solo') : 'N/A'}
          icon={HiOutlineStar}
          color="text-emerald-300"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 ti-glass-analytics p-5 min-h-[340px]">
          <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider mb-4">Registration Comparison (Top 10)</h3>
          <div className="relative h-[260px] sm:h-[290px]">
            <Bar data={barData} options={chartOptions} />
          </div>
        </div>
        <div className="ti-glass-analytics p-5 flex flex-col justify-between">
          <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider mb-4">Participation Distribution</h3>
          <div className="relative w-full h-[230px]">
            <Pie data={pieData} options={tiChartOptions} />
          </div>
          <p className="mt-3 text-xs text-slate-300 text-center">Top 5 Events by Participants</p>
        </div>
      </div>

      <div className="ti-glass-data overflow-hidden">
        <div className="px-5 py-4 border-b border-sky-300/15">
          <h3 className="text-xs font-bold text-sky-100 uppercase tracking-wider">Event Breakdown</h3>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-sky-300/15 bg-slate-950/60/45 text-[11px] font-bold uppercase tracking-wider text-sky-200/85">
                <th className="py-3 px-4">Event Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-center">Registration Units</th>
                <th className="py-3 px-4 text-center">Total Participants</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-300/10">
              {metrics.map((m) => (
                <tr key={m.eventId} className="hover:bg-sky-400/[0.05] transition-colors">
                  <td className="py-3 px-4 font-semibold text-white">{m.eventName}</td>
                  <td className="py-3 px-4 text-xs text-sky-200 capitalize">{m.eventType}</td>
                  <td className="py-3 px-4 text-center font-semibold text-white tabular-nums">{(m.totalRegistrations || 0).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 text-center font-semibold text-sky-200 tabular-nums">{(m.totalParticipants || 0).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-950/60/45 border-t border-sky-300/15">
              <tr>
                <td className="py-3 px-4 text-xs font-semibold text-slate-300" colSpan={2}>Total Events: {metrics.length}</td>
                <td className="py-3 px-4 text-center text-sm font-bold text-sky-200 tabular-nums">{totalRegistrations.toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 text-center text-sm font-bold text-sky-200 tabular-nums">{totalParticipants.toLocaleString('en-IN')}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </ContentContainer>
  );
}

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className="ti-glass-primary p-4 sm:p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-sky-200/80 uppercase tracking-wider mb-1.5">{title}</p>
        <p className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate tabular-nums">{value}</p>
        {subtitle && <p className={`text-xs font-semibold mt-1 ${color}`}>{subtitle}</p>}
      </div>
      <div className={`w-10 h-10 rounded-xl bg-sky-400/10 border border-sky-300/25 flex items-center justify-center shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}
