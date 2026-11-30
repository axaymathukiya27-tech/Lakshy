// Device tiering (initial guess, decides which asset set to download) and a runtime governor
// that adapts render cost to the frame time actually measured on this device.

const TIERS = {
  hi: { name: 'hi', tex: 'hi', shadowMap: 2048, reflection: 512, maxDpr: 2, fern: true, cliffsCritical: true, tunnelDetail: true, tunnelStoneMap: 256, tunnelMetalMap: 128, tunnelRibSegments: 32 },
  lo: { name: 'lo', tex: 'lo', shadowMap: 1024, reflection: 384, maxDpr: 1.5, fern: false, cliffsCritical: false, tunnelDetail: false, tunnelStoneMap: 128, tunnelMetalMap: 64, tunnelRibSegments: 20 },
};

export function detectTier() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 8;
  const lo = Math.min(w, h) < 520 || mem <= 4 || cores <= 4 || (coarse && Math.max(w, h) < 1200);
  return TIERS[lo ? 'lo' : 'hi'];
}

/**
 * Steps quality down when the median frame time stays above budget and back up when there is
 * sustained headroom. Levels, cheapest change first:
 *   reflection refresh every 2nd frame -> shadow refresh every 4th frame -> lower DPR in 0.25 steps.
 */
export class QualityGovernor {
  constructor({ maxDpr, minDpr, onChange }) {
    this.maxDpr = maxDpr;
    this.minDpr = minDpr;
    this.dpr = maxDpr;
    this.reflectionEvery = 1;
    this.shadowEvery = 2;
    this.onChange = onChange;
    this.samples = new Float32Array(90);
    this.n = 0;
    this.fastWindows = 0;
    this.cooldown = 60; // ignore the first second after start / after each change
  }

  sample(frameMs) {
    if (this.cooldown > 0) {
      this.cooldown -= 1;
      return;
    }
    this.samples[this.n++] = frameMs;
    if (this.n < this.samples.length) return;
    this.n = 0;
    const sorted = Array.from(this.samples).sort((a, b) => a - b);
    const median = sorted[45];
    const p90 = sorted[81];
    if (median > 21) {
      this.fastWindows = 0;
      this.stepDown();
    } else if (p90 < 17.6) {
      this.fastWindows += 1;
      if (this.fastWindows >= 4) {
        this.fastWindows = 0;
        this.stepUp();
      }
    } else {
      this.fastWindows = 0;
    }
  }

  stepDown() {
    if (this.reflectionEvery === 1) this.reflectionEvery = 2;
    else if (this.shadowEvery < 4) this.shadowEvery = 4;
    else if (this.dpr > this.minDpr) this.dpr = Math.max(this.minDpr, +(this.dpr - 0.25).toFixed(2));
    else return;
    this.changed();
  }

  stepUp() {
    if (this.dpr < this.maxDpr) this.dpr = Math.min(this.maxDpr, +(this.dpr + 0.25).toFixed(2));
    else if (this.shadowEvery > 2) this.shadowEvery = 2;
    else if (this.reflectionEvery > 1) this.reflectionEvery = 1;
    else return;
    this.changed();
  }

  changed() {
    this.cooldown = 45;
    this.onChange?.(this);
  }
}
