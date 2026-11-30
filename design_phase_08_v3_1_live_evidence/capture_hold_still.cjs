/* Evidence-only: capture the held gateway frame without screencast overhead. Verification build only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = (process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://127.0.0.1:4178/').replace(/\/$/, '');
const LABEL = process.argv.includes('--label') ? process.argv[process.argv.indexOf('--label') + 1] : 'final_verify';
const OUT = path.resolve(__dirname, LABEL, 'gateway_stills');
const PORT = 9900 + Math.floor(Math.random() * 80);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

const CASES = [
  { id: 'desktop', w: 1920, h: 1080, dpr: 1, mobile: false },
  { id: 'mobile', w: 390, h: 844, dpr: 1, mobile: true },
];

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya-hold-'));
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions',
    '--disable-background-networking', '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist',
    '--window-size=1920,1080', 'about:blank',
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
  const errors = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'exception');
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 500));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const state = () => ev(`(() => { const m = document.querySelector('main'); const e = window.__L3_CTRL__?.entrance?.(); return { state: m?.dataset.l3State || null, ready: m?.dataset.l3Ready || null, hold: document.querySelector('.l3-hold')?.textContent || '', entrance: e }; })()`);
  const summary = [];
  try {
    await Promise.all(['Page.enable', 'Runtime.enable'].map((m) => send(m)));
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    for (const c of CASES) {
      await send('Emulation.setDeviceMetricsOverride', { width: c.w, height: c.h, deviceScaleFactor: c.dpr, mobile: c.mobile });
      if (c.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await send('Page.navigate', { url: `${BASE}/?intro=full&delayAbove=14000` });
      let last;
      const t0 = Date.now();
      while (Date.now() - t0 < 40000) {
        await sleep(120);
        last = await state();
        if (last.entrance && last.entrance.L > 0 && last.entrance.s >= last.entrance.L - 23) break;
      }
      if (!last?.entrance || last.entrance.s < last.entrance.L - 23) throw new Error(`${c.id} did not reach gateway hold`);
      await sleep(700);
      last = await state();
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
      fs.writeFileSync(path.join(OUT, `${c.id}_gateway_hold.png`), Buffer.from(shot.data, 'base64'));
      const item = { case: c.id, viewport: `${c.w}x${c.h}`, dpr: c.dpr, mobile: c.mobile, wallMs: Date.now() - t0, last, errors: [...errors] };
      fs.writeFileSync(path.join(OUT, `${c.id}_gateway_hold.json`), JSON.stringify(item, null, 2));
      summary.push(item);
      console.log(c.id, 'gateway hold s', last.entrance.s.toFixed(1), 'L', last.entrance.L.toFixed(1), 'errors', errors.length);
    }
  } finally {
    ws.close(); chrome.kill(); await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
    fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
