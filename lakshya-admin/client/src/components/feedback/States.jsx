import { Component } from 'react';
import { HiOutlineExclamationCircle, HiOutlineInbox, HiOutlineRefresh } from 'react-icons/hi';

export function LoadingState({ label = 'Loading...', fullScreen = false }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${fullScreen ? 'min-h-[60vh]' : 'py-12'}`}>
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-400/30 border-t-sky-300" />
      <p className="text-xs font-medium text-sky-100/75 tracking-wide">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = HiOutlineInbox, title = 'No records found', description, action }) {
  return (
    <div className="ti-glass-data p-8 text-center flex flex-col items-center justify-center gap-2.5">
      <div className="h-11 w-11 rounded-xl border border-sky-300/20 bg-sky-400/10 flex items-center justify-center text-sky-300">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {description && <p className="text-xs text-slate-400 max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="ti-glass-data p-6 border-rose-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <HiOutlineExclamationCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-rose-200">{title}</h3>
          {message && <p className="text-xs text-rose-200/80 mt-0.5">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary shrink-0">
          <HiOutlineRefresh className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  );
}

export function InlineAlert({ tone = 'info', title, children }) {
  const styles =
    tone === 'danger'
      ? 'border-rose-400/35 bg-rose-500/10 text-rose-200'
      : tone === 'warning'
      ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
      : tone === 'success'
      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
      : 'border-sky-400/35 bg-sky-500/10 text-sky-100';
  return (
    <div className={`rounded-xl border px-4 py-3 text-xs ${styles}`}>
      {title && <strong className="block font-semibold mb-0.5">{title}</strong>}
      <div>{children}</div>
    </div>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title="Workspace failed to render"
          message={this.state.message}
          onRetry={() => window.location.reload()}
        />
      );
    }
    return this.props.children;
  }
}

