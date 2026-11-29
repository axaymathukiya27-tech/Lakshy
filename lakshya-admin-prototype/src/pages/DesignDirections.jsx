import { useState } from 'react';
import { PageHeader, StatusBadge } from '../components/Primitives';

const DIRECTIONS = [
  { id: 'A', name: 'Direction A — Editorial Precision', desc: 'Refined neutral surfaces, thin 1px borders, compact data-rich tables, restrained indigo accent.', recommended: false },
  { id: 'B', name: 'Direction B — Modern Command Centre', desc: 'Structured workspace hierarchy, high-contrast Dark Titanium & Ice tokens, clear operational analytics.', recommended: true },
  { id: 'C', name: 'Direction C — Premium Festival Operations', desc: 'Warm/cool material-inspired accents balanced with contemporary operational clarity.', recommended: false },
];

export default function DesignDirections() {
  const [selected, setSelected] = useState('B');
  return (
    <div>
      <PageHeader title="Design Direction Comparison" subtitle="Compare three original visual directions before locking the final Lakshya Control identity." />
      <div className="lc-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {DIRECTIONS.map((d) => (
          <div key={d.id} className="lc-card" style={{ borderColor: selected === d.id ? 'var(--accent)' : 'var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>{d.name}</strong>
              {d.recommended && <StatusBadge status="confirmed" />}
            </div>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{d.desc}</p>
            <button className={`lc-btn ${selected === d.id ? 'lc-btn-primary' : ''}`} onClick={() => setSelected(d.id)}>
              {selected === d.id ? 'Selected Provisional Direction' : 'Preview Direction'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

