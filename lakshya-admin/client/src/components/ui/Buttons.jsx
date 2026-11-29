export function PrimaryButton({ children, loading = false, disabled = false, className = '', type = 'button', ...props }) {
  return (
    <button type={type} disabled={disabled || loading} className={`btn-primary ${className}`} {...props}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ children, loading = false, disabled = false, className = '', type = 'button', ...props }) {
  return (
    <button type={type} disabled={disabled || loading} className={`btn-secondary ${className}`} {...props}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />}
      {children}
    </button>
  );
}

export function DestructiveButton({ children, loading = false, disabled = false, className = '', type = 'button', ...props }) {
  return (
    <button type={type} disabled={disabled || loading} className={`btn-danger ${className}`} {...props}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-rose-200 border-t-transparent" />}
      {children}
    </button>
  );
}

export function GhostButton({ children, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-sky-200/80 hover:bg-sky-400/10 hover:text-white transition-colors ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({ children, label, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sky-300/25 bg-slate-900/75 text-sky-100 hover:border-sky-300/50 hover:text-white transition-colors ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonGroup({ children, className = '' }) {
  return <div className={`inline-flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}

