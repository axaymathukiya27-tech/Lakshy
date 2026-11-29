import { useEffect } from 'react';
import { HiOutlineX } from 'react-icons/hi';

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title || 'Dialog'} onClick={onClose}>
      <div className={`ti-glass-dialog w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-sky-300/15">
          <div>
            {title && <h2 className="text-base font-bold text-white">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
            <HiOutlineX className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto custom-scrollbar flex-1">{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-sky-300/15 flex items-center justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmationDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', loading = false, destructive = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="button" className={destructive ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-sky-100/90 leading-relaxed">{message}</p>
    </Modal>
  );
}

export function DestructiveConfirmation(props) {
  return <ConfirmationDialog {...props} destructive />;
}

export function Drawer({ open, onClose, title, children, side = 'right' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex justify-end" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className={`ti-glass-drawer h-full w-full max-w-md flex flex-col overflow-hidden ${side === 'left' ? 'mr-auto' : 'ml-auto'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-300/15">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close drawer" className="p-1.5 rounded-lg text-slate-400 hover:text-white">
            <HiOutlineX className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto custom-scrollbar flex-1">{children}</div>
      </div>
    </div>
  );
}

export function MobileSheet({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="ti-glass-drawer w-full rounded-t-2xl max-h-[82vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-300/15">
          <h2 className="text-sm font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close sheet" className="p-1.5 rounded-lg text-slate-400 hover:text-white">
            <HiOutlineX className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto custom-scrollbar">{children}</div>
      </div>
    </div>
  );
}

