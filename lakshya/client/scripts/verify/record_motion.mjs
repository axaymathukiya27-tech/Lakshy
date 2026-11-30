// Records a short real-browser capture of the landing (CDP screencast) while the pointer sweeps,
// and assembles it into an animated WebP with Pillow (python). No npm dependencies.
// Usage (from client/, preview on 4173): node scripts/verify/record_motion.mjs [--url ...] [--out <dir>] [--seconds 8] [--query reality=below]
// Fails if the captured frames are blank (loading screen) or static.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]);
  return acc;
}, []));
const CLIENT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = (args.url || 'http://localhost:4173').replace(/\/$/, '');
const SECONDS = Number(args.seconds || 8);
// --actions "below@800,above@4200": clicks the real switcher buttons at those times (ms after capture start).
const ACTIONS = String(args.actions || '').split(',').filter(Boolean).map((a) => { const [label, at] = a.split('@'); return { label: label[0].toUpperCase() + label.slice(1), at: +at, done: false }; });
// --entrance: record from navigation through arrival (first-visit tunnel); --seen: repeat visitor; --rm: reduced motion.
const ENTRANCE = !!args.entrance;
const W = +(args.w || 1280), H = +(args.h || 720), DPR = +(args.dpr || 1);
const OUT = path.resolve(args.out || path.join(CLIENT, 'verification-runs', `recording-${new Date().toISOString().replace(/[:.]/g, '-')}`));
const FRAMES = path.join(OUT, 'frames');
fs.mkdirSync(FRAMES, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya3-rec-'));
const chrome = spawn(args.chrome || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, `--window-size=${W},${H}`, '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
let port;
for (let i = 0; i < 50 && !port; i++) { await sleep(200); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 1; const pending = new Map(); const frames = [];
const send = (method, params = {}) => new Promise((resolve) => { const i = id++; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); return; }
  if (m.method === 'Page.screencastFrame') {
    const f = path.join(FRAMES, `${String(frames.length).padStart(4, '0')}.jpg`);
    fs.writeFileSync(f, Buffer.from(m.params.data, 'base64'));
    frames.push({ file: path.basename(f), t: m.params.metadata.timestamp });
    send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
  }
});
try {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: W < 1000 });
  if (W < 1000) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const QUERY = args.query ? `?${args.query}` : '';
  if (args.seen) await send('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('lakshya3_intro_seen_v1', '1'); } catch (e) {}" });
  if (args.rm) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (ENTRANCE) await send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: Math.min(1280, W * DPR), maxHeight: Math.min(1280, H * DPR), everyNthFrame: 1 });
  await send('Page.navigate', { url: `${BASE}/${QUERY}` });
  for (let i = 0; i < 600 && !ENTRANCE; i++) {
    await sleep(100);
    const r = await send('Runtime.evaluate', { expression: QUERY.includes('reality=below') ? `!!document.querySelector('[data-l3-below="ready"]')` : `!!document.querySelector('[data-l3-ready="1"]')`, returnByValue: true });
    if (r?.result?.value) break;
  }
  if (ENTRANCE) { // run until the entrance has finished (or skipped), plus a settle
    const t0e = Date.now();
    let doneAt = 0;
    while (Date.now() - t0e < 30000) {
      await sleep(100);
      const r = await send('Runtime.evaluate', { expression: `(() => { const m = document.querySelector('main'); return m ? m.dataset.l3State + ':' + m.dataset.l3Ready : ''; })()`, returnByValue: true });
      if (r?.result?.value === 'ABOVE_READY:1' && !doneAt) doneAt = Date.now();
      if (doneAt && Date.now() - doneAt > 1800) break;
      for (const a of ACTIONS) if (!a.done && Date.now() - t0e >= a.at) { a.done = true; await send('Runtime.evaluate', { expression: a.label === 'Skip' ? `document.querySelector('.l3-skip')?.click()` : `[...document.querySelectorAll('[aria-label="Dimension switcher"] button')].find((x) => x.textContent.trim() === '${a.label}')?.click()` }); }
    }
    await send('Page.stopScreencast');
  } else if (ACTIONS.length) { // wait for background Below preparation so the recording shows the journey, not a wait
    for (let i = 0; i < 200; i++) { await sleep(100); const r = await send('Runtime.evaluate', { expression: `document.querySelector('main').dataset.l3State`, returnByValue: true }); if (r?.result?.value === 'ABOVE_READY' && i > 60) break; }
  }
  if (!ENTRANCE) await send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: Math.min(1280, W * DPR), maxHeight: Math.min(1280, H * DPR), everyNthFrame: 1 });
  const t0 = Date.now();
  while (!ENTRANCE && Date.now() - t0 < SECONDS * 1000) { // slow pointer sweep left -> right -> left
    const p = (Date.now() - t0) / (SECONDS * 1000);
    for (const a of ACTIONS) {
      if (!a.done && Date.now() - t0 >= a.at) {
        a.done = true;
        if (W < 1000) { // tap on touch viewports
          const r = await send('Runtime.evaluate', { expression: `(() => { const b = [...document.querySelectorAll('[aria-label="Dimension switcher"] button')].find((x) => x.textContent.trim() === '${a.label}').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`, returnByValue: true });
          const [x, y] = r.result.value;
          await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await send('Runtime.evaluate', { expression: `[...document.querySelectorAll('[aria-label="Dimension switcher"] button')].find((x) => x.textContent.trim() === '${a.label}').click()` });
        }
      }
    }
    if (W < 1000) { await sleep(50); continue; } // no mouse on touch viewports
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 640 + Math.sin(p * Math.PI * 2) * 560, y: 360 + Math.sin(p * Math.PI * 4) * 140 });
    await sleep(50);
  }
  if (!ENTRANCE) await send('Page.stopScreencast');
} finally {
  ws.close(); chrome.kill(); await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(frames));
const py = `
import json, sys
from PIL import Image, ImageStat
out, frames = sys.argv[1], json.load(open(sys.argv[1] + '/frames.json'))
imgs = [Image.open(out + '/frames/' + f['file']).convert('RGB') for f in frames]
# blue-green dominance per frame: > 0 reads as Below (water), < 0 as Above (air)
water = [round((ImageStat.Stat(i).mean[2] + ImageStat.Stat(i).mean[1]) / 2 - ImageStat.Stat(i).mean[0], 1) for i in imgs]
durs = [max(20, int((frames[i + 1]['t'] - frames[i]['t']) * 1000)) for i in range(len(frames) - 1)] + [100]
imgs[0].save(out + '/motion.webp', save_all=True, append_images=imgs[1:], duration=durs, loop=0, quality=72, method=4)
print(len(imgs), 'frames', round(sum(durs) / 1000, 1), 's')
from PIL import ImageStat, ImageChops
sd = [round(sum(ImageStat.Stat(i).stddev) / 3, 1) for i in (imgs[0], imgs[len(imgs) // 2], imgs[-1])]
diff = round(sum(ImageStat.Stat(ImageChops.difference(imgs[0], imgs[-1])).mean) / 3, 2)
print('validation: frame stddev', sd, '(blank/loading ~0-12); first-vs-last mean diff', diff, '(static ~0)')
print('water-tint timeline (every 10th frame):', water[::10])
sd_all = [sum(ImageStat.Stat(i).stddev) / 3 for i in imgs]
frac = sum(1 for v in sd_all if v > 20) / len(sd_all)
steps = [sum(ImageStat.Stat(ImageChops.difference(imgs[k], imgs[k + 1])).mean) / 3 for k in range(0, len(imgs) - 1)]
moving = sum(1 for v in steps if v > 0.4) / max(1, len(steps))
print('validation: rendered frames', round(frac * 100), '%, frames that changed vs previous', round(moving * 100), '%')
assert frac >= 0.75 and diff > 0.5 and moving >= 0.5, 'recording looks empty, mostly loading screen, or static'
`;
const r = spawnSync('python', ['-c', py, OUT], { encoding: 'utf8' });
console.log(r.stdout || r.stderr, `Recording: ${path.join(OUT, 'motion.webp')}`);
