/* Evidence-only: report live tunnel geometry counts from the real app. No source changes. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = (process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://127.0.0.1:4176/').replace(/\/$/, '');
const OUT = path.resolve(__dirname, process.argv.includes('--label') ? process.argv[process.argv.indexOf('--label') + 1] : 'inspection');
const PORT = 9800 + Math.floor(Math.random() * 150);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya-inspect-'));
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions',
    '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--window-size=1920,1080', 'about:blank',
  ], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); if (r.ok) target = (await r.json()).find((t) => t.type === 'page'); } catch {}
    if (!target) await sleep(250);
  }
  if (!target) throw new Error('Chrome debug endpoint did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const result = { url: `${BASE}/?intro=full`, startedAt: new Date().toISOString() };
  try {
    await Promise.all(['Page.enable', 'Runtime.enable'].map((m) => send(m)));
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await send('Page.navigate', { url: result.url });
    for (let i = 0; i < 160; i++) {
      const ready = await ev(`document.querySelector('main')?.dataset.l3Ready === '1' && !!window.__L3_SCENE__`);
      if (ready) break;
      await sleep(250);
    }
    result.geometry = await ev(`(() => {
      const scene = window.__L3_SCENE__;
      if (!scene) return null;
      const out = { tunnel: [], gateway: [], totalTriangles: 0, totalMeshes: 0 };
      scene.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const g = o.geometry;
        const tris = Math.round((g.index ? g.index.count : g.attributes.position.count) / 3);
        out.totalTriangles += tris;
        out.totalMeshes += 1;
        const item = { name: o.name || o.parent?.name || '', material: o.material?.name || o.material?.type || '', triangles: tris, vertices: g.attributes.position.count };
        if (o.parent?.name === 'EntranceTunnel' || o.name === 'EntranceTunnel') out.tunnel.push(item);
        if (o.parent?.name === 'Gateway' || o.name === 'Gateway') out.gateway.push(item);
      });
      return out;
    })()`);
    result.debug = await ev(`window.__LAKSHYA3_DEBUG__ || null`);
    result.errors = await ev(`window.__L3_CTRL__?.state?.() || null`);
  } finally {
    ws.close();
    chrome.kill();
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
    fs.writeFileSync(path.join(OUT, 'tunnel_geometry.json'), JSON.stringify(result, null, 2));
    console.log(`Report: ${path.join(OUT, 'tunnel_geometry.json')}`);
    if (result.geometry) console.log('tunnel tris', result.geometry.tunnel.reduce((a, b) => a + b.triangles, 0), 'gateway tris', result.geometry.gateway.reduce((a, b) => a + b.triangles, 0), 'total', result.geometry.totalTriangles);
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
