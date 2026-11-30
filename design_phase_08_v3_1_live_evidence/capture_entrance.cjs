/* V3.1 live evidence: records the real browser entrance with CDP screencast and encodes MP4.
   Evidence only. Does not modify production source, database, Git state or deployment. */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = (process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://127.0.0.1:4176/').replace(/\/$/, '');
const LABEL = process.argv.includes('--label') ? process.argv[process.argv.indexOf('--label') + 1] : 'baseline';
const OUT = path.resolve(__dirname, LABEL);
const PORT = process.argv.includes('--port') ? Number(process.argv[process.argv.indexOf('--port') + 1]) : 9611 + Math.floor(Math.random() * 300);
const FFMPEG = spawnSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).stdout.trim();
if (!FFMPEG || !fs.existsSync(FFMPEG)) throw new Error('imageio-ffmpeg binary not available');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CASES = [
  { id: 'desktop_full', w: 1920, h: 1080, dpr: 1, mobile: false, query: '?intro=full', stop: 'done' },
  { id: 'mobile_full', w: 390, h: 844, dpr: 1, mobile: true, query: '?intro=full', stop: 'done' },
  { id: 'desktop_hold', w: 1920, h: 1080, dpr: 1, mobile: false, query: '?intro=full&delayAbove=14000', stop: 'hold' },
  { id: 'mobile_hold', w: 390, h: 844, dpr: 1, mobile: true, query: '?intro=full&delayAbove=14000', stop: 'hold' },
];

async function waitEndpoint() {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) return (await r.json()).find((t) => t.type === 'page');
    } catch {}
    await sleep(250);
  }
  throw new Error('Chrome debug endpoint did not start');
}

function encode(frames, dir, navSec, c) {
  const inputPath = path.join(dir, 'capture_input.json');
  fs.writeFileSync(inputPath, JSON.stringify({ navSec, frames }, null, 2));
  const prepPy = `
import json, os, shutil, sys
from PIL import Image
p, nav, w, h = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
data = json.load(open(p + '/capture_input.json'))
out = []
for f in data['frames']:
    if f['t'] < nav - 0.08: continue
    src = p + '/frames/' + f['file']
    try:
        with Image.open(src) as im: size = im.size
    except Exception: continue
    if size != (w, h): continue
    name = 'k_%04d.jpg' % len(out)
    shutil.copyfile(src, p + '/frames/' + name)
    out.append({'file': name, 't': f['t']})
json.dump(out, open(p + '/kept.json', 'w'))
`;
  const prep = spawnSync('python', ['-c', prepPy, dir, String(navSec), String(c.w), String(c.h)], { encoding: 'utf8' });
  if (prep.status !== 0) throw new Error(prep.stderr || 'frame preparation failed');
  const kept = JSON.parse(fs.readFileSync(path.join(dir, 'kept.json'), 'utf8'));
  if (kept.length < 8) throw new Error(`only ${kept.length} frames captured at ${c.w}x${c.h}`);
  const listPath = path.join(dir, 'frames', 'concat.txt');
  const esc = (p) => p.replace(/\\/g, '/').replace(/'/g, "'\\''");
  const lines = [];
  for (let i = 0; i < kept.length; i++) {
    lines.push(`file '${esc(path.join(dir, 'frames', kept[i].file))}'`);
    const dur = i + 1 < kept.length ? Math.max(1 / 60, Math.min(0.25, kept[i + 1].t - kept[i].t)) : 0.1;
    lines.push(`duration ${dur.toFixed(4)}`);
  }
  lines.push(`file '${esc(path.join(dir, 'frames', kept[kept.length - 1].file))}'`);
  fs.writeFileSync(listPath, lines.join('\n'));
  const keptNames = kept.map((f) => f.file);
  const durationS = kept.reduce((a, f, i) => i ? a + Math.max(1 / 60, Math.min(0.25, f.t - kept[i - 1].t)) : a, 0);
  fs.writeFileSync(path.join(dir, 'capture.json'), JSON.stringify({ keptFrames: keptNames, durationS }, null, 2));

  const py = `
import json, sys
from PIL import Image, ImageStat, ImageChops
p = sys.argv[1]
data = json.load(open(p + '/capture.json'))
files = data['keptFrames']
imgs = [Image.open(p + '/frames/' + f).convert('RGB') for f in files]
std = [sum(ImageStat.Stat(i).stddev) / 3 for i in imgs]
diffs = [sum(ImageStat.Stat(ImageChops.difference(imgs[i], imgs[i + 1])).mean) / 3 for i in range(len(imgs) - 1)]
print(json.dumps({
  'frames': len(imgs),
  'durationS': round(data['durationS'], 2),
  'renderedFramePercent': round(sum(1 for v in std if v > 18) / len(std) * 100, 1),
  'movingFramePercent': round(sum(1 for v in diffs if v > 0.35) / max(1, len(diffs)) * 100, 1),
  'firstMidLastStddev': [round(std[0], 1), round(std[len(std) // 2], 1), round(std[-1], 1)],
  'firstVsLastMeanDiff': round(sum(ImageStat.Stat(ImageChops.difference(imgs[0], imgs[-1])).mean) / 3, 2),
}))`;
  const check = spawnSync('python', ['-c', py, dir], { encoding: 'utf8' });
  if (check.status !== 0) throw new Error(check.stderr || 'frame validation failed');
  const validation = JSON.parse(check.stdout.trim());
  const mp4 = path.join(dir, 'entrance.mp4');
  const r = spawnSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-fps_mode', 'vfr', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.slice(-2000)}`);
  return { ...validation, mp4: path.basename(mp4), keptFrames: keptNames, durationS };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `lakshya-v31-${LABEL}-`));
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions',
    '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--window-size=1920,1080', 'about:blank',
  ], { stdio: 'ignore' });
  const target = await waitEndpoint();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let id = 0;
  const pending = new Map();
  const errors = [];
  const frameListeners = new Set();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'exception');
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 500));
    for (const listener of frameListeners) listener(m);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const state = () => evaluate(`(() => {
    const m = document.querySelector('main'); const e = window.__L3_CTRL__?.entrance?.();
    return { ready: m?.dataset.l3Ready ?? null, reality: m?.dataset.l3Reality ?? null, state: m?.dataset.l3State ?? null,
      entrance: e ? { tau: e.tau, s: e.s, T: e.T, L: e.L, done: e.done, ready: e.ready } : null };
  })()`);

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  const summary = [];
  try {
    for (const c of CASES) {
      const dir = path.join(OUT, c.id);
      fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
      await send('Emulation.setDeviceMetricsOverride', { width: c.w, height: c.h, deviceScaleFactor: c.dpr, mobile: c.mobile });
      if (c.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      let frames = [];
      const onFrame = (m) => {
        if (m.method !== 'Page.screencastFrame' || !m.params?.data) return;
        const f = path.join(dir, 'frames', `${String(frames.length).padStart(4, '0')}.jpg`);
        fs.writeFileSync(f, Buffer.from(m.params.data, 'base64'));
        frames.push({ file: path.basename(f), t: m.params.metadata.timestamp });
        send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
      };
      frameListeners.add(onFrame);
      await send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: c.w, maxHeight: c.h, everyNthFrame: 1 });
      await send('Page.navigate', { url: `${BASE}/${c.query}` });
      const navSec = Date.now() / 1000;
      const t0 = Date.now();
      let last = null;
      let holdShot = null;
      while (Date.now() - t0 < 70000) {
        await sleep(120);
        last = await state();
        if (c.stop === 'hold' && last.entrance && last.entrance.L > 0 && last.entrance.s >= last.entrance.L - 23) {
          await sleep(900);
          const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
          fs.writeFileSync(path.join(dir, 'gateway_hold.png'), Buffer.from(shot.data, 'base64'));
          holdShot = await state();
          await sleep(1200);
          break;
        }
        if (c.stop === 'done' && last.state === 'ABOVE_READY' && last.ready === '1' && last.entrance?.done) {
          await sleep(1400);
          last = await state();
          break;
        }
      }
      await send('Page.stopScreencast');
      frameListeners.delete(onFrame);
      const result = encode(frames, dir, navSec, c);
      const manifest = { id: c.id, viewport: `${c.w}x${c.h}`, dpr: c.dpr, mobile: c.mobile, url: `${BASE}/${c.query}`, stop: c.stop, wallMs: Date.now() - t0, last, holdShot, errors: [...errors], ...result };
      fs.writeFileSync(path.join(dir, 'capture.json'), JSON.stringify(manifest, null, 2));
      summary.push(manifest);
      console.log(c.id, result.frames, 'frames', result.durationS, 's', 'rendered', result.renderedFramePercent + '%', 'moving', result.movingFramePercent + '%', errors.length ? `${errors.length} errors` : 'no errors');
      errors.length = 0;
    }
    fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ label: LABEL, base: BASE, cases: summary }, null, 2));
    console.log('done', OUT);
  } finally {
    ws.close();
    chrome.kill('SIGTERM');
    await sleep(500);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  }
})().catch((err) => { console.error(err); process.exitCode = 1; });
