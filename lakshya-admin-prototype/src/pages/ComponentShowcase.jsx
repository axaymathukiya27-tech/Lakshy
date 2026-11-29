import { useState } from 'react';
import { PageHeader, StatusBadge } from '../components/Primitives';
import { useStore } from '../data/prototypeStore';

export default function ComponentShowcase() {
  const { notify } = useStore();
  const [text, setText] = useState('Lakshya 2026');
  const [checked, setChecked] = useState(true);

  return (
    <div>
      <PageHeader title="Design System Component Showcase" subtitle="Interactive primitives using Dark Titanium & Ice CSS design tokens." />
      <div className="lc-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong>Buttons & Status Badges</strong>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="lc-btn lc-btn-primary" onClick={() => notify('Primary action triggered', 'success')}>Primary</button>
            <button className="lc-btn" onClick={() => notify('Secondary action triggered', 'info')}>Secondary</button>
            <button className="lc-btn lc-btn-danger" onClick={() => notify('Danger action triggered', 'warning')}>Danger</button>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <StatusBadge status="confirmed" />
            <StatusBadge status="pending" />
            <StatusBadge status="cancelled" />
            <StatusBadge status="draft" />
          </div>
        </div>
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong>Form Controls</strong>
          <input className="lc-input" value={text} onChange={(e) => setText(e.target.value)} aria-label="Sample input" />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            Registration Open ({checked ? 'Enabled' : 'Disabled'})
          </label>
        </div>
      </div>
    </div>
  );
}

