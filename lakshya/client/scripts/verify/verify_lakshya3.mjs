// Lakshya 3.0 landing verification: screenshots, network transfer, frame timing, GPU draw stats.
// Project-owned successor of Antigravity's scratch verify_gate_a.mjs. No npm dependencies:
// drives a locally installed Chrome over CDP using Node's built-in fetch/WebSocket (Node >= 22).
//
// Usage (from client/, with `npm run build && npx vite preview --port 4173 --strictPort` running):
//   node scripts/verify/verify_lakshya3.mjs [--url http://localhost:4173] [--out <dir>] [--quick]
//     [--chrome "<path to chrome.exe>"] [--sample-ms 5000]
//
// Every run writes to a NEW directory (default: client/verification-runs/<timestamp>/), never
// overwriting earlier evidence. Each viewport gets its own Chrome with a fresh temporary
// profile, so the first load is a genuine cold cache; a second navigation in the same
// session is the warm-cache measurement. Temporary profiles are deleted afterwards.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]);
    return acc;
  }, [])
);
const CLIENT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE_URL = (args.url || 'http://localhost:4173').replace(/\/$/, '');
const CHROME = args.chrome || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SAMPLE_MS = Number(args['sample-ms'] || 5000);
// --reality below: measure the Below reality (needs a VITE_LAKSHYA3_VERIFY=true build).
const BELOW = args.reality === 'below';
// V3.1: fast verification uses the explicit ?intro=none override; --fresh keeps the full entrance.
const Q_PARTS = [BELOW ? 'reality=below' : '', args.fresh ? '' : 'intro=none'].filter(Boolean);
const Q = Q_PARTS.length ? `?${Q_PARTS.join('&')}` : '';
const withIntro = (q) => (args.fresh || q.includes('intro=') ? q : q ? `${q}&intro=none` : '?intro=none');
const READY_SEL = BELOW ? '[data-l3-below="ready"]' : '[data-l3-ready="1"]';
const STAMP = new Date().toISOString().replace(/[:.]/g, '-');
const OUT_DIR = path.resolve(args.out || path.join(CLIENT_DIR, 'verification-runs', STAMP));
if (fs.existsSync(OUT_DIR) && fs.readdirSync(OUT_DIR).length) throw new Error(`Refusing to overwrite non-empty ${OUT_DIR}`);
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Injected before any page script: counts every WebGL draw call and triangle per animation
// frame (main pass + Water reflection pass + shadow pass), and records rAF frame intervals.
const INSTRUMENT = `(() => {
  const st = window.__VERIFY__ = { frames: [], draws: [], tris: [], cur: { d: 0, t: 0 }, t0: performance.now() };
  const triCount = (mode, count, inst) => (mode === 4 ? count / 3 : mode === 5 || mode === 6 ? Math.max(0, count - 2) : 0) * (inst || 1);
  const wrap = (proto) => {
    if (!proto) return;
    const hook = (name, fn) => { const o = proto[name]; if (o) proto[name] = function (...a) { st.cur.d++; st.cur.t += fn(a); return o.apply(this, a); }; };
    hook('drawArrays', (a) => triCount(a[0], a[2]));
    hook('drawElements', (a) => triCount(a[0], a[1]));
    hook('drawArraysInstanced', (a) => triCount(a[0], a[2], a[3]));
    hook('drawElementsInstanced', (a) => triCount(a[0], a[1], a[4]));
  };
  wrap(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  wrap(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  st.longTasks = [];
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => st.longTasks.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); } catch {}
  let last = 0;
  const tick = (t) => {
    if (last) st.frames.push(+(t - last).toFixed(2));
    last = t;
    if (st.cur.d) { st.draws.push(st.cur.d); st.tris.push(st.cur.t); }
    st.cur = { d: 0, t: 0 };
    if (st.frames.length > 4000) { st.frames.splice(0, 2000); st.draws.splice(0, 2000); st.tris.splice(0, 2000); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();`;

async function launch(w, h) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya3-verify-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    `--window-size=${w},${h}`, '--enable-webgl', '--use-gl=angle', '--use-angle=d3d11',
    '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', 'about:blank',
  ], { stdio: 'ignore' });
  let port;
  for (let i = 0; i < 50 && !port; i++) {
    await sleep(200);
    try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {}
  }
  if (!port) { chrome.kill(); throw new Error('Chrome did not expose a DevTools port'); }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });

  let id = 1;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    } else if (m.method) listeners.forEach((fn) => fn(m));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = id++;
    pending.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const close = async () => {
    ws.close();
    chrome.kill();
    await sleep(500);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  };
  return { send, on: (fn) => listeners.push(fn), close };
}

const evalJs = async (send, expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
const pct = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };

// Loads `url` and records network + timing. Returns once the landing reports ready (or times out).
async function loadAndMeasure(b, url, log) {
  const net = new Map();
  const failed = [];
  b.on((m) => {
    if (m.method === 'Network.requestWillBeSent') net.set(m.params.requestId, { url: m.params.request.url, start: m.params.timestamp });
    else if (m.method === 'Network.responseReceived') {
      const r = net.get(m.params.requestId);
      if (r) Object.assign(r, { status: m.params.response.status, fromCache: m.params.response.fromDiskCache || m.params.response.fromMemoryCache, type: m.params.type });
      if (m.params.response.status >= 400) failed.push({ url: m.params.response.url, status: m.params.response.status });
    } else if (m.method === 'Network.loadingFinished') {
      const r = net.get(m.params.requestId);
      if (r) Object.assign(r, { bytes: m.params.encodedDataLength, end: m.params.timestamp });
    } else if (m.method === 'Network.loadingFailed') {
      const r = net.get(m.params.requestId);
      if (!m.params.canceled) failed.push({ url: r?.url, error: m.params.errorText });
    }
  });
  const t0 = Date.now();
  await b.send('Page.navigate', { url });
  let readyMs = null;
  let state = {};
  for (let i = 0; i < 600; i++) {
    await sleep(100);
    state = await evalJs(b.send, `({ ready: !!document.querySelector('${READY_SEL}'),
      err: (document.body.innerText.match(/Graphics context interrupted|Unable to initialize 3D scene/) || [null])[0] })`).catch(() => ({}));
    if (state?.ready || state?.err) { readyMs = Date.now() - t0; break; }
  }
  const nav = await evalJs(b.send, `(() => { const n = performance.getEntriesByType('navigation')[0] || {};
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const lt = (window.__VERIFY__ && window.__VERIFY__.longTasks) || [];
    return { longestMainThreadBlockMs: lt.reduce((m, x) => Math.max(m, x[1]), 0), mainThreadBlockedMs: lt.reduce((s, x) => s + x[1], 0), domContentLoadedMs: Math.round(n.domContentLoadedEventEnd || 0), loadEventMs: Math.round(n.loadEventEnd || 0), firstContentfulPaintMs: fcp ? Math.round(fcp.startTime) : null }; })()`);
  const reqs = [...net.values()].filter((r) => r.url?.startsWith(BASE_URL));
  const sum = (list) => list.reduce((s, r) => s + (r.bytes || 0), 0);
  const isScene = (r) => /\/assets\/(l3|models|textures|hdri)\//.test(r.url);
  const sceneReqs = reqs.filter(isScene);
  const lastScene = sceneReqs.reduce((m, r) => Math.max(m, r.end || 0), 0);
  const firstReq = reqs.reduce((m, r) => Math.min(m, r.start || Infinity), Infinity);
  log.push(...reqs.map((r) => ({ url: r.url.replace(BASE_URL, ''), status: r.status, bytes: r.bytes, fromCache: !!r.fromCache })));
  return {
    readyState: state?.err ? `error: ${state.err}` : state?.ready ? 'ready' : 'timeout',
    timeToAboveReadyMs: readyMs, // loading overlay gone + scene rendering (Register Interest becomes usable here)
    ...nav, // FCP = branded loading screen first painted
    sceneAssetsNetworkMs: lastScene && isFinite(firstReq) ? Math.round((lastScene - firstReq) * 1000) : null,
    requests: reqs.length,
    fromCacheRequests: reqs.filter((r) => r.fromCache).length,
    transferredBytes: sum(reqs),
    criticalTransferBytes: sum(reqs.filter((r) => !isScene(r))), // html/js/css/fonts needed before the scene can start
    sceneAssetTransferBytes: sum(sceneReqs),
    failed: [...failed],
  };
}

async function sampleFrames(send) {
  await evalJs(send, `(() => { const s = window.__VERIFY__; s.frames.length = 0; s.draws.length = 0; s.tris.length = 0; })()`);
  await sleep(SAMPLE_MS);
  const s = await evalJs(send, `(() => { const s = window.__VERIFY__; return { frames: s.frames.slice(), draws: s.draws.slice(), tris: s.tris.slice() }; })()`);
  const dbg = await evalJs(send, 'window.__LAKSHYA3_DEBUG__ || null');
  const total = s.frames.reduce((a, b) => a + b, 0);
  return {
    sampleMs: SAMPLE_MS,
    frames: s.frames.length,
    sustainedFps: total ? +((s.frames.length * 1000) / total).toFixed(1) : null,
    frameMsMedian: pct(s.frames, 50),
    frameMsP95: pct(s.frames, 95),
    frameMsP99: pct(s.frames, 99),
    gpuDrawCallsPerFrame: pct(s.draws, 50), // all passes: shadow + water reflection + main
    gpuTrianglesPerFrame: Math.round(pct(s.tris, 50) || 0),
    threeInfoTriangles: dbg?.triangles ?? null, // renderer.info (partially reset by the nested reflection render)
    threeInfoCalls: dbg?.calls ?? null,
    dpr: dbg?.dpr ?? (await evalJs(send, `(() => { const c = document.querySelector('canvas'); return c ? +(c.width / c.clientWidth).toFixed(2) : null; })()`)),
    canvasViewport: dbg?.viewport ?? null,
  };
}

const QUICK = !!args.quick;
const VIEWPORTS = [
  { name: 'desktop_1920x1080', w: 1920, h: 1080, dpr: 1, mobile: false },
  { name: 'desktop_1440x900', w: 1440, h: 900, dpr: 1, mobile: false },
  { name: 'laptop_1366x768', w: 1366, h: 768, dpr: 1, mobile: false },
  { name: 'ultrawide_2560x1080', w: 2560, h: 1080, dpr: 1, mobile: false },
  { name: 'tablet_landscape_1024x768', w: 1024, h: 768, dpr: 2, mobile: true },
  { name: 'tablet_portrait_768x1024', w: 768, h: 1024, dpr: 2, mobile: true },
  { name: 'mobile_portrait_430x932', w: 430, h: 932, dpr: 3, mobile: true },
  { name: 'mobile_portrait_390x844', w: 390, h: 844, dpr: 3, mobile: true },
  { name: 'mobile_portrait_360x800', w: 360, h: 800, dpr: 2, mobile: true },
  { name: 'mobile_landscape_844x390', w: 844, h: 390, dpr: 3, mobile: true },
].filter((v) => (!QUICK || v.name === 'desktop_1920x1080') && (!args.only || String(args.only).split(',').includes(v.name)));
const VIEWS = BELOW ? [
  ['below_arch', '?reality=below&closeup=b-arch'], ['below_spire', '?reality=below&closeup=b-spire'],
  ['below_caustics', '?reality=below&closeup=b-caustics'], ['below_surface', '?reality=below&closeup=b-surface'],
  ['below_path', '?reality=below&closeup=b-path'], ['below_depth', '?reality=below&closeup=b-depth'],
  ['below_altview', '?reality=below&altview=1'],
] : [
  ['closeup_arch', '?closeup=arch'], ['closeup_sculpture', '?closeup=sculpture'], ['closeup_material', '?closeup=material'],
  ['closeup_water', '?closeup=water'], ['depth_view', '?closeup=depth'], ['altview', '?altview=1'],
];

const shot = async (send, name) =>
  fs.writeFileSync(path.join(OUT_DIR, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

async function prepare(b, vp, errors) {
  b.on((m) => {
    if (m.method === 'Runtime.exceptionThrown') errors.push({ kind: 'exception', text: m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text });
    else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning'))
      errors.push({ kind: m.params.type, text: m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 500) });
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push({ kind: 'log', text: m.params.entry.text });
  });
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => b.send(m)));
  await b.send('Network.clearBrowserCache');
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
  await b.send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: vp.dpr, mobile: vp.mobile });
  if (vp.mobile) await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
}

const report = { baseUrl: BASE_URL, reality: BELOW ? 'below' : 'above', startedAt: new Date().toISOString(), method: {
  note: 'Desktop headless Chrome (ANGLE/D3D11) with device-metrics emulation. Not a physical-device measurement.',
  cold: 'Fresh temporary Chrome profile per viewport, cache cleared, first navigation.',
  warm: 'Second navigation in the same profile (HTTP cache populated).',
  frames: `rAF intervals over ${SAMPLE_MS} ms after scene ready + 2.5 s stabilisation; GPU draws/triangles counted by hooking WebGL draw calls.`,
}, gpu: null, viewports: [], views: [], routes: [], interactions: {} };

try {
  for (const vp of VIEWPORTS) {
    const errors = [];
    const coldLog = [];
    const warmLog = [];
    const b = await launch(vp.w, vp.h);
    try {
      await prepare(b, vp, errors);
      const cold = await loadAndMeasure(b, `${BASE_URL}/${Q}`, coldLog);
      await sleep(2500);
      report.gpu ??= await evalJs(b.send, `(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl && gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()`);
      const coldFrames = await sampleFrames(b.send);
      await shot(b.send, vp.name);
      const warm = await loadAndMeasure(b, `${BASE_URL}/${Q}`, warmLog);
      await sleep(2500);
      const warmFrames = await sampleFrames(b.send);
      report.viewports.push({ viewport: vp, cold: { ...cold, ...coldFrames }, warm: { ...warm, ...warmFrames }, consoleErrors: errors });
      fs.writeFileSync(path.join(OUT_DIR, `${vp.name}_requests.json`), JSON.stringify({ cold: coldLog, warm: warmLog }, null, 2));

      if (vp.name === 'desktop_1920x1080') {
        // Pointer parallax: inspect motion_1 vs motion_2 (camera eases toward pointer).
        await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 100, y: 200 });
        await sleep(2500);
        await shot(b.send, 'motion_1');
        await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1800, y: 900 });
        await sleep(2500);
        await shot(b.send, 'motion_2');

        // Register Interest must open the explicit non-functional notice; Below must be inert.
        report.interactions.registerDialog = await evalJs(b.send, `(async () => {
          const btn = [...document.querySelectorAll('button')].find((x) => /Register Interest/i.test(x.textContent));
          btn?.click(); await new Promise((r) => setTimeout(r, 300));
          const d = document.querySelector('[role=dialog]');
          return { opened: !!d, saysNotActive: !!d && /not active yet/i.test(d.textContent) && /No data has been submitted/i.test(d.textContent),
                   hasFormFields: !!d && !!d.querySelector('input,textarea,select,form') };
        })()`);
        await shot(b.send, 'register_dialog');
        report.interactions.below = await evalJs(b.send, `(() => {
          const el = [...document.querySelectorAll('[aria-label="Dimension switcher"] *')].find((x) => x.textContent.trim() === 'Below');
          return el ? { tag: el.tagName, clickable: el.tagName === 'BUTTON' || el.tagName === 'A' || !!el.onclick, title: el.title, cursor: getComputedStyle(el).cursor } : null;
        })()`);

        // Reduced motion: no intro/drift/water animation; renders on demand, so frames must match.
        await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await loadAndMeasure(b, `${BASE_URL}/${Q}`, []);
        await sleep(4000); // past UI fades and deferred-asset re-render
        const rm1 = (await b.send('Page.captureScreenshot', { format: 'png' })).data;
        await sleep(1500);
        const rm2 = (await b.send('Page.captureScreenshot', { format: 'png' })).data;
        report.interactions.reducedMotionStatic = rm1 === rm2;
        fs.writeFileSync(path.join(OUT_DIR, 'reduced_motion.png'), Buffer.from(rm2, 'base64'));
        await b.send('Emulation.setEmulatedMedia', { features: [] });

        for (const [name, q] of VIEWS) {
          const vErr = errors.length;
          const r = await loadAndMeasure(b, `${BASE_URL}/${withIntro(q)}`, []);
          await sleep(2500);
          await shot(b.send, name);
          report.views.push({ name, query: q, readyState: r.readyState, newErrors: errors.slice(vErr) });
        }
        for (const route of ['/home', '/events', '/login', '/some-unknown-path']) {
          const before = errors.length;
          await b.send('Page.navigate', { url: `${BASE_URL}${route}` });
          await sleep(4000);
          const info = await evalJs(b.send, `({ title: document.title, lakshya3: !!document.querySelector('[aria-label="Dimension switcher"]'), textLen: document.body.innerText.length })`);
          await shot(b.send, `route${route.replace(/\//g, '_')}`);
          report.routes.push({ route, ...info, newErrors: errors.slice(before) });
        }
      }
    } finally {
      await b.close();
    }
    console.log(`done ${vp.name}`);
  }
} finally {
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`Report: ${path.join(OUT_DIR, 'report.json')}`);
}
