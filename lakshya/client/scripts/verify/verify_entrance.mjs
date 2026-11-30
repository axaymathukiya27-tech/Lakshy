// Lakshya 3.0 entrance verification (Checkpoint D). Works on a normal production build: it reads
// only DOM state (main[data-l3-state], main[data-l3-ready], .l3-skip, nav buttons) and a
// frame / draw-call / long-task recorder injected before load.
//
// Usage (from client/, preview on 4173):
//   node scripts/verify/verify_entrance.mjs [--url http://localhost:4173] [--w 1920 --h 1080 --dpr 1]
//     [--scenarios full,skip,repeat,reduced,orient,navigate] [--out <dir>]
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
const W = +(args.w || 1920), H = +(args.h || 1080), DPR = +(args.dpr || 1);
const SCENARIOS = String(args.scenarios || 'full').split(',');
const OUT = path.resolve(args.out || path.join(CLIENT, 'verification-runs', `entrance-${W}x${H}-${new Date().toISOString().replace(/[:.]/g, '-')}`));
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const RECORDER = `(() => {
  const R = window.__REC__ = { frames: [], draws: [], tris: [], long: [], marks: {}, cur: { d: 0, t: 0 }, on: true };
  const tri = (m, c, n) => (m === 4 ? c / 3 : m === 5 ? c - 2 : 0) * (n || 1);
  const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (P) {
    const h = (name, f) => { const o = P[name]; P[name] = function (...a) { R.cur.d++; R.cur.t += f(a); return o.apply(this, a); }; };
    h('drawArrays', (a) => tri(a[0], a[2])); h('drawElements', (a) => tri(a[0], a[1]));
    h('drawArraysInstanced', (a) => tri(a[0], a[2], a[3])); h('drawElementsInstanced', (a) => tri(a[0], a[1], a[4]));
  }
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => R.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); } catch {}
  const mark = (k) => { if (!(k in R.marks)) R.marks[k] = Math.round(performance.now()); };
  const check = () => {
    const m = document.querySelector('main');
    if (m) { mark('main'); const st = m.dataset.l3State; if (st === 'ENTRANCE') mark('entrance'); if (m.dataset.l3Ready === '1') mark('uiReveal'); if (st === 'ABOVE_READY' && m.dataset.l3Ready === '1') mark('aboveReady'); }
    if (document.querySelector('.l3-skip')) mark('skipShown');
    const lo = document.querySelector('.l3-loading'); if (lo && lo.classList.contains('is-out')) mark('overlayOut');
  };
  new MutationObserver(check).observe(document, { subtree: true, childList: true, attributes: true });
  let last = 0;
  const tick = (t) => { check(); if (last && R.on) { R.frames.push([Math.round(t), +(t - last).toFixed(2), R.cur.d, Math.round(R.cur.t)]); } last = t; R.cur = { d: 0, t: 0 }; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();`;

const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };

async function session({ seen = false, reduced = false, name }) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya3-ent-'));
  const chrome = spawn(args.chrome || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, `--window-size=${W},${H}`, '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let port;
  for (let i = 0; i < 50 && !port; i++) { await sleep(200); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 1; const pending = new Map(); const errors = []; const failed = []; const reqs = new Map();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push({ kind: 'exception', text: m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text });
    else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) errors.push({ kind: m.params.type, text: m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300) });
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push({ kind: 'log', text: `${m.params.entry.text} ${m.params.entry.url || ''}` });
    else if (m.method === 'Network.requestWillBeSent') reqs.set(m.params.requestId, { url: m.params.request.url });
    else if (m.method === 'Network.loadingFinished') { const r = reqs.get(m.params.requestId); if (r) r.bytes = m.params.encodedDataLength; }
    else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) failed.push({ url: m.params.response.url, status: m.params.response.status });
    else if (m.method === 'Network.loadingFailed' && !m.params.canceled) failed.push({ id: m.params.requestId, error: m.params.errorText });
  });
  const send = (method, params = {}) => new Promise((resolve) => { const i = id++; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => send(m)));
  await send('Page.addScriptToEvaluateOnNewDocument', { source: RECORDER });
  if (seen) await send('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('lakshya3_intro_seen_v1', '1'); } catch (e) {}" }); // legacy key; V3.1 must ignore it
  if (reduced) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: W < 1000 });
  if (W < 1000) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const state = () => ev(`(() => { const m = document.querySelector('main'); return m ? { state: m.dataset.l3State, ready: m.dataset.l3Ready, skip: !!document.querySelector('.l3-skip'), hold: document.querySelector('.l3-hold')?.textContent || '' } : null; })()`);
  const waitFor = async (pred, ms = 40000) => { const t0 = Date.now(); for (;;) { const s = await state(); if (s && pred(s)) return { s, ms: Date.now() - t0 }; if (Date.now() - t0 > ms) return { s, ms, timeout: true }; await sleep(30); } };
  const shot = async (n) => fs.writeFileSync(path.join(OUT, `${name}_${n}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'));
  const close = async () => { ws.close(); chrome.kill(); await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} };
  const rec = () => ev('JSON.stringify({ marks: window.__REC__.marks, long: window.__REC__.long, frames: window.__REC__.frames })').then((j) => JSON.parse(j));
  return { send, ev, state, waitFor, shot, close, rec, errors, failed, reqs };
}

const summarize = (r, a, b) => {
  const fr = r.frames.filter(([t]) => t >= a && t <= b);
  const ms = fr.map((f) => f[1]);
  const total = ms.reduce((x, y) => x + y, 0);
  const lt = r.long.filter(([t]) => t >= a && t <= b);
  return {
    frames: fr.length, fps: total ? +((fr.length * 1000) / total).toFixed(1) : null, frameMsP50: pct(ms, 50), frameMsP95: pct(ms, 95), frameMsP99: pct(ms, 99), frameMsMax: ms.length ? Math.max(...ms) : null,
    framesOver50ms: ms.filter((v) => v > 50).length, drawsP50: pct(fr.map((f) => f[2]), 50), drawsMax: fr.length ? Math.max(...fr.map((f) => f[2])) : null, trisMax: fr.length ? Math.max(...fr.map((f) => f[3])) : null,
    longTasks: lt.length, longestTaskMs: lt.reduce((m, x) => Math.max(m, x[1]), 0), blockedMs: lt.reduce((s, x) => s + x[1], 0),
  };
};
const nonLegacy = (errs) => errs.filter((e) => !/portal-status|CONNECTION_REFUSED/.test(e.text) && !(e.kind === 'warning' && /X4122|Clock|deprecated/i.test(e.text)));
const report = { url: BASE, viewport: `${W}x${H}@${DPR}`, startedAt: new Date().toISOString(), note: 'Headless desktop Chrome (ANGLE/D3D11) with device emulation; not a physical device.', scenarios: {} };

try {
  if (SCENARIOS.includes('full')) {
    const s = await session({ name: 'full' });
    const t0 = Date.now();
    await s.send('Page.navigate', { url: `${BASE}/` });
    const ent = await s.waitFor((x) => x.state === 'ENTRANCE', 20000);
    const tEnt = Date.now();
    const shots = [[1.2, 'run1'], [2.8, 'run2'], [4.6, 'gateway'], [6.2, 'arrival']];
    const skipInfo = await s.ev(`(() => { const b = document.querySelector('.l3-skip'); return b ? { label: b.getAttribute('aria-label'), tabbable: b.tabIndex >= 0, h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width) } : null; })()`);
    for (const [t, n] of shots) { const wait = t * 1000 - (Date.now() - tEnt); if (wait > 0) await sleep(wait); await s.shot(n); }
    const done = await s.waitFor((x) => x.state === 'ABOVE_READY' && x.ready === '1', 30000);
    await sleep(1800);
    await s.shot('landing');
    const rec = await s.rec();
    const m = rec.marks;
    const navUi = await s.ev(`({ nav: [...document.querySelectorAll('[aria-label="Dimension switcher"] button')].map((b) => b.textContent.trim() + ':' + b.getAttribute('aria-pressed')), skipGone: !document.querySelector('.l3-skip'), seen: localStorage.getItem('lakshya3_intro_seen_v1'), canvases: document.querySelectorAll('canvas').length })`);
    const bytes = [...s.reqs.values()].reduce((a, r) => a + (r.bytes || 0), 0);
    report.scenarios.full = {
      reachedEntrance: !ent.timeout, skipControl: skipInfo, marks: m,
      msTunnelVisible: m.entrance, msOverlayOut: m.overlayOut, msUiReveal: m.uiReveal, msAboveUsable: m.aboveReady,
      entranceDurationMs: m.aboveReady - m.entrance, entranceRunMs: m.uiReveal - m.entrance,
      during: summarize(rec, m.entrance, m.aboveReady), after: summarize(rec, m.aboveReady + 500, m.aboveReady + 2500),
      holdingSeen: null, navAfter: navUi, transferBytes: bytes, errors: nonLegacy(s.errors), legacyBackendErrors: s.errors.length - nonLegacy(s.errors).length, failedRequests: s.failed, endState: done.s,
    };
    fs.writeFileSync(path.join(OUT, 'full_frames.json'), JSON.stringify(rec.frames));
    await s.close();
  }
  if (SCENARIOS.includes('skip')) {
    const s = await session({ name: 'skip' });
    await s.send('Page.navigate', { url: `${BASE}/` });
    await s.waitFor((x) => x.state === 'ENTRANCE', 20000);
    await sleep(1500);
    const t0 = Date.now();
    await s.ev(`document.querySelector('.l3-skip')?.click()`);
    const done = await s.waitFor((x) => x.state === 'ABOVE_READY' && x.ready === '1', 20000);
    await sleep(1500);
    await s.shot('after');
    report.scenarios.skip = { clickToUsableMs: Date.now() - t0, ok: !done.timeout, errors: nonLegacy(s.errors), failedRequests: s.failed };
    // keyboard: Escape also skips
    await s.close();
    const k = await session({ name: 'skipkey' });
    await k.send('Page.navigate', { url: `${BASE}/` });
    await k.waitFor((x) => x.state === 'ENTRANCE', 20000);
    await sleep(1200);
    await k.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await k.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    const kd = await k.waitFor((x) => x.state === 'ABOVE_READY' && x.ready === '1', 20000);
    report.scenarios.skip.escapeKeyOk = !kd.timeout;
    await k.close();
  }
  if (SCENARIOS.includes('repeat')) {
    const s = await session({ name: 'repeat', seen: true });
    const t0 = Date.now();
    await s.send('Page.navigate', { url: `${BASE}/` });
    const done = await s.waitFor((x) => x.state === 'ABOVE_READY' && x.ready === '1', 30000);
    const rec = await s.rec();
    await s.shot('landing');
    // V3.1: even with the legacy seen key seeded, an ordinary document load must play the entrance.
    const sawEntrance = 'entrance' in rec.marks;
    report.scenarios.repeat = { msToUsable: rec.marks.aboveReady, sawEntrance, skipShown: 'skipShown' in rec.marks, oldSeenKeyIgnored: sawEntrance, ok: !done.timeout && sawEntrance, errors: nonLegacy(s.errors), wallMs: Date.now() - t0 };
    await s.close();
  }
  if (SCENARIOS.includes('reduced')) {
    const s = await session({ name: 'reduced', reduced: true });
    await s.send('Page.navigate', { url: `${BASE}/` });
    const done = await s.waitFor((x) => x.state === 'ABOVE_READY' && x.ready === '1', 30000);
    await sleep(800);
    const rec = await s.rec();
    await s.shot('landing');
    report.scenarios.reduced = { msToUsable: rec.marks.aboveReady, sawEntrance: 'entrance' in rec.marks, ok: !done.timeout, errors: nonLegacy(s.errors) };
    await s.close();
  }
  if (SCENARIOS.includes('orient')) {
    const s = await session({ name: 'orient' });
    await s.send('Page.navigate', { url: `${BASE}/` });
    await s.waitFor((x) => x.state === 'ENTRANCE', 20000);
    await sleep(2200);
    await s.send('Emulation.setDeviceMetricsOverride', { width: H, height: W, deviceScaleFactor: DPR, mobile: W < 1000 });
    await s.ev(`window.dispatchEvent(new Event('orientationchange'))`);
    await sleep(900);
    await s.shot('rotated');
    const done = await s.waitFor((x) => x.state === 'ABOVE_READY' && x.ready === '1', 30000);
    await sleep(800);
    await s.shot('landing_rotated');
    report.scenarios.orient = { ok: !done.timeout, errors: nonLegacy(s.errors), failedRequests: s.failed };
    await s.close();
  }
  if (SCENARIOS.includes('navigate')) {
    const s = await session({ name: 'navigate' });
    await s.send('Page.navigate', { url: `${BASE}/` });
    await s.waitFor((x) => x.state === 'ENTRANCE', 20000);
    await sleep(2000);
    const before = s.errors.length;
    await s.send('Page.navigate', { url: `${BASE}/home` });
    await sleep(3500);
    const legacy = await s.ev(`!document.querySelector('[aria-label="Dimension switcher"]') && document.body.innerText.length > 100`);
    await s.send('Page.navigate', { url: `${BASE}/` });
    const done = await s.waitFor((x) => x.state === 'ENTRANCE' || (x.state === 'ABOVE_READY' && x.ready === '1'), 20000);
    report.scenarios.navigate = { legacyRouteRendered: legacy, reloadEntered: !done.timeout, newErrors: nonLegacy(s.errors.slice(before)), legacyTextLen: await s.ev('document.body.innerText.length') };
    await s.close();
  }
} finally {
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'entrance.json'), JSON.stringify(report, null, 2));
  console.log(`Report: ${path.join(OUT, 'entrance.json')}`);
}
