// Self-check for the adaptive quality governor. Run: node scripts/verify/quality_selftest.mjs
import assert from 'node:assert/strict';
import { QualityGovernor } from '../../src/lakshya3/quality.js';

const feed = (g, ms, n) => { for (let i = 0; i < n; i++) g.sample(ms); };

// Slow device: steps reflection -> shadows -> DPR, never below minDpr.
const slow = new QualityGovernor({ maxDpr: 2, minDpr: 0.75 });
feed(slow, 40, 60 + 90);
assert.equal(slow.reflectionEvery, 2);
feed(slow, 40, 45 + 90);
assert.equal(slow.shadowEvery, 4);
feed(slow, 40, 20 * 135);
assert.equal(slow.dpr, 0.75);

// Fast device recovers back to full quality.
feed(slow, 16.7, 60 * 135 * 4);
assert.deepEqual([slow.dpr, slow.shadowEvery, slow.reflectionEvery], [2, 2, 1]);

// Borderline (between thresholds) does not oscillate.
const mid = new QualityGovernor({ maxDpr: 1, minDpr: 0.75 });
feed(mid, 19, 2000);
assert.deepEqual([mid.dpr, mid.shadowEvery, mid.reflectionEvery], [1, 2, 1]);
console.log('quality governor self-test: ok');
