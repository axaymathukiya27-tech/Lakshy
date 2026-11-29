export default function SpatialEnvironment() {
  return (
    <div className="environment" aria-hidden="true">
      <div className="env-backdrop" />
      <div className="env-arch env-arch-left" />

      {/* Refined dimensional orbital ring partially occluded by foreground architectural planes */}
      <div className="env-orbit-wrap">
        <svg className="env-orbit-svg" viewBox="0 0 640 640" fill="none">
          <defs>
            <linearGradient id="orbitRim" x1="110" y1="80" x2="540" y2="540" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e8f5ff" stopOpacity="0.58" />
              <stop offset="28%" stopColor="#8ed8ff" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#52b8f5" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#0b1320" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="orbitInner" x1="130" y1="95" x2="500" y2="510" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
              <stop offset="42%" stopColor="#7ccfff" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#080d16" stopOpacity="0" />
            </linearGradient>
            <filter id="orbitGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx="320"
            cy="320"
            r="238"
            stroke="url(#orbitRim)"
            strokeWidth="2.2"
            filter="url(#orbitGlow)"
          />
          <circle
            cx="320"
            cy="320"
            r="232"
            stroke="url(#orbitInner)"
            strokeWidth="0.9"
          />
        </svg>
        <div className="env-orbit-reflection" />
      </div>

      <div className="env-arch env-arch-right" />
      <div className="env-arch env-arch-front" />
      <div className="env-horizon" />
    </div>
  );
}
