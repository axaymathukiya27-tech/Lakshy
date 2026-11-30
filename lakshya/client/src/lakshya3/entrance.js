/**
 * Entrance choreography (Checkpoint D): pure timing logic, no rendering.
 *
 * A forward simulation turns the tunnel's arc length and curvature into one monotone
 * time -> distance table: speed eases in (controlled acceleration), is capped by the local radius
 * of curvature (so yaw rate stays comfortable), and brakes along a constant-deceleration curve into
 * the gateway and the arrival pose. Camera code samples s(tau); the clock can pause smoothly at the
 * hold point while Above is still being prepared.
 */

// Kept as a legacy key name only. V3.1 no longer reads or writes it: every fresh document load
// receives the full entrance, regardless of previous visits. Verification uses ?intro=full|none.
export const INTRO_KEY = 'lakshya3_intro_seen_v1';

export const EVENTS = {
  hold: 22, // m before the gateway where the camera waits (doors closed) if Above is not ready
  doorsStart: 22,
  doorsEnd: 10,
  veilStart: 13,
  veilEnd: 4,
  aboveVisible: 15,
  lightStart: 14,
  lightEnd: -2, // relative to L: negative means past the gateway
};

/** Legacy compatibility no-ops. Intro persistence was removed in V3.1. */
export function readSeen() { return false; }
export function markSeen() { /* deliberately no storage write: the entrance always plays */ }

/**
 * V3.1: 'full' on every fresh document load — normal URL, refresh, new tab or revisit.
 * 'none' is reserved for reduced motion or an explicit verification override (?intro=none).
 */
export function entranceMode({ reducedMotion, verify }) {
  if (verify) {
    const q = new URLSearchParams(window.location.search).get('intro');
    if (q === 'full' || q === 'none') return q;
  }
  if (reducedMotion) return 'none';
  return 'full';
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * @param {number} total   total distance to cover (tunnel length + arrival extension)
 * @param {(s:number)=>number} radiusAt  smoothed radius of curvature at path distance s (m)
 */
export function buildTimeline(total, radiusAt, opts = {}) {
  const { vmax = 74, accelTime = 1.0, aDec = 17, yawLimit = 1.4, vArrive = 0 } = opts;
  const dt = 1 / 240;
  const sTab = [0], vTab = [0];
  let s = 0, v = 0, tau = 0;
  while (tau < 14) {
    const d = total - s;
    if (d < 0.015) break;
    const vProfile = vmax * smooth(0, accelTime, tau);
    const vCurve = Math.max(16, yawLimit * radiusAt(s)); // keeps yaw rate under ~yawLimit rad/s
    const aEff = 7 + (aDec - 7) * smooth(10, 50, d); // gentler braking for the last metres
    const vBrake = Math.sqrt(2 * aEff * d) + vArrive;
    const target = Math.max(1.5 * Math.min(1, tau * 4), Math.min(vProfile, vCurve, vBrake));
    v += (target - v) * (1 - Math.exp(-dt / 0.24));
    s += v * dt;
    tau += dt;
    sTab.push(Math.min(s, total));
    vTab.push(v);
  }
  const T = tau;
  const at = (tab, t) => {
    const f = Math.min(tab.length - 1, Math.max(0, t / dt));
    const i = Math.floor(f);
    return tab[i] + (tab[Math.min(tab.length - 1, i + 1)] - tab[i]) * (f - i);
  };
  const sAt = (t) => (t >= T ? total : at(sTab, t));
  const vAt = (t) => (t >= T ? 0 : at(vTab, t));
  const tauAtS = (target) => {
    let lo = 0, hi = sTab.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sTab[m] < target) lo = m + 1; else hi = m; }
    return lo * dt;
  };
  return { T, total, sAt, vAt, tauAtS, peak: Math.max(...vTab), endSpeed: vTab[vTab.length - 1] };
}

/** Smoothed radius of curvature along the tunnel (m), from frame tangents. */
export function curvatureRadius(tunnel, window = 18) {
  const { frameAt, length: L } = tunnel;
  const n = Math.ceil(L);
  const R = new Float32Array(n + 1);
  const f0 = {}, f1 = {};
  for (let i = 0; i <= n; i++) {
    const a = frameAt(Math.max(0, i - 2), f0).T.clone();
    const b = frameAt(Math.min(L, i + 2), f1).T;
    const ang = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
    R[i] = ang < 1e-4 ? 1000 : Math.min(1000, 4 / ang);
  }
  const k = Math.round(window / 2);
  const out = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    let m = 1e9;
    for (let j = Math.max(0, i - k); j <= Math.min(n, i + k); j++) m = Math.min(m, R[j]);
    out[i] = m;
  }
  return (s) => out[Math.min(n, Math.max(0, Math.round(s)))];
}
