/* Design-review only: captures the standalone interface prototype at exact sizes.
   Does not touch production source. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = __dirname;
const PROTO = path.join(ROOT, 'prototype', 'index.html');
const OUT = path.join(ROOT, 'evidence');
const PORT = 9444;
const userDir = path.join(os.tmpdir(), 'lakshya-design-proto-' + Date.now());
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
  const sceneDir = path.join(ROOT, 'assets', 'scene');
  fs.mkdirSync(sceneDir, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const file of fs.readdirSync(ROOT).filter((f) => /^scene_.*\.png$/.test(f))) {
    fs.copyFileSync(path.join(ROOT, file), path.join(sceneDir, file));
  }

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
    '--allow-file-access-from-files',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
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
  const settle = async () => {
    await evaluate(`Promise.all([document.fonts.ready, new Promise(r => { const im=[...document.images]; if(im.every(i=>i.complete)) return r(); let n=0; im.forEach(i=>i.addEventListener('load',()=>{if(++n===im.length)r()},{once:true})); setTimeout(r,3000); })])`);
    await sleep(450);
  };
  const shot = async (name, full = false) => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, fromSurface: true });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    console.log('captured', name);
  };
  const metrics = async (width, height, mobile) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  };
  const loadProto = async () => {
    await send('Page.navigate', { url: 'file:///' + PROTO.replace(/\\/g, '/') });
    await settle();
  };
  const goto = async (section) => {
    await evaluate(`document.getElementById('${section}').scrollIntoView({behavior:'auto',block:'start'})`);
    await sleep(550);
  };

  await send('Page.enable');
  await send('Runtime.enable');

  /* Desktop */
  await metrics(1920, 1080, false);
  await loadProto();
  await goto('above-arrival');
  await shot('desktop_full_1920.png', true);
  for (const section of [
    'above-arrival', 'ground-truth', 'discipline-register', 'field-notes',
    'descent', 'below-arrival', 'submerged-record', 'protocol-register',
    'depth-notes', 'register', 'footer',
  ]) {
    await goto(section);
    await shot(`desktop_${section}_1920x1080.png`);
  }

  /* Navigation and registration interactions */
  await goto('above-arrival');
  await evaluate(`document.querySelector('[data-open-index]').click()`);
  await sleep(650);
  await shot('desktop_nav_index_1920x1080.png');
  await evaluate(`document.querySelector('[data-close-index]').click()`);
  await sleep(450);
  await evaluate(`document.querySelector('.register-trigger').click()`);
  await sleep(650);
  await shot('desktop_register_form_1920x1080.png');
  await evaluate(`document.getElementById('interest-form').requestSubmit()`);
  await sleep(350);
  await shot('desktop_register_errors_1920x1080.png');
  await evaluate(`(() => {
    const f=document.getElementById('interest-form');
    f.elements.fullName.value='Aarav Patel';
    f.elements.email.value='aarav.patel@ldce.ac.in';
    f.elements.phone.value='9876543210';
    f.elements.institution.value='L. D. College of Engineering';
    f.elements.consent.checked=true;
    f.requestSubmit();
  })()`);
  await sleep(450);
  await shot('desktop_register_success_1920x1080.png');
  await evaluate(`document.querySelector('.dossier-success [data-close-register]').click()`);

  /* Mobile — separate art direction */
  await metrics(390, 844, true);
  await loadProto();
  await goto('above-arrival');
  await shot('mobile_full_390.png', true);
  for (const section of [
    'passage', 'gateway', 'above-arrival', 'ground-truth',
    'discipline-register', 'field-notes', 'descent', 'below-arrival',
    'submerged-record', 'depth-notes', 'register', 'footer',
  ]) {
    await goto(section);
    await shot(`mobile_${section}_390x844.png`);
  }
  await goto('above-arrival');
  await evaluate(`document.querySelector('.mobile-dock [data-open-index]').click()`);
  await sleep(650);
  await shot('mobile_nav_index_390x844.png');
  await evaluate(`document.querySelector('[data-close-index]').click()`);
  await sleep(400);
  await evaluate(`document.querySelector('.mobile-dock [data-dock="register"]').click()`);
  await sleep(650);
  await shot('mobile_register_form_390x844.png');

  /* Evidence boards */
  await metrics(1920, 1080, false);
  for (const board of ['comparison.html', 'sequence_gateway.html', 'sequence_descent.html']) {
    await send('Page.navigate', { url: 'file:///' + path.join(OUT, board).replace(/\\/g, '/') });
    await settle();
    await shot('board_' + board.replace('.html', '') + '.png');
  }

  ws.close();
  chrome.kill('SIGTERM');
  console.log('done');
})().catch((err) => { console.error(err); process.exitCode = 1; });
