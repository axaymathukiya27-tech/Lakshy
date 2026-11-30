// Lakshya 3.0 startup profiler: attributes the cold-start main-thread time of the landing.
// Fresh Chrome profile (cold HTTP + GPU shader cache), CPU sampling profile from navigation to
// scene-ready, plus timing of every WebGL call grouped by kind (shader compile/link, texture
// upload, buffer upload, draw, PMREM-sized framebuffer work).
//
// Usage (from client/, preview running on 4173):
//   node scripts/verify/profile_startup.mjs [--url http://localhost:4173] [--w 1920 --h 1080 --dpr 1]
//     [--out <empty dir>] [--chrome <path>] [--query reality=below]
// Output: <out>/profile_<w>x<h>.json (summary) and .cpuprofile (open in Chrome DevTools > Performance).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]);
  return acc;
}, []));
const CLIENT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE_URL = (args.url || 'http://localhost:4173').replace(/\/$/, '');
const CHROME = args.chrome || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const W = Number(args.w || 1920), H = Number(args.h || 1080), DPR = Number(args.dpr || 1);
const MOBILE = W < 1024;
const OUT_DIR = path.resolve(args.out || path.join(CLIENT_DIR, 'verification-runs', `profile-${new Date().toISOString().replace(/[:.]/g, '-')}`));
fs.mkdirSync(OUT_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GL_HOOK = `(() => {
  const S = window.__GLPROF__ = { byFn: {}, slow: [], t0: performance.now() };
  const kind = (n) => /Shader|Program|getUniformLocation|getAttribLocation|getActive/.test(n) ? 'shader' :
    /tex(Image|SubImage|Storage)|generateMipmap|copyTex|pixelStorei/.test(n) ? 'texture' :
    /bufferData|bufferSubData/.test(n) ? 'buffer' : /draw/.test(n) ? 'draw' : /readPixels|finish|flush|getError/.test(n) ? 'sync' : 'other';
  const wrap = (proto) => {
    if (!proto) return;
    for (const n of Object.getOwnPropertyNames(proto)) {
      const d = Object.getOwnPropertyDescriptor(proto, n);
      if (!d || typeof d.value !== 'function' || n === 'constructor') continue;
      const o = d.value;
      proto[n] = function (...a) {
        const t = performance.now(); const r = o.apply(this, a); const dt = performance.now() - t;
        const e = S.byFn[n] || (S.byFn[n] = { kind: kind(n), calls: 0, ms: 0 }); e.calls++; e.ms += dt;
        if (dt > 15) S.slow.push({ fn: n, at: Math.round(t), ms: Math.round(dt) });
        return r;
      };
    }
  };
  wrap(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  wrap(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  S.long = [];
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => S.long.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) }))).observe({ type: 'longtask', buffered: true }); } catch {}
})();`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya3-prof-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  '--enable-webgl', '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let port;
for (let i = 0; i < 50 && !port; i++) { await sleep(200); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 1; const pending = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } });
const send = (method, params = {}) => new Promise((resolve, reject) => { const i = id++; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;

try {
  await send('Page.enable'); await send('Runtime.enable'); await send('Profiler.enable');
  await send('Profiler.setSamplingInterval', { interval: 500 });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: GL_HOOK });
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: MOBILE });
  await send('Profiler.start');
  const t0 = Date.now();
  // V3.1: fast profiling uses the explicit verification override, not intro persistence.
  const QUERY_PARTS = [args.query ? args.query.replace(/^\?/, '') : '', args.fresh ? '' : 'intro=none'].filter(Boolean);
  const QUERY = QUERY_PARTS.length ? `?${QUERY_PARTS.join('&')}` : '';
  await send('Page.navigate', { url: `${BASE_URL}/${QUERY}` });
  let readyMs = null;
  for (let i = 0; i < 600; i++) {
    await sleep(100);
    const ok = await evalJs(QUERY.includes('reality=below') ? `!!document.querySelector('[data-l3-below="ready"]')` : `!!document.querySelector('[data-l3-ready="1"]')`).catch(() => false);
    if (ok) { readyMs = Date.now() - t0; break; }
  }
  await sleep(1500);
  const { profile: cpu } = await send('Profiler.stop');
  fs.writeFileSync(path.join(OUT_DIR, `profile_${W}x${H}.cpuprofile`), JSON.stringify(cpu));
  const gl = await evalJs('window.__GLPROF__');

  // CPU profile: self time per function, and inclusive time for selected three.js entry points.
  const dt = cpu.timeDeltas; const counts = new Map();
  cpu.samples.forEach((s, i) => counts.set(s, (counts.get(s) || 0) + (dt[i] || 0) / 1000));
  const byId = new Map(cpu.nodes.map((n) => [n.id, n])); const parent = new Map();
  cpu.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n.id)));
  const label = (n) => `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').split('/').pop()}:${n.callFrame.lineNumber}`;
  const self = new Map(); const incl = new Map();
  for (const [nid, ms] of counts) {
    const n = byId.get(nid); self.set(label(n), (self.get(label(n)) || 0) + ms);
    const seen = new Set(); let cur = nid;
    while (cur !== undefined) { const l = label(byId.get(cur)); if (!seen.has(l)) { seen.add(l); incl.set(l, (incl.get(l) || 0) + ms); } cur = parent.get(cur); }
  }
  const top = (m, k) => [...m].filter(([l]) => !/^\((root|program|idle)\)/.test(l)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([l, ms]) => [l, Math.round(ms)]);
  const glKinds = {};
  for (const [, e] of Object.entries(gl.byFn)) { const k = glKinds[e.kind] || (glKinds[e.kind] = { calls: 0, ms: 0 }); k.calls += e.calls; k.ms += e.ms; }
  Object.values(glKinds).forEach((k) => (k.ms = Math.round(k.ms)));
  const summary = {
    viewport: `${W}x${H}@${DPR}`, readyMs, gpu: await evalJs(`(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); })()`),
    longTasks: gl.long, glTimeByKind: glKinds,
    glTopFunctions: Object.entries(gl.byFn).sort((a, b) => b[1].ms - a[1].ms).slice(0, 15).map(([n, e]) => [n, e.calls, Math.round(e.ms)]),
    glSlowCalls: gl.slow.slice(0, 60), cpuTopSelf: top(self, 30), cpuTopInclusive: top(incl, 45),
  };
  fs.writeFileSync(path.join(OUT_DIR, `profile_${W}x${H}.json`), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 1));
} finally {
  ws.close(); chrome.kill(); await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
