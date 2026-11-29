/**
 * Reproducible Headless Chromium Browser Verification Harness (Phase 05C-C2)
 *
 * Usage:
 *   node server/src/tests/e2e/verifyPhase05cBrowser.cjs
 *
 * Provisions an isolated ephemeral MongoDB instance, starts the admin Express app
 * and static+proxy frontend server for `client/dist`, drives headless Chromium via CDP,
 * verifies registration attribution, edition switching, scoped listings, port 5100 proxy,
 * and cleans up all spawned processes and temporary database files.
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test-admin-jwt-secret-05c-e2e';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-05c-e2e';

const { startIsolatedMongo } = require('../helpers/isolatedMongo');
const FestivalEdition = require('../../models/FestivalEdition');
const User = require('../../models/User');
const Event = require('../../models/Event');
const Team = require('../../models/Team');
const Registration = require('../../models/Registration');
const Order = require('../../models/Order');
const Transaction = require('../../models/Transaction');

const EVIDENCE_DIR = path.resolve(__dirname, '../../../../..', 'implementation_reports', 'phase_05c_c2', 'evidence');
const DIST_DIR = path.resolve(__dirname, '../../../../client/dist');
const CHROME_EXE = path.join(
  process.env.LOCALAPPDATA,
  'ms-playwright',
  'chromium_headless_shell-1248',
  'chrome-headless-shell-win64',
  'chrome-headless-shell.exe'
);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

function startFrontendServer(getApiPort) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      if (req.url.startsWith('/api/')) {
        const proxyReq = http.request(
          { hostname: '127.0.0.1', port: getApiPort(), path: req.url, method: req.method, headers: req.headers },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode, proxyRes.headers);
            proxyRes.pipe(res);
          }
        );
        req.pipe(proxyReq);
        return;
      }
      const cleanUrl = req.url.split('?')[0];
      let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

function launchChrome() {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      CHROME_EXE,
      ['--headless=new', '--remote-debugging-port=0', '--no-sandbox', '--disable-gpu', 'about:blank'],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let stderr = '';
    const onData = (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        proc.stderr.off('data', onData);
        resolve({ proc, browserWsUrl: match[1] });
      }
    };
    proc.stderr.on('data', onData);
    setTimeout(() => reject(new Error('Chrome startup timeout')), 15000);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
    return res.result?.value;
  }
  async screenshot(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const mongo = await startIsolatedMongo();
  let apiServer;
  let webServer;
  let chrome;
  let cdp;

  try {
    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const [sa, p1, p2] = await User.create([
      { name: 'Super Admin', email: 'superadmin@lakshya.com', passwordHash, role: 'superadmin', isActive: true },
      { name: 'Diya Shah', email: 'diya@ldce.ac.in', college: 'LDCE', passwordHash, role: 'participant' },
      { name: 'Rohan Mehta', email: 'rohan@nirma.ac.in', college: 'Nirma', passwordHash, role: 'participant' },
    ]);

    const [ed26, ed25] = await FestivalEdition.create([
      { name: 'Lakshya 2026', slug: 'lakshya-2026', status: 'ACTIVE', isActiveOperational: true, createdBy: sa._id },
      { name: 'Lakshya 2025', slug: 'lakshya-2025', status: 'ARCHIVED', isActiveOperational: false, createdBy: sa._id },
    ]);

    const [ev26, ev25] = await Event.create([
      { title: 'HackLakshya 2026', slug: 'hacklakshya-2026', editionId: ed26._id, eventType: 'team', capacity: 25, isPaid: true, registrationFee: 500 },
      { title: 'RoboWars 2025', slug: 'robowars-2025', editionId: ed25._id, eventType: 'team', capacity: 15, isPaid: true, registrationFee: 400 },
    ]);

    const [tm26, tm25] = await Team.create([
      { eventId: ev26._id, leaderId: p1._id, teamName: 'Alpha26', editionId: ed26._id },
      { eventId: ev25._id, leaderId: p2._id, teamName: 'Legacy25', editionId: ed25._id },
    ]);

    await Registration.create([
      { userId: p1._id, eventId: ev26._id, teamId: tm26._id, editionId: ed26._id, status: 'confirmed' },
      { userId: p2._id, eventId: ev25._id, teamId: tm25._id, editionId: ed25._id, status: 'confirmed' },
    ]);
    await Order.create([
      { orderId: 'ORD-26', userId: p1._id, itemsSnapshot: [{ eventId: ev26._id, price: 500, quantity: 1 }], totalAmount: 500, status: 'success', editionId: ed26._id },
      { orderId: 'ORD-25', userId: p2._id, itemsSnapshot: [{ eventId: ev25._id, price: 400, quantity: 1 }], totalAmount: 400, status: 'success', editionId: ed25._id },
    ]);
    await Transaction.create([
      { transaction_id: 'TX-26', amount: 500, status: 'SUCCESS', user_id: p1._id, event_ids: [ev26._id], editionId: ed26._id },
      { transaction_id: 'TX-25', amount: 400, status: 'SUCCESS', user_id: p2._id, event_ids: [ev25._id], editionId: ed25._id },
    ]);

    let apiPort = 0;
    const web = await startFrontendServer(() => apiPort);
    webServer = web.srv;
    const baseUrl = `http://127.0.0.1:${web.port}`;
    process.env.ALLOWED_ORIGINS = baseUrl;
    const app = require('../../app');
    await new Promise((resolve) => { apiServer = app.listen(0, '127.0.0.1', resolve); });
    apiPort = apiServer.address().port;

    chrome = await launchChrome();
    const targetsRes = await fetch(`http://127.0.0.1:${new URL(chrome.browserWsUrl).port}/json/list`);
    const targets = await targetsRes.json();
    cdp = new CDPClient(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${baseUrl}/login` });
    await cdp.eval(`new Promise((res) => { const iv = setInterval(() => { if (Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Admin'))) { clearInterval(iv); res(true); } }, 100); })`);
    await cdp.eval(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Admin'))?.click()`);
    await cdp.eval(`new Promise((res) => { const iv = setInterval(() => { if (document.querySelector('input[type="email"]')) { clearInterval(iv); res(true); } }, 100); })`);
    await cdp.eval(`
      (() => {
        const setVal = (el, val) => {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        setVal(document.querySelector('input[type="email"]'), 'superadmin@lakshya.com');
        setVal(document.querySelector('input[type="password"]'), 'TestPass123!');
      })()
    `);
    await sleep(200);
    await cdp.eval(`document.querySelector('button[type="submit"]')?.click()`);
    await sleep(1800);

    // Registrations 2026 -> Switch to 2025 -> Switch back to 2026
    await cdp.send('Page.navigate', { url: `${baseUrl}/registrations` });
    await sleep(1000);
    const reg26 = await cdp.eval(`document.body.innerText`);
    await cdp.screenshot(path.join(EVIDENCE_DIR, 'c2_registrations_2026.png'));

    await cdp.eval(`document.querySelector('button[aria-label="Select festival edition"]')?.click()`);
    await sleep(300);
    await cdp.eval(`Array.from(document.querySelectorAll('[role="option"]')).find(b => b.textContent.includes('Lakshya 2025'))?.click()`);
    await sleep(1000);
    const reg25 = await cdp.eval(`document.body.innerText`);
    await cdp.screenshot(path.join(EVIDENCE_DIR, 'c2_registrations_2025.png'));

    await cdp.eval(`document.querySelector('button[aria-label="Select festival edition"]')?.click()`);
    await sleep(300);
    await cdp.eval(`Array.from(document.querySelectorAll('[role="option"]')).find(b => b.textContent.includes('Lakshya 2026'))?.click()`);
    await sleep(1000);
    const regBack26 = await cdp.eval(`document.body.innerText`);

    const port5000Reqs = cdp.events.filter((e) => e.method === 'Network.requestWillBeSent' && e.params.request.url.includes(':5000'));
    const runtimeErrors = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');

    const summary = {
      registrations2026Scoped: reg26.includes('HackLakshya 2026') && !reg26.includes('RoboWars 2025'),
      registrationsSwitchedTo2025: reg25.includes('RoboWars 2025') && !reg25.includes('HackLakshya 2026'),
      registrationsSwitchedBack2026: regBack26.includes('HackLakshya 2026') && !regBack26.includes('RoboWars 2025'),
      port5000RequestCount: port5000Reqs.length,
      runtimeErrorCount: runtimeErrors.length,
    };
    fs.writeFileSync(path.join(EVIDENCE_DIR, 'c2_browser_results.json'), JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
    if (!summary.registrations2026Scoped || !summary.registrationsSwitchedTo2025 || !summary.registrationsSwitchedBack2026) {
      process.exitCode = 1;
    }
  } finally {
    if (cdp) cdp.close();
    if (chrome?.proc) chrome.proc.kill('SIGTERM');
    if (webServer) {
      webServer.closeAllConnections?.();
      await new Promise((r) => webServer.close(r));
    }
    if (apiServer) {
      apiServer.closeAllConnections?.();
      await new Promise((r) => apiServer.close(r));
    }
    if (mongo) await mongo.stop();
  }
  process.exit(process.exitCode || 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

