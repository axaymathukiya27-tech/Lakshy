import { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';
import gsap from 'gsap';

export function Toast({ id, message, type, onClose }) {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    // Slide in
    gsap.fromTo(
      `#toast-${id}`,
      { x: 100, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }
    );
  }, [id]);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    gsap.to(`#toast-${id}`, {
      x: 100,
      opacity: 0,
      duration: 0.3,
      ease: 'power3.in',
      onComplete: () => onClose(id)
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  const icons = {
    success: <CheckCircle className="text-green-400 shrink-0" size={20} />,
    error: <AlertCircle className="text-red-400 shrink-0" size={20} />,
    info: <Info className="text-cyan-400 shrink-0" size={20} />
  };

  const bgs = {
    success: 'bg-green-950/40 border-green-500/30',
    error: 'bg-red-950/40 border-red-500/30',
    info: 'bg-cyan-950/40 border-cyan-500/30'
  };

  return (
    <div
      id={`toast-${id}`}
      className={`flex items-center gap-3 p-4 mb-3 rounded-lg border backdrop-blur-md shadow-lg pointer-events-auto ${bgs[type || 'info']}`}
      style={{ minWidth: '300px' }}
    >
      {icons[type || 'info']}
      <p className="text-white text-sm flex-1 font-light leading-snug">{message}</p>
      <button onClick={handleClose} className="p-1 text-white/50 hover:text-white transition-colors shrink-0">
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastContainer({ toasts, removeToast }) {
  return (
    <div className="fixed top-6 right-6 z-[100] flex flex-col items-end pointer-events-none">
      {toasts.map((t) => (
        <Toast key={t.id} id={t.id} message={t.message} type={t.type} onClose={removeToast} />
      ))}
    </div>
  );
}
