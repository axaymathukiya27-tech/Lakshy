export function StatusBadge({ status }) {
  const map = {
    confirmed: { bg: 'var(--success-soft)', color: 'var(--success)' },
    published: { bg: 'var(--success-soft)', color: 'var(--success)' },
    public: { bg: 'var(--success-soft)', color: 'var(--success)' },
    pending: { bg: 'var(--warning-soft)', color: 'var(--warning)' },
    draft: { bg: 'var(--warning-soft)', color: 'var(--warning)' },
    cancelled: { bg: 'var(--danger-soft)', color: 'var(--danger)' },
    private: { bg: 'var(--danger-soft)', color: 'var(--danger)' },
  };
  const style = map[status] || { bg: 'var(--bg-subtle)', color: 'var(--text-secondary)' };
  return <span className="lc-badge" style={{ background: style.bg, color: style.color }}>{status}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</h1>
        {subtitle && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, meta }) {
  return (
    <div className="lc-card">
      <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, letterSpacing: '-0.02em' }}>{value}</div>
      {meta && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{meta}</div>}
    </div>
  );
}

