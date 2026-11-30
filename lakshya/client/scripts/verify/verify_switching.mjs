// Lakshya 3.0 reality-switching verification (Checkpoint C). Works on normal production builds:
// it drives the real Above/Below buttons and reads only DOM state (main[data-l3-state],
// main[data-l3-reality]) plus an injected frame/draw-call recorder.
//
// Usage (from client/, preview on 4173): node scripts/verify/verify_switching.mjs [--url ...] [--w 1920 --h 1080 --dpr 1] [--out <dir>] [--cycles 10]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]);
  return acc;
}, []));
const CLIENT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = (args.url || 'http://localhost:4173').replace(/\/$/, '');
const W = +(args.w || 1920), H = +(args.h || 1080), DPR = +(args.dpr || 1), CYCLES = +(args.cycles || 10);
const OUT = path.resolve(args.out || path.join(CLIENT, 'verification-runs', `switching-${W}x${H}-${new Date().toISOString().replace(/[:.]/g, '-')}`));
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const RECORDER = `(() => {
  const R = window.__REC__ = { frames: [], draws: [], tris: [], long: [], cur: { d: 0, t: 0 }, on: false };
  const tri = (m, c, n) => (m === 4 ? c / 3 : m === 5 ? c - 2 : 0) * (n || 1);
  for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype]) {
    if (!P) continue;
    const h = (name, f) => { const o = P[name]; P[name] = function (...a) { R.cur.d++; R.cur.t += f(a); return o.apply(this, a); }; };
    h('drawArrays', (a) => tri(a[0], a[2])); h('drawElements', (a) => tri(a[0], a[1]));
    h('drawArraysInstanced', (a) => tri(a[0], a[2], a[3])); h('drawElementsInstanced', (a) => tri(a[0], a[1], a[4]));
  }
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => R.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); } catch {}
  let last = 0;
  const tick = (t) => { if (R.on && last) { R.frames.push(+(t - last).toFixed(2)); R.draws.push(R.cur.d); R.tris.push(R.cur.t); } last = t; R.cur = { d: 0, t: 0 }; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya3-sw-'));
const chrome = spawn(args.chrome || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, `--window-size=${W},${H}`, '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let port;
for (let i = 0; i < 50 && !port; i++) { await sleep(200); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 1; const pending = new Map(); const errors = []; const failed = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push({ kind: 'exception', text: m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text });
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push({ kind: 'console', text: m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300) });
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push({ kind: 'log', text: `${m.params.entry.text} ${m.params.entry.url || ''}` });
  else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) failed.push({ url: m.params.response.url, status: m.params.response.status });
  else if (m.method === 'Network.loadingFailed' && !m.params.canceled) failed.push({ id: m.params.requestId, error: m.params.errorText });
});
const send = (method, params = {}) => new Promise((resolve) => { const i = id++; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
const state = () => ev(`(() => { const m = document.querySelector('main'); return m ? { state: m.dataset.l3State, side: m.dataset.l3Reality, status: (document.querySelector('[aria-label="Dimension switcher"]')?.previousElementSibling?.textContent || '').trim(), pressed: [...document.querySelectorAll('[aria-label="Dimension switcher"] button')].map((b) => b.textContent.trim() + ':' + b.getAttribute('aria-pressed')).join(' ') } : null; })()`);
const click = (label) => ev(`[...document.querySelectorAll('[aria-label="Dimension switcher"] button')].find((b) => b.textContent.trim() === '${label}').click()`);
const shot = async (name) => fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'));
const waitFor = async (pred, ms = 30000) => { const t0 = Date.now(); for (;;) { const s = await state(); if (s && pred(s)) return { s, ms: Date.now() - t0 }; if (Date.now() - t0 > ms) return { s, ms, timeout: true }; await sleep(40); } };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };
const rec = async (on) => ev(on ? `(() => { const R = window.__REC__; R.frames.length = R.draws.length = R.tris.length = 0; R.on = true; })()` : `(() => { const R = window.__REC__; R.on = false; return { frames: R.frames.slice(), draws: R.draws.slice(), tris: R.tris.slice() }; })()`);
const stats = (r) => ({ frames: r.frames.length, frameMsP50: pct(r.frames, 50), frameMsP95: pct(r.frames, 95), frameMsMax: r.frames.length ? Math.max(...r.frames) : null, drawsMax: r.draws.length ? Math.max(...r.draws) : null, drawsP50: pct(r.draws, 50), trisMax: r.tris.length ? Math.round(Math.max(...r.tris)) : null });

const report = { url: BASE, viewport: `${W}x${H}@${DPR}`, startedAt: new Date().toISOString(), note: 'Headless desktop Chrome (ANGLE/D3D11) with device emulation; not a physical device.' };
// V3.1: the entrance always plays on a document load. Fast verification runs use the explicit
// ?intro=none override; --fresh keeps the full entrance in scope.
const INTRO_Q = args.fresh ? '' : '?intro=none';
try {
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => send(m)));
  await send('Page.addScriptToEvaluateOnNewDocument', { source: RECORDER });
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: W < 1000 });
  if (W < 1000) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  // 1. Switch before Below is ready: accurate feedback, then a dive only once prepared.
  const t0 = Date.now();
  await send('Page.navigate', { url: `${BASE}/${INTRO_Q}` });
  for (let i = 0; i < 300; i++) { if (await ev(`!!document.querySelector('[data-l3-ready="1"]')`)) break; await sleep(50); }
  report.aboveReadyMs = Date.now() - t0;
  report.defaultReality = await state();
  await click('Below');
  const early = await state();
  await shot('early_click_feedback');
  const earlyArrive = await waitFor((s) => s.state === 'BELOW_READY', 40000);
  report.switchBeforeReady = { immediately: early, sawPreparing: early.state === 'BELOW_PREPARING', arrivedMs: earlyArrive.ms, arrived: !earlyArrive.timeout };
  await click('Above');
  await waitFor((s) => s.state === 'ABOVE_READY');
  await sleep(1500);

  // 2. Background preparation cost on a fresh load (no clicks).
  await send('Page.navigate', { url: `${BASE}/${INTRO_Q}` });
  for (let i = 0; i < 300; i++) { if (await ev(`!!document.querySelector('[data-l3-ready="1"]')`)) break; await sleep(50); }
  const readyAt = await ev('performance.now()');
  await sleep(9000); // idle + preparation window
  report.backgroundPrep = await ev(`(() => { const lt = window.__REC__.long.filter(([t]) => t > ${readyAt}); return { longTasksAfterReady: lt, longestMs: lt.reduce((m, x) => Math.max(m, x[1]), 0) }; })()`);

  // 3. Ten (or --cycles) full cycles, each direction measured.
  report.cycles = [];
  for (let c = 0; c < CYCLES; c++) {
    for (const [label, done] of [['Below', 'BELOW_READY'], ['Above', 'ABOVE_READY']]) {
      await rec(true);
      const tc = Date.now();
      await click(label);
      const firstMove = await waitFor((s) => s.state.startsWith('TRANSITION') || s.state === done, 5000);
      const arrived = await waitFor((s) => s.state === done, 15000);
      const r = await rec(false);
      if (c === 0) await shot(`cycle0_${label.toLowerCase()}_arrived`);
      report.cycles.push({ cycle: c, to: label, latencyMs: firstMove.ms, durationMs: Date.now() - tc, ok: !arrived.timeout && arrived.s.side === label.toLowerCase(), ...stats(r) });
      await sleep(400);
    }
  }

  // 4. Rapid alternating clicks: the last request wins and the scene settles there.
  for (const l of ['Below', 'Above', 'Below', 'Above', 'Below', 'Above', 'Below']) { await click(l); await sleep(110); }
  const rapid = await waitFor((s) => s.state === 'BELOW_READY' || s.state === 'ABOVE_READY', 15000);
  report.rapid = { final: rapid.s, expected: 'BELOW_READY', ok: rapid.s.state === 'BELOW_READY' && rapid.s.side === 'below' };

  // 5. Orientation change mid-transition (swap the viewport), then settle.
  await click('Above');
  await sleep(700);
  await send('Emulation.setDeviceMetricsOverride', { width: H, height: W, deviceScaleFactor: DPR, mobile: W < 1000 });
  await ev(`window.dispatchEvent(new Event('orientationchange'))`);
  const rot = await waitFor((s) => s.state === 'ABOVE_READY', 15000);
  await sleep(800);
  await shot('after_orientation_change');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: W < 1000 });
  await ev(`window.dispatchEvent(new Event('resize'))`);
  report.orientationMidTransition = { ok: !rot.timeout && rot.s.side === 'above', final: rot.s };

  // 6. Tab hidden mid-transition, then visible again.
  await click('Below');
  await sleep(600);
  // (Page.setWebLifecycleState 'frozen' does not reliably resume rendering in headless Chrome, so
  // the page's own visibility signal is emulated: document.hidden + visibilitychange.)
  const setHidden = (h) => ev(`(() => { Object.defineProperty(document, 'hidden', { value: ${h}, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: '${h ? 'hidden' : 'visible'}', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); })()`);
  await setHidden(true);
  await sleep(1500);
  const whileHidden = await state();
  await setHidden(false);
  const vis = await waitFor((s) => s.state === 'BELOW_READY', 15000);
  report.hiddenMidTransition = { ok: !vis.timeout && vis.s.side === 'below', whileHidden, final: vis.s };

  // 7. Reduced motion: switching cuts without a camera journey.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(300);
  for (let i = 0; i < 20 && !(await ev('matchMedia("(prefers-reduced-motion: reduce)").matches')); i++) await sleep(100);
  const trm = Date.now();
  await click('Above');
  const rmMid = await state();
  const rm = await waitFor((s) => s.state === 'ABOVE_READY', 5000);
  report.reducedMotion = { debug: await ev('window.__LAKSHYA3_DEBUG__ || null'), ms: Date.now() - trm, immediately: rmMid, sawTransition: rmMid.state.startsWith('TRANSITION'), ok: !rm.timeout && rm.s.side === 'above', final: rm.s };
  await send('Emulation.setEmulatedMedia', { features: [] });

  // 8. Navigation away during a transition (cleanup path), then a legacy route.
  await click('Below');
  await sleep(500);
  const errsBefore = errors.length;
  await send('Page.navigate', { url: `${BASE}/home` });
  await sleep(3500);
  report.navigateDuringTransition = { newErrors: errors.slice(errsBefore), legacyRouteRendered: await ev(`!document.querySelector('[aria-label="Dimension switcher"]') && document.body.innerText.length > 100`) };
} finally {
  report.errors = errors;
  report.failedRequests = failed;
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'switching.json'), JSON.stringify(report, null, 2));
  ws.close(); chrome.kill(); await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  console.log(`Report: ${path.join(OUT, 'switching.json')}`);
}
