import { useState } from 'react';
import { Users } from 'lucide-react';
import { useStore } from '../../data/prototypeStore';

export default function RegistrationAreaChart() {
  const { events } = useStore();
  const [range, setRange] = useState(7);
  const [hoverIdx, setHoverIdx] = useState(null);

  const editionTotal = events.reduce((sum, e) => sum + e.registered, 0);
  const series7D = [7, 13, 9, 15, 17, 20, 24]; // sums to 105 (last 7 days of editionTotal)
  const scale = editionTotal / 213;
  const series30D = [18, 26, 31, 34, 36, 33, Math.max(10, editionTotal - Math.round(178 * scale))];

  const sets = {
    7: {
      data: series7D,
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      prior: 85,
      scopeLabel: 'Last 7 days (of edition total)',
    },
    30: {
      data: series30D,
      labels: ['1–4', '5–8', '9–12', '13–16', '17–20', '21–25', '26–30'],
      prior: 180,
      scopeLabel: '30D cumulative across active events',
    },
  };

  const { data, labels, prior, scopeLabel } = sets[range];
  const total = data.reduce((a, b) => a + b, 0);
  const gain = ((total / prior - 1) * 100).toFixed(1);
  const max = Math.max(...data, 1);
  const pts = data.map((n, i) => [24 + i * 63, 84 - n * (64 / max)]);

  let path = `M${pts[0].join(',')}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const mid = (a[0] + b[0]) / 2;
    path += ` C${mid},${a[1]} ${mid},${b[1]} ${b[0]},${b[1]}`;
  }

  return (
    <article className="glass glass-analytics panel">
      <div className="panel-head">
        <h2 className="panel-title"><Users size={16} style={{ color: '#9be4ff' }} />Registration intelligence</h2>
        <div className="seg" aria-label="Chart date range">
          <button type="button" className={range === 7 ? 'active' : ''} onClick={() => setRange(7)}>7D</button>
          <button type="button" className={range === 30 ? 'active' : ''} onClick={() => setRange(30)}>30D</button>
        </div>
      </div>
      <div className="value-row">
        <span className="value">{total}</span>
        <span className="gain">▲ {gain}% vs prior</span>
        <span className="muted" style={{ fontSize: 11 }}>{scopeLabel}</span>
      </div>
      <svg className="chart" viewBox="0 0 430 112" role="img" aria-label="Synthetic registration trend">
        <defs>
          <linearGradient id="area" x2="0" y2="1">
            <stop stopColor="#69dcff" stopOpacity=".50" />
            <stop offset="1" stopColor="#69dcff" stopOpacity="0" />
          </linearGradient>
          <filter id="lineglow"><feGaussianBlur stdDeviation="2.2" /></filter>
        </defs>
        {[20, 42, 64, 86].map((y) => (
          <path key={y} d={`M24 ${y}H402`} stroke="#9cd8f6" strokeDasharray="3 4" opacity=".14" />
        ))}
        <path d={`${path} L402 86 H24Z`} fill="url(#area)" />
        <path d={path} fill="none" stroke="#4ccdf8" strokeWidth="4.5" opacity=".65" filter="url(#lineglow)" />
        <path d={path} fill="none" stroke="#bceeff" strokeWidth="2.2" />
        {pts.map((p, i) => {
          const isHover = hoverIdx === i;
          return (
            <g
              key={i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              {isHover && <circle cx={p[0]} cy={p[1]} r="8" fill="#7ce2ff" opacity=".25" />}
              <circle
                cx={p[0]}
                cy={p[1]}
                r={isHover ? '4.5' : '3.2'}
                fill="#c2f4ff"
                stroke="#0a1f30"
                strokeWidth="1.2"
              />
              <text x={p[0]} y="104" textAnchor="middle" fontSize="9.5" fill={isHover ? '#eaf6ff' : '#9eb9cb'}>
                {labels[i]}
              </text>
              {isHover && (
                <g transform={`translate(${Math.min(340, Math.max(24, p[0] - 32))}, ${Math.max(4, p[1] - 26)})`}>
                  <rect width="64" height="19" rx="5" fill="#0d2233" stroke="#8ad8fc" strokeOpacity=".5" />
                  <text x="32" y="13" textAnchor="middle" fontSize="9.5" fill="#eaf6ff" fontWeight="600">
                    {labels[i]}: {data[i]}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </article>
  );
}
