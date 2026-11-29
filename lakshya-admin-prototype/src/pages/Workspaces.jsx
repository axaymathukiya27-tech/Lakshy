import { useState } from 'react';
import { useStore } from '../data/prototypeStore';
import { PageHeader, StatCard, StatusBadge } from '../components/Primitives';

export function CommandCentre({ onNavigate }) {
  const { edition, events, participants, draftCms, publishedCms } = useStore();
  const isDirty = JSON.stringify(draftCms) !== JSON.stringify(publishedCms);

  return (
    <div>
      <PageHeader
        title="Command Centre"
        subtitle={`Prism OS · Lakshya ${edition} Spatial Operations (Synthetic)`}
        actions={
          <>
            <button className="lc-btn" onClick={() => onNavigate('studio')}>Open Website Studio</button>
            <button className="lc-btn lc-btn-primary" onClick={() => onNavigate('events')}>Manage Events</button>
          </>
        }
      />
      <div className="bento-grid">
        {/* Bento 1: Festival Overview Hero */}
        <div className="prism-glass-panel bento-5" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="lc-badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>Edition {edition}</span>
            <StatusBadge status={isDirty ? 'draft' : 'published'} />
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>{publishedCms.festivalName}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{publishedCms.dates} · {publishedCms.venue}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="lc-btn lc-btn-primary" onClick={() => onNavigate('studio')}>Edit Website</button>
            <button className="lc-btn" onClick={() => onNavigate('operations')}>Attendance</button>
          </div>
        </div>

        {/* Bento 2: Registration Intelligence */}
        <div className="prism-glass-panel bento-4">
          <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Registration Intelligence</div>
          <div className="tabular" style={{ fontSize: 28, fontWeight: 600, marginTop: 4 }}>{participants.length} <span style={{ fontSize: 12, color: 'var(--emerald)' }}>+18%</span></div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 48, marginTop: 12 }}>
            {[35, 52, 48, 70, 64, 88, 95].map((h, i) => (
              <div key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 6, background: 'var(--accent)', opacity: 0.35 + i * 0.1 }} />
            ))}
          </div>
        </div>

        {/* Bento 3: Financial Overview */}
        <div className="prism-glass-panel bento-3">
          <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Revenue (Synthetic)</div>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 600, marginTop: 4 }}>₹{participants.reduce((s, p) => s + (p.status === 'confirmed' ? p.amount : 0), 0)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
            Confirmed: {participants.filter((p) => p.status === 'confirmed').length} · Pending: {participants.filter((p) => p.status === 'pending').length}
          </div>
        </div>

        {/* Bento 4: Event Capacity Utilization */}
        <div className="prism-glass-data bento-7">
          <strong style={{ fontSize: 14 }}>Event Performance & Capacity</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            {events.map((e) => {
              const pct = Math.round((e.registered / e.capacity) * 100);
              return (
                <div key={e.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span><strong>{e.title}</strong> ({e.category})</span>
                    <span>{e.registered}/{e.capacity} ({pct}%)</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)', borderRadius: 999 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bento 5: Recent Activity */}
        <div className="prism-glass-data bento-5">
          <strong style={{ fontSize: 14 }}>Recent Registrations</strong>
          <div className="lc-table-wrap" style={{ marginTop: 10 }}>
            <table className="lc-table">
              <thead><tr><th>ID</th><th>Participant</th><th>Status</th></tr></thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.id}><td>{p.id}</td><td>{p.name}</td><td><StatusBadge status={p.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FestivalManager() {
  const { events, setEvents, notify } = useStore();
  const [search, setSearch] = useState('');
  const filtered = events.filter((e) => e.title.toLowerCase().includes(search.toLowerCase()));

  const toggleOpen = (id) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, open: !e.open } : e)));
    notify('Event registration window toggled (synthetic)', 'info');
  };

  return (
    <div>
      <PageHeader title="Festival Manager" subtitle="Events, categories, schedules, pricing & capacity (Synthetic)" />
      <div className="lc-card">
        <input className="lc-input" placeholder="Search events..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 320, marginBottom: 12 }} />
        <div className="lc-table-wrap">
          <table className="lc-table">
            <thead><tr><th>Event</th><th>Category</th><th>Mode</th><th>Fee</th><th>Capacity</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.title}</strong></td><td>{e.category}</td><td>{e.mode}</td>
                  <td>{e.fee === 0 ? 'Free' : `₹${e.fee}`}</td>
                  <td>{e.registered}/{e.capacity}</td>
                  <td><StatusBadge status={e.status} /></td>
                  <td><button className="lc-btn" onClick={() => toggleOpen(e.id)}>{e.open ? 'Close Reg' : 'Open Reg'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ParticipantCentre() {
  const { participants, cancelRegistration, role } = useStore();
  const [query, setQuery] = useState('');
  const filtered = participants.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()) || p.id.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <PageHeader title="Participant Centre" subtitle="Registrations, teams & authorized cancellation (Synthetic)" />
      <div className="lc-card">
        <input className="lc-input" placeholder="Search by name or ID..." value={query} onChange={(e) => setQuery(e.target.value)} style={{ maxWidth: 320, marginBottom: 12 }} />
        <div className="lc-table-wrap">
          <table className="lc-table">
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Event</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td><td>{p.name}</td><td>{p.email}</td><td>{p.event}</td><td>₹{p.amount}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>
                    {role === 'superadmin' && p.status !== 'cancelled' && (
                      <button className="lc-btn lc-btn-danger" onClick={() => cancelRegistration(p.id)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SimpleWorkspace({ title, subtitle, items }) {
  const { notify } = useStore();
  return (
    <div>
      <PageHeader title={title} subtitle={`${subtitle} (Synthetic Prototype)`} actions={<button className="lc-btn lc-btn-primary" onClick={() => notify(`${title} action simulated`, 'info')}>Simulate Action</button>} />
      <div className="lc-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        {items.map((item) => (
          <div key={item.title} className="lc-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>{item.title}</strong>
              {item.status && <StatusBadge status={item.status} />}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

