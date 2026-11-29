import { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard, Globe, Calendar, Users, CreditCard, QrCode, Image, Mail, BarChart3, Shield,
  Palette, Layers, Search, Bell, PanelLeftOpen, PanelLeftClose
} from 'lucide-react';
import { StoreProvider, useStore } from './data/prototypeStore';
import SpatialEnvironment from './components/spatial/SpatialEnvironment';
import CommandCentre from './pages/command-centre/CommandCentre';
import WebsiteStudio from './pages/WebsiteStudio';
import DesignDirections from './pages/DesignDirections';
import ComponentShowcase from './pages/ComponentShowcase';
import { FestivalManager, ParticipantCentre, SimpleWorkspace } from './pages/Workspaces';

const NAV_ITEMS = [
  { id: 'command', label: 'Command Centre', icon: LayoutDashboard, group: 'core', roles: ['superadmin', 'coordinator', 'content_editor'] },
  { id: 'events', label: 'Festival Manager', icon: Calendar, group: 'core', roles: ['superadmin', 'coordinator'] },
  { id: 'participants', label: 'Participant Centre', icon: Users, group: 'core', roles: ['superadmin', 'coordinator'] },
  { id: 'operations', label: 'Operations Centre', icon: QrCode, group: 'core', roles: ['superadmin', 'coordinator'] },
  { id: 'finance', label: 'Finance Centre', icon: CreditCard, group: 'core', roles: ['superadmin'] },
  { id: 'studio', label: 'Website Studio', icon: Globe, group: 'studio', roles: ['superadmin', 'content_editor'] },
  { id: 'media', label: 'Media Library', icon: Image, group: 'studio', roles: ['superadmin', 'content_editor'] },
  { id: 'comms', label: 'Communications', icon: Mail, group: 'studio', roles: ['superadmin'] },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'system', roles: ['superadmin'] },
  { id: 'admin', label: 'Administration', icon: Shield, group: 'system', roles: ['superadmin'] },
  { id: 'directions', label: 'Design Directions', icon: Palette, group: 'system', roles: ['superadmin', 'coordinator', 'content_editor'] },
  { id: 'components', label: 'Component Showcase', icon: Layers, group: 'system', roles: ['superadmin', 'coordinator', 'content_editor'] },
];

function Shell() {
  const { edition, setEdition, role, setRole, media, toasts, notify } = useStore();
  const [active, setActive] = useState('command');
  const [dockExpanded, setDockExpanded] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const dialogRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (cmdOpen && !dialog.open) {
      dialog.showModal();
    } else if (!cmdOpen && dialog.open) {
      dialog.close();
    }
  }, [cmdOpen]);

  const visibleNav = NAV_ITEMS.filter((n) => n.roles.includes(role));
  const filteredNav = visibleNav.filter((n) =>
    n.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const renderPage = () => {
    switch (active) {
      case 'command': return <CommandCentre onNavigate={setActive} />;
      case 'studio': return <WebsiteStudio />;
      case 'events': return <FestivalManager />;
      case 'participants': return <ParticipantCentre />;
      case 'finance': return <SimpleWorkspace title="Finance Centre" subtitle="Orders, Razorpay reconciliation & refunds" items={[{ title: 'Razorpay Orders', desc: '4 synthetic orders · 100% reconciled', status: 'confirmed' }, { title: 'Pending Refunds', desc: '0 active refund requests', status: 'published' }]} />;
      case 'operations': return <SimpleWorkspace title="Operations Centre" subtitle="Attendance, QR check-in, certificates & hackathon imports" items={[{ title: 'QR Check-in Scanner', desc: 'Event-scoped coordinator scanner ready', status: 'published' }, { title: 'Certificate Generator', desc: 'Batch PDF + SHA-256 verification', status: 'confirmed' }]} />;
      case 'media': return <SimpleWorkspace title="Media Library" subtitle="Centralized public & private asset manager" items={media.map((m) => ({ title: m.name, desc: `${m.folder} · ${m.size} · ${m.usedIn}`, status: m.visibility }))} />;
      case 'comms': return <SimpleWorkspace title="Communications" subtitle="Announcements, email templates & audience targeting" items={[{ title: 'Bulk Email Worker', desc: 'Resend batch queue ready (simulated)', status: 'published' }, { title: 'Portal Announcements', desc: 'No active banner', status: 'draft' }]} />;
      case 'analytics': return <SimpleWorkspace title="Analytics" subtitle="Registration trends, revenue & edition comparison" items={[{ title: 'Edition 2026 vs 2025', desc: '+18% synthetic registration velocity', status: 'confirmed' }, { title: 'Top Category', desc: 'Software & Robotics (68%)', status: 'published' }]} />;
      case 'admin': return <SimpleWorkspace title="Administration" subtitle="Users, RBAC permission matrix & audit logs" items={[{ title: 'Role Matrix', desc: 'Superadmin, Coordinator (event-scoped), Content Editor', status: 'confirmed' }, { title: 'Audit Logs', desc: 'Sensitive fields redacted', status: 'published' }]} />;
      case 'directions': return <DesignDirections />;
      case 'components': return <ComponentShowcase />;
      default: return <CommandCentre onNavigate={setActive} />;
    }
  };

  return (
    <>
      <SpatialEnvironment />
      <div className="shell">
        <header className="top glass">
          <div className="brand" onClick={() => setActive('command')}>
            <img src="/assets/lakshyalogo.ico" alt="Lakshya Logo" className="brand-logo" />
            <div className="brand-copy">
              <span>LAKSHYA</span>
              <span>CONTROL OS</span>
            </div>
          </div>

          <span className="top-sep" aria-hidden="true" />

          <button
            type="button"
            className="search"
            onClick={() => setCmdOpen(true)}
            aria-label="Open command search"
          >
            <Search size={14} style={{ color: '#8cd8fc', flexShrink: 0 }} />
            <span>Search commands, events, teams, website blocks...</span>
            <kbd className="kbd">Ctrl+K</kbd>
          </button>

          <span className="top-sep" aria-hidden="true" />

          <div className="top-actions">
            <select
              className="chip"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              aria-label="Edition"
            >
              <option value="2026">Lakshya 2026</option>
              <option value="2027">Lakshya 2027 (Draft)</option>
            </select>
            <select
              className="chip"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              aria-label="Role"
            >
              <option value="superadmin">Superadmin</option>
              <option value="coordinator">Coordinator</option>
              <option value="content_editor">Content Editor</option>
            </select>
            <button
              type="button"
              className="icon-btn"
              onClick={() => notify('All systems nominal · 0 unresolved alerts')}
              aria-label="Notifications"
            >
              <Bell size={15} />
            </button>
            <div className="avatar" title={`Signed in as ${role}`}>
              <span>LK</span>
            </div>
          </div>
        </header>

        <nav className={`dock glass ${dockExpanded ? 'expanded' : ''}`} aria-label="Workspace navigation">
          <div className="dock-backing" aria-hidden="true" />
          <button
            type="button"
            className="dock-item dock-toggle"
            onClick={() => setDockExpanded((v) => !v)}
            aria-label={dockExpanded ? 'Collapse navigation' : 'Expand navigation'}
          >
            {dockExpanded ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
            {dockExpanded && <span className="dock-label">Collapse</span>}
          </button>
          <div className="dock-sep" aria-hidden="true" />
          {visibleNav.map((item, idx) => {
            const Icon = item.icon;
            const isAct = active === item.id;
            const prevGroup = idx > 0 ? visibleNav[idx - 1].group : item.group;
            return (
              <div key={item.id}>
                {idx > 0 && item.group !== prevGroup && <div className="dock-sep" aria-hidden="true" />}
                <button
                  type="button"
                  className={`dock-item ${isAct ? 'active' : ''}`}
                  onClick={() => setActive(item.id)}
                  aria-label={item.label}
                  aria-current={isAct ? 'page' : undefined}
                >
                  <Icon size={17} style={{ flexShrink: 0 }} />
                  {dockExpanded && <span className="dock-label">{item.label}</span>}
                </button>
              </div>
            );
          })}
        </nav>

        <main className="main">
          {renderPage()}
        </main>
      </div>

      <dialog
        id="commandDialog"
        ref={dialogRef}
        className="glass"
        onClose={() => setCmdOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setCmdOpen(false);
        }}
      >
        <div className="dialog-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <strong style={{ fontSize: 14 }}>Command Palette</strong>
            <button type="button" className="control" style={{ height: 28, padding: '0 10px' }} onClick={() => setCmdOpen(false)}>Esc</button>
          </div>
          <input
            className="lc-input"
            placeholder="Jump to workspace..."
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            autoFocus
            style={{ marginBottom: 12 }}
          />
          <div style={{ display: 'grid', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
            {filteredNav.map((n) => {
              const Icon = n.icon;
              return (
                <button
                  key={n.id}
                  type="button"
                  className="control"
                  style={{ justifyContent: 'flex-start', width: '100%' }}
                  onClick={() => { setActive(n.id); setCmdOpen(false); setCmdQuery(''); }}
                >
                  <Icon size={15} />
                  <span>{n.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </dialog>

      <div style={{ position: 'fixed', bottom: 20, right: 20, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 60 }}>
        {toasts.map((t) => (
          <div key={t.id} className="glass" style={{ padding: '10px 16px', fontSize: 12 }}>
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
