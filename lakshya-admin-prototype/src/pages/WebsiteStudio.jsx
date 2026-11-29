import { useState } from 'react';
import { Eye, UploadCloud, RotateCcw, Smartphone, Tablet, Laptop, Monitor } from 'lucide-react';
import { useStore } from '../data/prototypeStore';
import { PageHeader, StatusBadge } from '../components/Primitives';

export default function WebsiteStudio() {
  const { draftCms, setDraftCms, publishedCms, publishCms, versions, restoreVersion, edition } = useStore();
  const [selectedSectionId, setSelectedSectionId] = useState('hero');
  const [world, setWorld] = useState('heritage');
  const [viewport, setViewport] = useState('desktop');

  const isDirty = JSON.stringify(draftCms) !== JSON.stringify(publishedCms);
  const selectedSection = draftCms.sections.find((s) => s.id === selectedSectionId) || draftCms.sections[0];

  const updateSection = (patch) => {
    setDraftCms((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === selectedSection.id ? { ...s, ...patch } : s)),
    }));
  };

  const vpWidth = viewport === 'mobile' ? 360 : viewport === 'tablet' ? 600 : viewport === 'laptop' ? 820 : '100%';

  return (
    <div>
      <PageHeader
        title="Website Studio"
        subtitle={`Edition ${edition} · Structured CMS & Parallel Realism Dual-World Preview (Synthetic)`}
        actions={
          <>
            <StatusBadge status={isDirty ? 'draft' : 'published'} />
            <button className="lc-btn lc-btn-primary" onClick={() => publishCms()} disabled={!isDirty}>
              <UploadCloud size={15} /> Publish Changes
            </button>
          </>
        }
      />

      <div className="lc-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'start' }}>
        {/* Left: Structured Editor */}
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Global & Section Content</div>
          <label style={{ fontSize: 12 }}>
            Festival Name
            <input className="lc-input" value={draftCms.festivalName} onChange={(e) => setDraftCms({ ...draftCms, festivalName: e.target.value })} />
          </label>
          <label style={{ fontSize: 12 }}>
            Dates & Countdown Target
            <input className="lc-input" value={draftCms.dates} onChange={(e) => setDraftCms({ ...draftCms, dates: e.target.value })} />
          </label>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Page Sections</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {draftCms.sections.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => setSelectedSectionId(sec.id)}
                  className="lc-btn"
                  style={{
                    justifyContent: 'space-between',
                    borderColor: sec.id === selectedSectionId ? 'var(--accent)' : 'var(--border)',
                    background: sec.id === selectedSectionId ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  }}
                >
                  <span>{sec.label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sec.visible ? 'Visible' : 'Hidden'}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Editing: {selectedSection.label}</div>
            <label style={{ fontSize: 12 }}>
              Heading
              <input className="lc-input" value={selectedSection.heading} onChange={(e) => updateSection({ heading: e.target.value })} />
            </label>
            <label style={{ fontSize: 12 }}>
              Primary CTA
              <input className="lc-input" value={selectedSection.cta} onChange={(e) => updateSection({ cta: e.target.value })} />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <input type="checkbox" checked={selectedSection.visible} onChange={(e) => updateSection({ visible: e.target.checked })} />
              Section Visible on Public Site
            </label>
          </div>
        </div>

        {/* Right: Parallel Realism Dual-World Live Preview */}
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`lc-btn ${world === 'heritage' ? 'lc-btn-primary' : ''}`} onClick={() => setWorld('heritage')}>
                <Eye size={14} /> Reality A: Heritage
              </button>
              <button className={`lc-btn ${world === 'modern' ? 'lc-btn-primary' : ''}`} onClick={() => setWorld('modern')}>
                <Eye size={14} /> Reality B: Modern
              </button>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {[['mobile', Smartphone], ['tablet', Tablet], ['laptop', Laptop], ['desktop', Monitor]].map(([vp, Icon]) => (
                <button key={vp} className="lc-btn" style={{ padding: '6px 8px', borderColor: viewport === vp ? 'var(--accent)' : 'var(--border)' }} onClick={() => setViewport(vp)} title={vp}>
                  <Icon size={14} />
                </button>
              ))}
            </div>
          </div>

          <div style={{
            width: vpWidth, maxWidth: '100%', margin: '0 auto', borderRadius: 8, padding: 20,
            border: '1px solid var(--border-strong)',
            background: world === 'heritage' ? '#1c1510' : '#0b1120',
            color: '#f8fafc', transition: 'all 0.2s',
          }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: world === 'heritage' ? '#f59e0b' : '#38bdf8' }}>
              Placeholder Public Scene · {world === 'heritage' ? 'Parallel Reality A (Heritage)' : 'Parallel Reality B (Modern)'}
            </div>
            <h2 style={{ margin: '8px 0 4px', fontSize: 22 }}>{draftCms.festivalName}</h2>
            <div style={{ fontSize: 13, opacity: 0.8 }}>{draftCms.dates} · {draftCms.venue}</div>
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {draftCms.sections.filter((s) => s.visible).map((s) => (
                <div key={s.id} style={{ padding: 10, borderRadius: 6, background: 'rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{s.heading}</div>
                    <div style={{ fontSize: 11, opacity: 0.7 }}>{s.label}</div>
                  </div>
                  <span style={{ fontSize: 11, padding: '4px 8px', borderRadius: 4, background: world === 'heritage' ? '#d97706' : '#0284c7' }}>{s.cta}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Version History & Rollback</div>
            {versions.map((v) => (
              <div key={v.version} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: 12, borderBottom: '1px solid var(--border)' }}>
                <span><strong>{v.version}</strong> · {v.note} ({v.publishedAt})</span>
                <button className="lc-btn" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => restoreVersion(v)}>
                  <RotateCcw size={12} /> Restore
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

