const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numFormatter = new Intl.NumberFormat('en-IN');

export function formatINR(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '₹0';
  return inrFormatter.format(num);
}

export function formatNumber(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '0';
  return numFormatter.format(num);
}

export function formatDelta(deltaPct, deltaStatus) {
  if (deltaPct === null || deltaPct === undefined) {
    if (deltaStatus === 'new') {
      return { label: 'New', tone: 'info' };
    }
    return { label: '0%', tone: 'neutral' };
  }
  const sign = deltaPct > 0 ? '+' : '';
  return {
    label: `${sign}${deltaPct}%`,
    tone: deltaPct > 0 ? 'positive' : deltaPct < 0 ? 'negative' : 'neutral',
  };
}

export function formatShortDate(dayStr) {
  if (!dayStr) return '';
  const parts = String(dayStr).split('-');
  if (parts.length !== 3) return dayStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] || parts[1]}`;
}

export function formatIstTimestamp(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

