/* Design-review evidence only. Captures the existing production Lakshya 3.0 app.
   No production source, database, Git state or deployment is modified. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://127.0.0.1:4176/';
const OUT = __dirname;
const PORT = 9555;
const userDir = path.join(os.tmpdir(), 'lakshya-live-evidence-' + Date.now());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const manifest = [];

async function waitEndpoint() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) return r.json();
    } catch {}
    await sleep(250);
  }
  throw new Error('Chrome debug endpoint did not start');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${userDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--disable-extensions',
    '--disable-background-networking',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--window-size=1920,1080',
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  chrome.stderr.on('data', () => {});

  const targets = await waitEndpoint();
  const target = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, (m) => m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };
  const waitFor = async (expression, timeout, label) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      let v = false;
      try { v = await evaluate(expression); } catch {}
      if (v) return true;
      await sleep(140);
    }
    throw new Error(`Timeout waiting for ${label}`);
  };
  const metrics = (width, height, mobile) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile,
  });
  const navigate = async (query) => {
    await send('Page.navigate', { url: BASE + query });
    await sleep(250);
  };
  const stateMeta = () => evaluate(`(() => {
    const m=document.querySelector('main');
    const c=window.__L3_CTRL__;
    return {
      ready:m?.dataset.l3Ready ?? null,
      reality:m?.dataset.l3Reality ?? null,
      state:m?.dataset.l3State ?? null,
      switch:c?.state?.() ?? null,
      entrance:c?.entrance?.() ?? null,
      viewport:innerWidth+'x'+innerHeight,
      dpr:devicePixelRatio
    };
  })()`);
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    const meta = await stateMeta();
    manifest.push({ file: name, ...meta });
    console.log('captured', name, JSON.stringify(meta));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });

  /* ---------------- Desktop ---------------- */
  await metrics(1920, 1080, false);

  await navigate('?intro=full&delayAbove=14000');
  await waitFor('!!document.querySelector("canvas")', 30000, 'desktop loading canvas');
  await shot('01_loading_1920x1080.png');

  await waitFor('(() => { const e=window.__L3_CTRL__?.entrance?.(); return e && e.L>0 && e.s/e.L>0.45; })()', 60000, 'desktop tunnel mid');
  await shot('02_tunnel_1920x1080.png');

  await waitFor('(() => { const e=window.__L3_CTRL__?.entrance?.(); return e && e.L>0 && e.s>=e.L-23; })()', 60000, 'desktop gateway hold');
  await shot('03_gateway_1920x1080.png');

  await navigate('?intro=none');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1"', 60000, 'desktop Above ready');
  await sleep(1200);
  await shot('04_above_arrival_1920x1080.png');

  await evaluate('window.__L3_CTRL__.request("below")');
  await waitFor('(() => { const s=window.__L3_CTRL__.state(); return s.prep?.phase === "ready" || s.state.includes("BELOW_READY") || s.state.includes("TRANSITION"); })()', 60000, 'desktop Below prepared');
  await evaluate('window.__L3_CTRL__.seek(0.5)');
  await sleep(650);
  await shot('05_transition_mid_1920x1080.png');

  await evaluate('window.__L3_CTRL__.request("below")');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1" && document.querySelector("main")?.dataset.l3Reality === "below" && window.__L3_CTRL__.state().p === 1', 60000, 'desktop Below ready');
  await sleep(900);
  await shot('06_below_arrival_1920x1080.png');

  await navigate('?intro=none');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1"', 60000, 'desktop register Above ready');
  await evaluate('document.querySelector(".l3-cta").click()');
  await waitFor('!!document.querySelector(".l3-interest-dialog")', 10000, 'desktop register dialog');
  await sleep(400);
  await shot('07_register_above_1920x1080.png');

  await navigate('?intro=none&reality=below');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1" && document.querySelector("main")?.dataset.l3Reality === "below"', 60000, 'desktop register Below ready');
  await evaluate('document.querySelector(".l3-cta").click()');
  await waitFor('!!document.querySelector(".l3-interest-dialog")', 10000, 'desktop register dialog below');
  await sleep(400);
  await shot('08_register_below_1920x1080.png');

  /* ---------------- Mobile portrait ---------------- */
  await metrics(390, 844, true);

  await navigate('?intro=full&delayAbove=14000');
  await waitFor('!!document.querySelector("canvas")', 30000, 'mobile loading canvas');
  await shot('09_loading_390x844.png');

  await waitFor('(() => { const e=window.__L3_CTRL__?.entrance?.(); return e && e.L>0 && e.s/e.L>0.45; })()', 60000, 'mobile tunnel mid');
  await shot('10_tunnel_390x844.png');

  await waitFor('(() => { const e=window.__L3_CTRL__?.entrance?.(); return e && e.L>0 && e.s>=e.L-23; })()', 60000, 'mobile gateway hold');
  await shot('11_gateway_390x844.png');

  await navigate('?intro=none');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1"', 60000, 'mobile Above ready');
  await sleep(1200);
  await shot('12_above_arrival_390x844.png');

  await evaluate('window.__L3_CTRL__.request("below")');
  await waitFor('(() => { const s=window.__L3_CTRL__.state(); return s.prep?.phase === "ready" || s.state.includes("BELOW_READY") || s.state.includes("TRANSITION"); })()', 60000, 'mobile Below prepared');
  await evaluate('window.__L3_CTRL__.seek(0.5)');
  await sleep(650);
  await shot('13_transition_mid_390x844.png');

  await evaluate('window.__L3_CTRL__.request("below")');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1" && document.querySelector("main")?.dataset.l3Reality === "below" && window.__L3_CTRL__.state().p === 1', 60000, 'mobile Below ready');
  await sleep(900);
  await shot('14_below_arrival_390x844.png');

  await navigate('?intro=none&reality=below');
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1" && document.querySelector("main")?.dataset.l3Reality === "below"', 60000, 'mobile register Below ready');
  await evaluate('document.querySelector(".l3-cta").click()');
  await waitFor('!!document.querySelector(".l3-interest-dialog")', 10000, 'mobile register dialog below');
  await sleep(400);
  await shot('15_register_below_390x844.png');

  fs.writeFileSync(path.join(OUT, 'evidence_manifest.json'), JSON.stringify(manifest, null, 2));
  ws.close();
  chrome.kill('SIGTERM');
  console.log('done');
})().catch((err) => { console.error(err); process.exitCode = 1; });
