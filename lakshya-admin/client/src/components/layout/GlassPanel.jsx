const VARIANT_CLASS = {
  primary: 'ti-glass-primary',
  analytics: 'ti-glass-analytics',
  data: 'ti-glass-data',
  top: 'ti-glass-top',
  dock: 'ti-glass-dock',
  dialog: 'ti-glass-dialog',
  drawer: 'ti-glass-drawer',
};

export function GlassPanel({ variant = 'primary', className = '', children, ...props }) {
  const cls = VARIANT_CLASS[variant] || VARIANT_CLASS.primary;
  return (
    <div className={`${cls} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function SectionPanel({ title, subtitle, actions, variant = 'data', className = '', children }) {
  return (
    <GlassPanel variant={variant} className={`p-5 ${className}`}>
      {(title || subtitle || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            {title && <h2 className="text-sm font-bold tracking-wide text-white uppercase">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </GlassPanel>
  );
}

export function ContentContainer({ className = '', children }) {
  return <div className={`w-full max-w-7xl mx-auto space-y-5 ${className}`}>{children}</div>;
}

export function ResponsiveGrid({ cols = 3, className = '', children }) {
  const colClass =
    cols === 4
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      : cols === 2
      ? 'grid-cols-1 lg:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';
  return <div className={`grid gap-4 ${colClass} ${className}`}>{children}</div>;
}

export function SectionDivider({ className = '' }) {
  return <div className={`h-px bg-gradient-to-r from-transparent via-sky-300/20 to-transparent ${className}`} />;
}

