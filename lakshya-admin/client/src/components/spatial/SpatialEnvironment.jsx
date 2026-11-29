export default function SpatialEnvironment({ variant = 'command' }) {
  const safeVariant = ['command', 'management', 'editor', 'auth'].includes(variant)
    ? variant
    : 'command';

  return (
    <div
      className={`ti-environment ti-env-variant-${safeVariant}`}
      data-env-variant={safeVariant}
      aria-hidden="true"
    >
      <div className="ti-env-backdrop" />
      <div className="ti-env-arch ti-env-arch-left" />

      <div className="ti-env-orbit-wrap">
        <svg className="ti-env-orbit-svg" viewBox="0 0 640 640" fill="none">
          <defs>
            <linearGradient id="tiOrbitRim" x1="110" y1="80" x2="540" y2="540" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e8f5ff" stopOpacity="0.68" />
              <stop offset="30%" stopColor="#83d8ff" stopOpacity="0.38" />
              <stop offset="68%" stopColor="#37b9f4" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#07121c" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="tiOrbitInner" x1="130" y1="95" x2="500" y2="510" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.30" />
              <stop offset="45%" stopColor="#83d8ff" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#07121c" stopOpacity="0" />
            </linearGradient>
            <filter id="tiOrbitGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle cx="320" cy="320" r="238" stroke="url(#tiOrbitRim)" strokeWidth="2.4" filter="url(#tiOrbitGlow)" />
          <circle cx="320" cy="320" r="232" stroke="url(#tiOrbitInner)" strokeWidth="1" />
        </svg>
      </div>

      <div className="ti-env-arch ti-env-arch-right" />
      <div className="ti-env-arch ti-env-arch-front" />
      <div className="ti-env-horizon" />
    </div>
  );
}
