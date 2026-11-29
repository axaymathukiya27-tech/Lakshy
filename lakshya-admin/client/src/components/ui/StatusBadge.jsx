const TONE_MAP = {
  confirmed: 'badge-green',
  success: 'badge-green',
  valid: 'badge-green',
  active: 'badge-green',
  completed: 'badge-green',
  published: 'badge-green',
  present: 'badge-green',
  verified: 'badge-green',
  pending: 'badge-yellow',
  processing: 'badge-yellow',
  queued: 'badge-yellow',
  draft: 'badge-yellow',
  used: 'badge-blue',
  info: 'badge-blue',
  cancelled: 'badge-red',
  failed: 'badge-red',
  rejected: 'badge-red',
  inactive: 'badge-red',
  blocked: 'badge-red',
};

export function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toLowerCase();
  const tone = TONE_MAP[key] || 'badge-blue';
  return (
    <span className={`badge ${tone} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current mr-1.5 opacity-85" />
      {label || status || 'unknown'}
    </span>
  );
}

export default StatusBadge;

