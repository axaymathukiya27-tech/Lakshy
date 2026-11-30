/* Design-review only: captures real Lakshya 3.0 WebGL frames at exact viewport sizes.
   Does not touch production source. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://127.0.0.1:4174/';
const OUT = __dirname;
const PORT = 9333;
const userDir = path.join(os.tmpdir(), 'lakshya-design-cdp-' + Date.now());

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitEndpoint() {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) return r.json();
    } catch {}
    await sleep(250);
  }
  throw new Error('Chrome debug endpoint did not start');
}

(async () => {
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
    BASE,
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  chrome.stderr.on('data', () => {});

  const targets = await waitEndpoint();
  const target = targets.find((t) => t.type === 'page');
  if (!target) throw new Error('No page target');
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
  const waitFor = async (expression, timeout = 45000, label = 'condition') => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      let v = false;
      try { v = await evaluate(expression); } catch {}
      if (v) return true;
      await sleep(180);
    }
    throw new Error(`Timeout waiting for ${label}`);
  };
  const hideUI = () => evaluate(`(() => {
    let s = document.getElementById('design-hide-ui');
    if (!s) { s = document.createElement('style'); s.id='design-hide-ui'; document.head.appendChild(s); }
    s.textContent = '.l3-kicker,.l3-title,.l3-cta,.l3-nav,.l3-loading,.l3-skip,.l3-hold,.l3-scrim{display:none!important}';
    return true;
  })()`);
  const shot = async (name) => {
    await sleep(450);
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    console.log('captured', name);
  };
  const setup = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await send('Page.enable');
    await send('Runtime.enable');
  };

  await setup(1920, 1080);
  await send('Page.navigate', { url: BASE + '?intro=none' });
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1"', 60000, 'above ready 1920');
  await hideUI();
  await shot('scene_above_1920x1080.png');

  await send('Page.navigate', { url: BASE + '?intro=none&reality=below' });
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1" && document.querySelector("main")?.dataset.l3Reality === "below"', 60000, 'below ready 1920');
  await hideUI();
  await shot('scene_below_1920x1080.png');

  await setup(390, 844);
  await send('Page.navigate', { url: BASE + '?intro=none' });
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1"', 60000, 'above ready 390');
  await hideUI();
  await shot('scene_above_390x844.png');

  await send('Page.navigate', { url: BASE + '?intro=none&reality=below' });
  await waitFor('document.querySelector("main")?.dataset.l3Ready === "1" && document.querySelector("main")?.dataset.l3Reality === "below"', 60000, 'below ready 390');
  await hideUI();
  await shot('scene_below_390x844.png');

  await setup(1920, 1080);
  await send('Page.navigate', { url: BASE + '?intro=full&delayAbove=14000' });
  await waitFor('!!window.__L3_CTRL__?.entrance && window.__L3_CTRL__.entrance().L > 0', 60000, 'tunnel ready');
  await hideUI();
  await waitFor('window.__L3_CTRL__.entrance().s / window.__L3_CTRL__.entrance().L > 0.5', 30000, 'tunnel mid');
  await shot('scene_tunnel_1920x1080.png');
  await waitFor('window.__L3_CTRL__.entrance().s >= window.__L3_CTRL__.entrance().L - 23', 30000, 'gateway hold');
  await shot('scene_gateway_1920x1080.png');

  await setup(390, 844);
  await send('Page.navigate', { url: BASE + '?intro=full&delayAbove=14000' });
  await waitFor('!!window.__L3_CTRL__?.entrance && window.__L3_CTRL__.entrance().L > 0', 60000, 'tunnel ready portrait');
  await hideUI();
  await waitFor('window.__L3_CTRL__.entrance().s / window.__L3_CTRL__.entrance().L > 0.5', 30000, 'tunnel mid portrait');
  await shot('scene_tunnel_390x844.png');
  await waitFor('window.__L3_CTRL__.entrance().s >= window.__L3_CTRL__.entrance().L - 23', 30000, 'gateway hold portrait');
  await shot('scene_gateway_390x844.png');

  ws.close();
  chrome.kill('SIGTERM');
  console.log('done');
})().catch((err) => { console.error(err); process.exitCode = 1; });
