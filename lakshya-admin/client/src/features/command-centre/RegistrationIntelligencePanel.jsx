import { useMemo, useState } from 'react';
import { HiOutlineTrendingUp } from 'react-icons/hi';
import { formatDelta, formatINR, formatNumber, formatShortDate } from './formatters';

const METRICS = [
  { key: 'registrations', label: 'Registrations', color: '#67d4ff' },
  { key: 'participants', label: 'Participants', color: '#34d399' },
  { key: 'revenue', label: 'Revenue (INR)', color: '#a78bfa' },
];

export default function RegistrationIntelligencePanel({ intelligence }) {
  const [metricKey, setMetricKey] = useState('registrations');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const series = useMemo(() => intelligence?.series || [], [intelligence]);
  const activeMetric = METRICS.find((m) => m.key === metricKey) || METRICS[0];
  const delta = formatDelta(intelligence?.deltaPct, intelligence?.deltaStatus);

  const chart = useMemo(() => {
    const width = 680;
    const height = 220;
    const pad = { top: 18, right: 16, bottom: 28, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const values = series.map((d) => Number(d[metricKey] || 0));
    const rawMax = Math.max(0, ...values);
    // Compute clean integer step & ceiling
    const niceMax = rawMax === 0 ? 4 : Math.ceil(rawMax / 4) * 4;
    const yTicks = [0, niceMax * 0.25, niceMax * 0.5, niceMax * 0.75, niceMax].map((v) =>
      Math.round(v)
    );

    const points = series.map((d, i) => {
      const x =
        series.length <= 1
          ? pad.left + plotW / 2
          : pad.left + (i / (series.length - 1)) * plotW;
      const val = Number(d[metricKey] || 0);
      const y = pad.top + plotH - (niceMax > 0 ? (val / niceMax) * plotH : 0);
      return { x, y, val, item: d, index: i };
    });

    const linePath =
      points.length > 1
        ? points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
        : '';

    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
        : '';

    return { width, height, pad, plotW, plotH, niceMax, yTicks, points, linePath, areaPath, rawMax };
  }, [series, metricKey]);

  const activePoint =
    hoveredIdx !== null && chart.points[hoveredIdx] ? chart.points[hoveredIdx] : null;

  return (
    <section
      className="ti-glass-analytics p-5 sm:p-6 flex flex-col gap-4"
      aria-label="Registration Intelligence"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <HiOutlineTrendingUp className="w-4 h-4 text-sky-300" />
            <h3 className="text-base font-bold text-white">Registration Intelligence</h3>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                delta.tone === 'positive'
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : delta.tone === 'negative'
                  ? 'bg-rose-400/15 text-rose-300'
                  : 'bg-sky-400/15 text-sky-200'
              }`}
            >
              {delta.label} vs prior
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Avg {formatNumber(intelligence?.averagePerDay)} / day • Peak:{' '}
            {intelligence?.peakDay
              ? `${formatShortDate(intelligence.peakDay.date)} (${formatNumber(
                  intelligence.peakDay.registrations
                )})`
              : '—'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-sky-300/20 bg-slate-950/50 p-1">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMetricKey(m.key)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                metricKey === m.key
                  ? 'bg-sky-400/25 text-white border border-sky-300/40'
                  : 'text-slate-400 hover:text-sky-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative w-full">
        {series.length === 0 ? (
          <div className="h-52 flex items-center justify-center rounded-2xl border border-sky-300/15 bg-slate-950/35 text-xs text-slate-400">
            No timeline points for the selected filter.
          </div>
        ) : (
          <div className="relative">
            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="w-full h-56 overflow-visible select-none"
              role="img"
              aria-label={`${activeMetric.label} trend chart`}
            >
              <defs>
                <linearGradient id="tiRegAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={activeMetric.color} stopOpacity="0.34" />
                  <stop offset="100%" stopColor={activeMetric.color} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines + integer Y-axis ticks */}
              {chart.yTicks.map((tick, idx) => {
                const y =
                  chart.pad.top +
                  chart.plotH -
                  (chart.niceMax > 0 ? (tick / chart.niceMax) * chart.plotH : 0);
                return (
                  <g key={idx}>
                    <line
                      x1={chart.pad.left}
                      y1={y}
                      x2={chart.width - chart.pad.right}
                      y2={y}
                      stroke="rgba(148, 197, 224, 0.14)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={chart.pad.left - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="rgba(186, 214, 232, 0.72)"
                      fontSize="10"
                    >
                      {metricKey === 'revenue' && tick >= 1000
                        ? `${Math.round(tick / 1000)}k`
                        : tick}
                    </text>
                  </g>
                );
              })}

              {/* Area + Line */}
              {chart.areaPath && <path d={chart.areaPath} fill="url(#tiRegAreaFill)" />}
              {chart.linePath && (
                <path
                  d={chart.linePath}
                  fill="none"
                  stroke={activeMetric.color}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points + hover hit targets */}
              {chart.points.map((pt) => {
                const isHovered = hoveredIdx === pt.index;
                const showDot = chart.points.length <= 15 || isHovered || pt.val > 0;
                return (
                  <g key={pt.item.date}>
                    {showDot && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 5 : chart.points.length === 1 ? 5 : 2.8}
                        fill={isHovered ? '#ffffff' : activeMetric.color}
                        stroke={activeMetric.color}
                        strokeWidth={isHovered ? 2.5 : 1}
                      />
                    )}
                    <rect
                      x={pt.x - Math.max(8, chart.plotW / Math.max(series.length * 2, 1))}
                      y={chart.pad.top}
                      width={Math.max(16, chart.plotW / Math.max(series.length, 1))}
                      height={chart.plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoveredIdx(pt.index)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(pt.index)}
                      tabIndex={0}
                      className="cursor-pointer outline-none"
                    />
                  </g>
                );
              })}

              {/* X-axis boundary + midpoint labels */}
              {chart.points.length > 0 && (
                <>
                  <text
                    x={chart.points[0].x}
                    y={chart.height - 6}
                    textAnchor="start"
                    fill="rgba(186, 214, 232, 0.72)"
                    fontSize="10"
                  >
                    {formatShortDate(chart.points[0].item.date)}
                  </text>
                  {chart.points.length > 2 && (
                    <text
                      x={chart.points[Math.floor(chart.points.length / 2)].x}
                      y={chart.height - 6}
                      textAnchor="middle"
                      fill="rgba(186, 214, 232, 0.72)"
                      fontSize="10"
                    >
                      {formatShortDate(chart.points[Math.floor(chart.points.length / 2)].item.date)}
                    </text>
                  )}
                  {chart.points.length > 1 && (
                    <text
                      x={chart.points[chart.points.length - 1].x}
                      y={chart.height - 6}
                      textAnchor="end"
                      fill="rgba(186, 214, 232, 0.72)"
                      fontSize="10"
                    >
                      {formatShortDate(chart.points[chart.points.length - 1].item.date)}
                    </text>
                  )}
                </>
              )}
            </svg>

            {/* Interactive Tooltip */}
            {activePoint && (
              <div className="pointer-events-none mt-2 sm:mt-0 sm:absolute sm:top-2 sm:right-2 rounded-xl border border-sky-300/35 bg-slate-950/90 backdrop-blur-md px-3 py-2 text-xs shadow-lg">
                <div className="font-bold text-sky-200">{activePoint.item.date} (IST)</div>
                <div className="mt-1 grid grid-cols-3 gap-3 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Regs</span>
                    <span className="font-semibold text-white">
                      {formatNumber(activePoint.item.registrations)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Participants</span>
                    <span className="font-semibold text-emerald-300">
                      {formatNumber(activePoint.item.participants)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Revenue</span>
                    <span className="font-semibold text-violet-300">
                      {formatINR(activePoint.item.revenue)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

