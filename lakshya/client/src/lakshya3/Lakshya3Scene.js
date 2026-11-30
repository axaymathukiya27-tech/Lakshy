import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { loadCriticalAssets, loadDeferredAssets } from './assets.js';
import { createMeridianAstrolabe } from './sculpture.js';
import { buildAboveArchitecture, makeSky } from './architecture.js';
import { detectTier, QualityGovernor } from './quality.js';
import { createTunnel, createTunnelEnvScene } from './tunnel.js';
import { entranceMode, buildTimeline, curvatureRadius } from './entrance.js';
import { MEDIUM, patchUnderwater } from './underwater.js';
import { createCrossing, LENS } from './crossing.js';

// Telemetry + camera presets only in dev or explicit verification builds
// (VITE_LAKSHYA3_VERIFY=true npm run build). Normal production builds ship neither.
export const VERIFY = import.meta.env.DEV || import.meta.env.VITE_LAKSHYA3_VERIFY === 'true';

const yieldFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function verifyPreset(reality) {
  if (!VERIFY) return null;
  const q = new URLSearchParams(window.location.search);
  const presets = {
    arch: { fov: 40, pos: [-1.6, 2.4, 9.6], target: [-10.5, 3.4, -1.5] },
    sculpture: { fov: 36, pos: [2.4, 2.5, 6.6], target: [0, 3.0, 0] },
    material: { fov: 36, pos: [-4.8, 1.5, 8.4], target: [-8.6, 0.9, 2.2] },
    water: { fov: 42, pos: [4.5, 1.25, 10.5], target: [0, 0.4, -2.0] },
    depth: { fov: 48, pos: [9.5, 4.2, 22.5], target: [-4.0, 3.0, -10.0] },
    // Below
    'b-arch': { fov: 44, pos: [-3.0, -4.2, 9.0], target: [-11.5, -3.8, -0.5] },
    'b-spire': { fov: 40, pos: [3.2, -4.6, 7.4], target: [0, -4.4, 0] },
    'b-caustics': { fov: 46, pos: [6.5, -6.6, 2.0], target: [3.0, -10.2, -9.0] },
    'b-depth': { fov: 52, pos: [10.0, -3.2, 20.0], target: [-2.0, -7.5, -18.0] },
    'b-path': { fov: 48, pos: [1.2, -6.8, -6.0], target: [2.0, -6.0, -40.0] },
    'b-surface': { fov: 70, pos: [3.0, -7.5, 12.0], target: [-1.0, -0.5, -4.0] },
  };
  const key = q.get('closeup');
  const belowView = q.get('reality') === 'below';
  if (presets[key]) return key.startsWith('b-') === (reality === 'below') ? presets[key] : null;
  if (q.get('altview') === '1' && belowView !== (reality === 'below')) return null;
  if (q.get('altview') === '1') return q.get('reality') === 'below'
    ? { fov: 50, pos: [-9.0, -3.6, 15.5], target: [4.0, -7.0, -10.0] }
    : { fov: 46, pos: [-5.5, 2.6, 18.5], target: [3.5, 3.0, -4.0] };
  return null;
}

// Composition per aspect: the spire stays the anchor, the loggia frames the left, the headlands
// and cliffs read behind; portrait views pull back and look slightly up instead of cropping.
function cameraConfig(w, h, reality = 'above') {
  const preset = verifyPreset(reality);
  if (preset) return preset;
  const a = w / Math.max(1, h);
  if (reality === 'below') {
    // Below: eye ~4.5 m under the surface, looking down the processional path with the hanging
    // loggia on the left and the inverted spire as the anchor; portrait pulls back and down.
    if (a < 0.72) return { fov: 64, pos: [2.6, -4.0, 21.0], target: [-1.8, -6.4, -6.0] };
    if (a < 1.05) return { fov: 56, pos: [3.4, -4.1, 20.0], target: [-1.6, -6.4, -7.0] };
    if (h < 500 && a > 1.5) return { fov: 52, pos: [4.6, -4.3, 18.0], target: [-1.4, -6.0, -7.0] };
    if (a < 1.45) return { fov: 50, pos: [4.4, -4.3, 18.5], target: [-1.5, -6.2, -7.0] };
    if (a > 2.1) return { fov: 42, pos: [5.6, -4.4, 19.0], target: [-1.2, -6.0, -8.0] };
    return { fov: 50, pos: [5.0, -3.4, 18.0], target: [-0.8, -5.0, -12.0] };
  }
  if (a < 0.72) return { fov: 60, pos: [2.4, 3.6, 22.5], target: [-2.4, 2.4, -4.0] }; // phone portrait
  if (a < 1.05) return { fov: 52, pos: [3.4, 3.2, 21.0], target: [-2.2, 2.8, -4.5] }; // tablet portrait
  if (h < 500 && a > 1.5) return { fov: 50, pos: [4.0, 2.3, 18.0], target: [-2.2, 3.2, -3.5] }; // phone landscape
  if (a < 1.45) return { fov: 48, pos: [3.6, 2.45, 18.5], target: [-2.2, 3.3, -3.5] }; // 4:3
  if (a > 2.1) return { fov: 40, pos: [5.0, 2.6, 18.5], target: [-2.4, 3.1, -4.5] }; // ultrawide
  return { fov: 45, pos: [6.0, 2.7, 19.5], target: [-1.5, 3.3, -6.0] }; // 16:9 / 16:10
}

async function compileFor(renderer, object, camera, target, scene = null) {
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  const p = renderer.compileAsync(object, camera, scene);
  renderer.setRenderTarget(prev);
  await p;
}

// PMREM's filter shaders otherwise compile synchronously inside fromEquirectangular() (measured
// ~2 s on ANGLE/D3D11). Pre-compile them in parallel (KHR_parallel_shader_compile) while the
// rest of the assets download. Uses PMREMGenerator internals of three r183; skipped if absent.
async function warmPmrem(renderer, pmrem, equirectWidth) {
  if (typeof pmrem._setSize !== 'function' || typeof pmrem._allocateTargets !== 'function') return;
  pmrem._setSize(equirectWidth / 4);
  const rt = pmrem._allocateTargets();
  const g = new THREE.Group();
  // Only the filter programs that fromScene() uses (the equirect converter is no longer needed).
  for (const m of [pmrem._ggxMaterial, pmrem._blurMaterial]) if (m) g.add(new THREE.Mesh(new THREE.BufferGeometry(), m));
  await compileFor(renderer, g, new THREE.OrthographicCamera(), rt);
  g.children.forEach((m) => m.geometry.dispose());
  rt.dispose();
}

// Shadow-pass depth programs (map / no map, mesh / instanced, back-side) pre-compiled the same way.
async function warmShadowPrograms(renderer, camera, sampleMap, alphaMap) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry();
  const variants = [{}, { map: sampleMap }];
  if (alphaMap) variants.push({ map: alphaMap, alphaTest: 0.5 });
  for (const v of variants) {
    const mat = new THREE.MeshDepthMaterial({ side: THREE.BackSide, ...v });
    g.add(new THREE.Mesh(geo, mat), new THREE.InstancedMesh(geo, mat, 1));
  }
  const rt = new THREE.WebGLRenderTarget(4, 4);
  await compileFor(renderer, g, camera, rt);
  rt.dispose();
  geo.dispose();
  g.children.forEach((m) => m.material.dispose());
}

/**
 * Starts the Above scene. Returns a dispose function immediately; the scene initialises
 * progressively and reports real phases through the callbacks.
 */
export function initLakshya3Scene(container, { onPhase, onReady, onReality, onSwitch, onDepth, onEntrance, onContextLost, onError } = {}) {
  let disposed = false;
  let cleanup = () => {};
  const controller = {
    skip: () => {}, // skips the entrance (replaced once it exists)
    request: () => {}, // replaced once the scene is interactive
    dispose: () => {
      disposed = true;
      cleanup();
    },
  };
  run().catch((err) => {
    if (!disposed) onError?.(err);
  });
  return controller;

  async function run() {
    const mark = (k) => { if (VERIFY) (window.__L3_TIMES__ ||= {})[k] = Math.round(performance.now()); };
    mark('runStart');
    const tier = detectTier();
    let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    onPhase?.({ phase: 'loading', loaded: 0, total: 0 });
    await yieldFrame(); // let the loading screen paint before the (blocking) GL context creation
    if (disposed) return;

    mark('beforeRenderer');
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.info.autoReset = false; // reset once per frame so nested reflection renders are counted
    const governor = new QualityGovernor({
      maxDpr: Math.min(window.devicePixelRatio || 1, tier.maxDpr),
      minDpr: tier.name === 'lo' ? 0.85 : 0.75,
      onChange: (g) => {
        renderer.setPixelRatio(g.dpr);
        if (below) below.particles.material.uniforms.uPx.value = g.dpr;
        renderer.setSize(container.clientWidth, container.clientHeight);
      },
    });
    renderer.setPixelRatio(governor.dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    mark('rendererReady');
    renderer.domElement.style.opacity = '0';
    renderer.domElement.style.transition = reducedMotion ? 'none' : 'opacity 900ms ease';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e) => {
      e.preventDefault();
      onContextLost?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const disposables = [];
    let rafId = 0;
    const listeners = [];
    const listen = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts);
      listeners.push(() => target.removeEventListener(type, fn, opts));
    };
    cleanup = () => {
      cancelAnimationFrame(rafId);
      listeners.forEach((off) => off());
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      if (VERIFY) {
        delete window.__LAKSHYA3_DEBUG__;
        delete window.__L3_SCENE__;
        delete window.__L3_CTRL__;
      }
      ent?.tunnel?.dispose();
      disposables.forEach((d) => d.dispose?.());
      MEDIUM.uSubmerged.value = 0;
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#d8cbbd', 0.0074); // warm coastal haze: ~18% at 60 m, ranges fade into it
    scene.background = new THREE.Color('#d8cbbd');
    const cfg0 = cameraConfig(container.clientWidth, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(cfg0.fov, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 420);
    const lookTarget = new THREE.Vector3(...cfg0.target);
    camera.position.set(...cfg0.pos);
    camera.lookAt(lookTarget);

    // Shader warm-up overlaps with the downloads.
    const pmrem = new THREE.PMREMGenerator(renderer);
    disposables.push(pmrem);
    const ENV_SIZE = tier.name === 'lo' ? 128 : 256;
    const pmremWarm = warmPmrem(renderer, pmrem, ENV_SIZE * 4);
    // Late-afternoon sun from front-right: raking light across the loggia, long shadows to the left.
    const sunDir = new THREE.Vector3(24, 7.2, 12).normalize();

    // Lights exist from the start so program light counts never change: the sun and the hemisphere
    // light belong to Above; the camera lamp lights the tunnel and is set to 0 afterwards.
    const sun = new THREE.DirectionalLight('#ffd09a', 0);
    const hemi = new THREE.HemisphereLight('#a9c6e2', '#5a4838', 0.32);
    const camLamp = new THREE.PointLight('#f4eee4', 0, 22, 1.6);
    sun.position.copy(sunDir).multiplyScalar(40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(tier.shadowMap, tier.shadowMap);
    Object.assign(sun.shadow.camera, { near: 4, far: 95, left: -30, right: 30, top: 22, bottom: -22 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    scene.add(sun, hemi, camLamp);

    const AIR = { fog: new THREE.Color('#d8cbbd'), density: 0.0074, bg: new THREE.Color('#d8cbbd'), sun: new THREE.Color('#ffd09a'), sunI: 3.3, sky: new THREE.Color('#a9c6e2'), ground: new THREE.Color('#5a4838'), hemiI: 0.32, env: 0.75, exposure: 0.86 };
    // Below (V1): deep petrol blue with turquoise light from above, not a uniform green.
    const WATER = { fog: new THREE.Color('#134f60'), density: 0.024, bg: new THREE.Color('#082c39'), sun: new THREE.Color('#bfe6ee'), sunI: 2.3, sky: new THREE.Color('#6cbfcc'), ground: new THREE.Color('#041c25'), hemiI: 0.72, env: 0.35, exposure: 1.02 };
    const TUNNEL = { fog: new THREE.Color('#0b0d10'), density: 0.0105, bg: new THREE.Color('#0b0d10'), sky: new THREE.Color('#566377'), ground: new THREE.Color('#2a221c'), hemiI: 0.42, exposure: 1.05 };
    sun.color.copy(AIR.sun);
    hemi.color.copy(TUNNEL.sky);
    hemi.groundColor.copy(TUNNEL.ground);
    hemi.intensity = TUNNEL.hemiI;
    scene.fog.color.copy(TUNNEL.fog);
    scene.fog.density = TUNNEL.density;
    scene.background.copy(TUNNEL.bg);

    // ---- entrance (Checkpoint D): the tunnel is the loading experience -------------------------
    const above = { world: null, water: null, sculpture: null, ready: false };
    // GPU warm-up: ANGLE finishes compiling shaders on first draw, which cost ~1 s when Above first came
    // into view. While the tunnel plays, every Above item is drawn once (one per frame, full viewport
    // on screen, overwritten by the real frame, and a tiny half-float target for the reflection variants) so that stall never lands
    // on the arrival.
    const warm = { queue: [], active: false, done: null, rt: null, cam: new THREE.PerspectiveCamera(45, 1, 0.1, 420) };
    const warmTick = () => {
      if (!warm.active) return;
      const it = warm.queue.shift();
      if (!it) {
        warm.active = false;
        warm.rt?.dispose();
        warm.done?.();
        return;
      }
      const { world, water, sculpture } = above;
      const kids = world.group.children;
      const saved = { w: world.group.visible, wa: water.visible, s: sculpture.root.visible, kids: kids.map((k) => k.visible) };
      if (it.kind === 'all') { // the complete composition, exactly as the arrival frame will draw it
        world.group.visible = true;
        kids.forEach((k) => { k.visible = true; });
        water.visible = true;
        sculpture.root.visible = true;
      } else {
        world.group.visible = it.kind === 'world';
        kids.forEach((k) => { k.visible = k === it.o; });
        water.visible = it.kind === 'water';
        sculpture.root.visible = it.kind === 'sculpture';
      }
      const screen = it.mode === 'screen';
      renderer.shadowMap.needsUpdate = screen;
      if (!screen) renderer.setRenderTarget(warm.rt); // screen slices draw full-viewport; the real frame that follows clears and overwrites them
      renderer.render(scene, warm.cam);
      renderer.setRenderTarget(null);
      world.group.visible = saved.w;
      water.visible = saved.wa;
      sculpture.root.visible = saved.s;
      kids.forEach((k, i) => { k.visible = saved.kids[i]; });
    };
    const setAboveVisible = (v) => {
      if (above.world) above.world.group.visible = v;
      if (above.water) above.water.visible = v;
      if (above.sculpture) above.sculpture.root.visible = v;
    };
    const loadState = { loaded: 0, total: 0 };
    const assetsP = loadCriticalAssets(renderer, tier, {
      onItem: (loaded, total) => {
        loadState.loaded = loaded;
        loadState.total = total;
        if (!disposed) onPhase?.({ phase: 'loading', loaded, total });
      },
    });
    assetsP.catch(() => {}); // surfaced when awaited below
    const sm = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
    let ent = null;
    let entranceActive = false;
    const entranceReports = { arrival: false, lastHold: -1, lastProgress: 0 };
    const stepEntrance = (delta, elapsed) => {
      const e = ent;
      const L = e.tunnel.length;
      const hold = e.tauHold - e.tau;
      const adv = above.ready ? 1 : Math.max(0, Math.min(1, hold / 0.5)); // eases to a stop, never snaps
      const skipRate = e.skipping ? (e.s < L - 18 ? 8 : 2.2) : 1;
      e.timeScale += (skipRate - e.timeScale) * Math.min(1, delta * 12);
      e.tau = Math.min(e.tl.T, e.tau + delta * adv * e.timeScale);
      const sPath = e.tl.sAt(e.tau);
      const v = e.tl.vAt(e.tau) * (e.skipping ? 1 : 1);
      e.s = sPath;
      const holding = !above.ready && e.tau >= e.tauHold - 0.02;

      const cfgA = cameraConfig(container.clientWidth, container.clientHeight, 'above');
      const fr = e.fr, fr2 = e.fr2;
      const localPoint = (sv, out) => {
        if (sv <= L) return out.copy(e.tunnel.frameAt(Math.max(0, sv), fr2).P);
        return out.copy(e.localAbove).multiplyScalar(Math.min(2, (sv - L) / e.Darr));
      };
      const look = 6 + 0.16 * v;
      localPoint(sPath, e.p0);
      localPoint(sPath + look, e.p1);
      const g = e.tunnel.group;
      const posW = g.localToWorld(e.p0.clone());
      const tgtW = g.localToWorld(e.p1.clone());
      let upW = e.up.set(0, 1, 0);
      if (sPath <= L) { e.tunnel.frameAt(sPath, fr); upW = e.up.copy(fr.U).applyQuaternion(g.quaternion); }
      e.m.lookAt(posW, tgtW, upW);
      e.qa.setFromRotationMatrix(e.m);
      e.m.lookAt(posW, e.vA.set(cfgA.target[0], cfgA.target[1], cfgA.target[2]), e.upWorld);
      e.qb.setFromRotationMatrix(e.m);
      const wq = sm(L - 8, L + e.Darr, sPath);
      e.qa.slerp(e.qb, wq);
      camera.quaternion.copy(e.qa);
      // restrained motion: two quiet sine bands instead of a single hard vibration; speed-scaled
      // and gone by arrival. Position progress and all event distances are untouched.
      const speedN = Math.min(1, v / 72);
      const sh = (0.0035 + 0.009 * speedN) * (1 - wq) * (holding ? 0.15 : 1);
      camera.position.copy(posW);
      camera.position.x += (Math.sin(elapsed * 47) * 0.55 + Math.sin(elapsed * 17 + 0.7) * 0.25) * sh;
      camera.position.y += (Math.sin(elapsed * 63 + 1.3) * 0.7 + Math.sin(elapsed * 11 + 2.1) * 0.2) * sh;
      const fovT = 58 + 16 * speedN;
      e.fov += (fovT - e.fov) * Math.min(1, delta * 4);
      const fov = e.fov + (cfgA.fov - e.fov) * sm(L - 12, L + e.Darr, sPath);
      if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();

      // tunnel animation: doors, veil, light handover, Above revealed only when ready
      e.tunnel.setDoors(above.ready ? sm(L - 22, L - 10, sPath) : 0);
      e.tunnel.setVeil(1 - sm(L - 13, L - 4, sPath));
      e.tunnel.update(elapsed);
      if (above.ready && sPath >= L - 15 && !e.revealed) {
        e.revealed = true;
        setAboveVisible(true);
        renderer.shadowMap.needsUpdate = true;
      }
      const a = above.ready ? sm(L - 14, L + 3, sPath) : 0;
      scene.fog.color.lerpColors(TUNNEL.fog, AIR.fog, a);
      scene.fog.density = TUNNEL.density + (AIR.density - TUNNEL.density) * a;
      scene.background.lerpColors(TUNNEL.bg, AIR.bg, a);
      sun.intensity = AIR.sunI * a;
      hemi.color.lerpColors(TUNNEL.sky, AIR.sky, a);
      hemi.groundColor.lerpColors(TUNNEL.ground, AIR.ground, a);
      hemi.intensity = TUNNEL.hemiI + (AIR.hemiI - TUNNEL.hemiI) * a;
      scene.environmentIntensity = AIR.env * a;
      camLamp.intensity = e.lampI * (1 - a) * (e.s < L ? 1 : 0.6);
      camLamp.position.copy(camera.position).addScaledVector(camera.getWorldDirection(e.dir), 2.4);
      renderer.toneMappingExposure = (TUNNEL.exposure + (AIR.exposure - TUNNEL.exposure) * a) * (0.35 + 0.65 * Math.min(1, e.tau / 0.5));
      if (above.ready && above.world) {
        above.water.material.uniforms.time.value += delta * 0.32;
        above.world.dome.material.uniforms.time.value = elapsed;
        above.sculpture.update(elapsed, e.pointer, false);
      }

      // reports for the interface
      if (sPath >= L && !entranceReports.arrival) {
        entranceReports.arrival = true;
        if (VERIFY) window.__L3_TIMES__.arrival = Math.round(performance.now());
        onEntrance?.({ phase: 'arrival' });
        onPhase?.({ phase: 'ready' });
        onReady?.(); // the staged interface reveal starts as the camera clears the gateway
      }
      if (holding && (entranceReports.lastHold !== loadState.loaded)) {
        entranceReports.lastHold = loadState.loaded;
        onEntrance?.({ phase: 'holding', loaded: loadState.loaded, total: loadState.total, preparing: above.prepPhase });
      } else if (!holding && entranceReports.lastHold !== -1) {
        entranceReports.lastHold = -1;
        onEntrance?.({ phase: 'running', progress: sPath / e.tl.total });
      }
      const nowMs = performance.now();
      if (nowMs - entranceReports.lastProgress > 120) {
        entranceReports.lastProgress = nowMs;
        onEntrance?.({ phase: holding ? 'holding' : 'running', progress: sPath / e.tl.total, loaded: loadState.loaded, total: loadState.total });
      }
      if (e.tau >= e.tl.T - 1e-4 && above.ready) finishEntrance();
    };
    let finishEntrance = () => {};
    controller.skip = () => {
      if (!ent || ent.done || ent.skipping) return;
      ent.skipping = true;
      onEntrance?.({ phase: 'skipping' });
    };

    if (entranceMode({ reducedMotion, verify: VERIFY }) === 'full') {
      try {
        await pmremWarm;
        mark('pmremWarm'); // the tunnel's metals are lit by a small pre-filtered studio environment
        if (disposed) return;
        const tEnvScene = createTunnelEnvScene();
        const tEnvWarm = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
        await compileFor(renderer, tEnvScene, camera, tEnvWarm);
        tEnvWarm.dispose();
        mark('tEnvCompiled');
        const tunnelEnvRT = pmrem.fromScene(tEnvScene, 0, 0.1, 200, { size: ENV_SIZE });
        mark('tEnvDone');
        tEnvScene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
        disposables.push(tunnelEnvRT);
        const gateY = cfg0.pos[1];
        const tunnel = createTunnel({ tier, gateY, envTex: tunnelEnvRT.texture });
        mark('tunnelBuilt');
        const f2 = new THREE.Vector3(cfg0.target[0] - cfg0.pos[0], 0, cfg0.target[2] - cfg0.pos[2]).normalize();
        tunnel.group.position.set(cfg0.pos[0] - f2.x * 5, gateY, cfg0.pos[2] - f2.z * 5);
        tunnel.group.rotation.y = Math.atan2(-f2.x, -f2.z);
        tunnel.group.updateMatrixWorld(true);
        scene.add(tunnel.group);
        const localAbove = tunnel.group.worldToLocal(new THREE.Vector3(cfg0.pos[0], cfg0.pos[1], cfg0.pos[2]));
        const Darr = localAbove.length();
        const tl = buildTimeline(tunnel.length + Darr, curvatureRadius(tunnel));
        ent = {
          tunnel, tl, tau: 0, s: 0, timeScale: 1, skipping: false, done: false, revealed: false, localAbove, Darr,
          tauHold: tl.tauAtS(tunnel.length - 22), fov: 58, lampI: 30,
          fr: {}, fr2: {}, p0: new THREE.Vector3(), p1: new THREE.Vector3(), up: new THREE.Vector3(), vA: new THREE.Vector3(),
          upWorld: new THREE.Vector3(0, 1, 0), dir: new THREE.Vector3(), m: new THREE.Matrix4(),
          qa: new THREE.Quaternion(), qb: new THREE.Quaternion(), pointer: { x: 0, y: 0 },
        };
        await compileFor(renderer, scene, camera, null, scene); // tunnel programs, off the main thread
        mark('tunnelCompiled');
        if (disposed) return;
        entranceActive = true;
        onSwitch?.({ state: 'ENTRANCE', target: 'above', preparing: null });
        let earlyPrev = performance.now();
        const earlyClock = new THREE.Clock();
        const earlyTick = () => {
          rafId = requestAnimationFrame(earlyTick);
          if (document.hidden) return;
          const delta = Math.min(earlyClock.getDelta(), 0.05);
          stepEntrance(delta, earlyClock.elapsedTime);
          warmTick();
          renderer.render(scene, camera);
          earlyPrev = performance.now();
        };
        earlyTick();
        renderer.domElement.style.transition = 'none'; // the loading overlay's fade-out is the only fade
        renderer.domElement.style.opacity = '1';
        if (VERIFY) {
          window.__L3_TIMES__.tunnelVisible = Math.round(performance.now());
          window.__L3_CTRL__ = { skip: controller.skip, entrance: () => ({ tau: ent.tau, s: ent.s, T: ent.tl.T, L: ent.tunnel?.length, done: ent.done, skipping: ent.skipping, ready: above.ready }) };
        }
        onEntrance?.({ phase: 'visible', durationS: tl.T });
        void earlyPrev;
      } catch (err) {
        console.warn('Entrance unavailable, continuing without it:', err);
        ent = null;
        entranceActive = false;
      }
    }

    const assets = await assetsP;
    mark('assetsLoaded');
    if (disposed) return;
    const deferredP = loadDeferredAssets(assets, tier); // starts now; the late group and Below prep wait on it
    onPhase?.({ phase: 'preparing' });
    above.prepPhase = 'preparing';
    disposables.push(...assets.textures, ...Object.values(assets.materials));
    // Underwater response (gated by MEDIUM.uSubmerged) + V1 weathering on the stone materials.
    for (const [k, m] of Object.entries(assets.materials)) patchUnderwater(m, { weather: ['concrete', 'travertine', 'marble'].includes(k) });
    assets.sunDir = sunDir;

    // Upload textures one per frame so the loading screen keeps animating.
    for (const t of assets.textures) {
      renderer.initTexture(t);
      await yieldFrame();
      if (disposed) return;
    }

    mark('texturesInit');
    await pmremWarm;
    if (disposed) return;
    // Environment light = the same physical sky, pre-filtered once (its program compiled off-thread).
    const envScene = new THREE.Scene();
    envScene.add(makeSky(sunDir));
    const envRTwarm = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    await compileFor(renderer, envScene, camera, envRTwarm);
    envRTwarm.dispose();
    if (disposed) return;
    const envRT = pmrem.fromScene(envScene, 0, 0.1, 1000, { size: ENV_SIZE });
    envScene.children[0].geometry.dispose();
    envScene.children[0].material.dispose();
    disposables.push(envRT);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.75;
    await yieldFrame();

    const water = new Water(new THREE.PlaneGeometry(420, 420), {
      textureWidth: tier.reflection,
      textureHeight: tier.reflection,
      waterNormals: assets.waterNormals,
      sunDirection: sunDir,
      sunColor: 0xffd9a8,
      waterColor: 0x0a3644,
      distortionScale: 0.34,
      fog: true,
    });
    water.material.uniforms.size.value = 1.8;
    water.rotation.x = -Math.PI / 2;
    water.receiveShadow = false;
    scene.add(water);
    disposables.push(water.geometry, water.material, water.material.uniforms.mirrorSampler.value);

    const sculpture = createMeridianAstrolabe(assets.materials, assets.models.dais);
    scene.add(sculpture.root);
    const world = buildAboveArchitecture(scene, assets);
    const reflectionHidden = world.reflectionHidden; // live list: deferred ferns join it later
    reflectionHidden.push(...sculpture.reflectionHidden);
    if (assets.cliffModels) world.addCliffs(assets.cliffModels);
    above.world = world;
    above.water = water;
    above.sculpture = sculpture;
    if (ent) setAboveVisible(false); // built and compiled while the tunnel plays; revealed at the gateway

    // Water reflection pass: skip details that cannot be seen in the ripples, and let the governor
    // refresh it every other frame on slow devices.
    let frame = 0;
    const baseReflect = water.onBeforeRender;
    water.onBeforeRender = (...args) => {
      if (frame % governor.reflectionEvery !== 0) return;
      reflectionHidden.forEach((o) => (o.visible = false));
      baseReflect.apply(water, args);
      reflectionHidden.forEach((o) => (o.visible = true));
    };

    mark('aboveBuilt');
    // Pre-compile every program the first frame needs: main pass, reflection pass (renders to a
    // half-float target without tone mapping => different programs) and the shadow depth pass.
    await compileFor(renderer, scene, camera, null, scene);
    if (disposed) return;
    const reflRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const waterWas = water.visible;
    water.visible = false;
    await compileFor(renderer, scene, camera, reflRT, scene);
    water.visible = waterWas;
    reflRT.dispose();
    await warmShadowPrograms(renderer, sun.shadow.camera, assets.materials.travertine.map, null);
    if (disposed) return;
    renderer.shadowMap.needsUpdate = true;
    if (VERIFY) { // verification only: ?delayAbove=ms holds Above back so the gateway holding state can be inspected
      const d = Number(new URLSearchParams(window.location.search).get('delayAbove') || 0);
      if (d > 0) await new Promise((r) => setTimeout(r, d));
      if (disposed) return;
    }
    // Late group: cliffs on the low tier, ferns on the high tier. Compiled off-thread, then added.
    let needsRender = 3; // frames still to draw when idle under reduced motion
    let lateDone = false;
    const addLate = async () => {
      if (lateDone) return;
      lateDone = true;
      mark('lateStart');
      const deferred = await deferredP;
      mark('lateLoaded');
      if (disposed) return;
      const late = new THREE.Group();
      if (!assets.cliffModels && deferred.cliffModels) late.add(world.addCliffs(deferred.cliffModels));
      if (deferred.fern) late.add(world.addFerns(deferred.fern));
      if (late.children.length) {
        late.traverse((o) => o.isMesh && o.material.map && renderer.initTexture(o.material.map));
        const hide = ent && entranceActive;
        await compileFor(renderer, late, camera, null, scene);
        mark('lateCompiled1');
        const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
        await compileFor(renderer, late, camera, rt, scene);
        mark('lateCompiled2');
        rt.dispose();
        const alphaMap = deferred.fern ? late.getObjectByName('Ferns')?.children[0]?.material.map : null;
        await warmShadowPrograms(renderer, sun.shadow.camera, assets.materials.travertine.map, alphaMap);
        if (disposed) return;
        late.children.slice().forEach((c) => world.group.add(c));
        renderer.shadowMap.needsUpdate = true;
        needsRender = 3;
        void hide;
      }
    };
    mark('aboveCompiled');
    const lateP = addLate().catch((e) => { console.error('late group failed', e); }); // not awaited here: it overlaps the remaining preparation
    if (ent && entranceActive) await lateP;
    mark('lateDone'); // the tunnel hides it; warm-up below then covers it too
    if (disposed) return;
    if (ent && entranceActive) {
      const cfgW = cameraConfig(container.clientWidth, container.clientHeight, 'above');
      warm.cam.fov = cfgW.fov;
      warm.cam.aspect = camera.aspect;
      warm.cam.position.set(...cfgW.pos);
      warm.cam.lookAt(...cfgW.target);
      warm.cam.updateProjectionMatrix();
      warm.cam.updateMatrixWorld();
      warm.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
      const items = [...world.group.children.map((o) => ({ kind: 'world', o })), { kind: 'water', o: water }, { kind: 'sculpture', o: sculpture.root }];
      for (const it of items) for (const mode of ['screen', 'rt']) if (!(it.kind === 'water' && mode === 'rt')) warm.queue.push({ ...it, mode });
      warm.queue.push({ kind: 'all', o: null, mode: 'screen' }, { kind: 'all', o: null, mode: 'screen' });
      mark('warmStart');
      warm.active = true;
      await new Promise((r) => { warm.done = r; });
      mark('warmDone');
      renderer.shadowMap.needsUpdate = true;
      if (disposed) return;
    }
    above.ready = true;

    // ---- runtime -----------------------------------------------------------------------------
    const pointer = { x: 0, y: 0 };
    listen(window, 'pointermove', (e) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    }, { passive: true });

    // ---- medium (air / water). Only uniform values and visibility change: no recompiles. ------
    let below = null; // built by prepareBelow()
    let submerged = null;
    const applyMedium = (under) => {
      if (under === submerged) return;
      submerged = under;
      const M = under ? WATER : AIR;
      scene.fog.color.copy(M.fog);
      scene.fog.density = M.density;
      scene.background.copy(M.bg);
      sun.color.copy(M.sun);
      sun.intensity = M.sunI;
      hemi.color.copy(M.sky);
      hemi.groundColor.copy(M.ground);
      hemi.intensity = M.hemiI;
      scene.environmentIntensity = M.env;
      MEDIUM.uSubmerged.value = under ? 1 : 0;
      water.visible = !under; // no planar reflection pass while submerged
      world.dome.visible = !under;
      sculpture.rig.visible = !under;
      world.aboveOnly.forEach((o) => { o.visible = !under; });
      if (below) {
        below.group.visible = under;
        below.underside.visible = under;
        below.dome.visible = under;
      }
    };

    // ---- camera path between the two realities ---------------------------------------------
    // Both compositions live in one coordinate system. The path runs from the Above composition
    // through an approach point (~1 m above the water), a crossing point at y = 0 and an
    // underwater arrival point to the Below composition, all in open water in front of the
    // architecture. Waypoints derive from the per-aspect compositions, so every viewport gets its
    // own path. Targets follow a parallel curve, and the FOV widens slightly at the crossing.
    const V = (a) => new THREE.Vector3(...a);
    let path = null;
    const buildPath = () => {
      const w = container.clientWidth, h = Math.max(1, container.clientHeight);
      const A = cameraConfig(w, h, 'above', true), B = cameraConfig(w, h, 'below', true);
      const pa = V(A.pos), pb = V(B.pos), ta = V(A.target), tb = V(B.target);
      const fwd = ta.clone().sub(pa).setY(0).normalize();
      const at = (k, y, push) => pa.clone().lerp(pb, k).addScaledVector(fwd, push).setY(y);
      const tAt = (k, y) => ta.clone().lerp(tb, k).setY(y);
      path = {
        A, B,
        pos: new THREE.CatmullRomCurve3([pa, at(0.3, 1.05, 1.4), at(0.5, 0.0, 1.9), at(0.72, -1.7, 1.2), pb], false, 'centripetal'),
        target: new THREE.CatmullRomCurve3([ta, tAt(0.3, 0.9), tAt(0.5, -1.2), tAt(0.75, -3.6), tb], false, 'centripetal'),
      };
    };
    buildPath();

    // ---- reality state machine --------------------------------------------------------------
    // ABOVE_READY / BELOW_PREPARING / TRANSITION_TO_BELOW / BELOW_READY / TRANSITION_TO_ABOVE /
    // RECOVERY. One progress value p (0 = Above, 1 = Below) drives the camera; a request re-aims
    // the single running tween from the current p, so rapid or alternating clicks never stack
    // timelines and the visitor can never be left between realities.
    const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const S = { state: ent ? 'ENTRANCE' : 'ABOVE_READY', p: 0, target: 'above', tween: null, prep: null, prepStatus: null };
    const emit = () => onSwitch?.({ state: S.state, target: S.target, preparing: S.prepStatus });
    const setState = (st) => {
      if (S.state === st) return;
      S.state = st;
      emit();
    };
    const TRANSITION_MS = 2200;
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let pointerWeight = 1;

    const runTween = (to) => {
      const from = S.p;
      const dist = Math.abs(to - from);
      if (dist < 1e-4) return settle(to);
      if (reducedMotion) return settle(to); // reduced motion: cut, no camera journey
      const dur = TRANSITION_MS * Math.max(0.35, dist);
      const t0 = performance.now();
      setState(to === 1 ? 'TRANSITION_TO_BELOW' : 'TRANSITION_TO_ABOVE');
      S.tween = { from, to, t0, dur, elapsedMs: 0 };
    };
    const settle = (to) => {
      S.p = to;
      S.tween = null;
      needsRender = 3;
      if (reducedMotion) onReality?.(to === 1 ? 'below' : 'above'); // cut: interface follows at once
      setState(to === 1 ? 'BELOW_READY' : 'ABOVE_READY');
    };
    const ensureBelow = () => {
      if (!S.prep) {
        S.prep = prepareBelow().catch((err) => {
          S.prep = null;
          S.prepStatus = { phase: 'failed', message: err?.message || 'Below could not be prepared' };
          setState('RECOVERY');
          if (S.target === 'below') S.target = 'above';
          runTween(0);
          throw err;
        });
      }
      return S.prep;
    };
    const requestReality = (target) => {
      if (disposed || (target !== 'above' && target !== 'below')) return;
      if (S.state === 'ENTRANCE') return; // the entrance owns the camera until it arrives
      reducedMotion = rmQuery.matches; // read at request time; change events can arrive late
      S.target = target;
      if (target === 'above') {
        if (S.state === 'BELOW_PREPARING') setState('ABOVE_READY');
        else runTween(0);
        emit();
        return;
      }
      if (below) {
        runTween(1);
        emit();
        return;
      }
      setState('BELOW_PREPARING');
      ensureBelow().then(() => {
        if (!disposed && S.target === 'below') runTween(1);
        else if (!disposed && S.state === 'BELOW_PREPARING') setState('ABOVE_READY');
      }).catch(() => {});
    };

    const applyLayout = () => {
      const w = container.clientWidth, h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      buildPath(); // mid-transition resizes continue along the new viewport's path
      needsRender = 3;
    };
    listen(window, 'resize', applyLayout);
    listen(window, 'orientationchange', applyLayout);
    let hidden = document.hidden;
    listen(document, 'visibilitychange', () => {
      hidden = document.hidden;
      if (!hidden && S.tween) S.tween.t0 = performance.now() - S.tween.elapsedMs; // resume, no jump
    });
    listen(rmQuery, 'change', (e) => {
      reducedMotion = e.matches;
      if (reducedMotion && S.tween) settle(S.tween.to);
    });

    const crossing = createCrossing(renderer, tier.name === 'lo' ? 0 : 4);
    disposables.push(crossing);

    finishEntrance = () => {
      if (!ent || ent.done) return;
      ent.done = true;
      entranceActive = false;
      if (VERIFY && window.__L3_TIMES__) window.__L3_TIMES__.done = Math.round(performance.now());
      const tF0 = performance.now();
      ent.tunnel.dispose(); // entrance-only geometry, materials and textures
      if (VERIFY) window.__L3_TIMES__.disposeMs = Math.round(performance.now() - tF0);
      camLamp.intensity = 0;
      submerged = null;
      applyMedium(false); // snaps to exactly the values the entrance already reached
      scene.environmentIntensity = AIR.env;
      sun.intensity = AIR.sunI;
      pointerWeight = 0; // pointer drift ramps in from the settled pose
      camera.fov = cameraConfig(container.clientWidth, container.clientHeight, 'above').fov;
      camera.updateProjectionMatrix();
      path.pos.getPoint(0, pos);
      camera.position.copy(pos);
      path.target.getPoint(0, lookTarget);
      camera.lookAt(lookTarget);
      ent.pointer = pointer;
      settle(0);
      if (VERIFY) window.__L3_TIMES__.finishMs = Math.round(performance.now() - tF0);
      onEntrance?.({ phase: 'done' });
      ent.tunnel = null;
    };

    const clock = new THREE.Clock();
    const introStart = performance.now();
    const introMs = reducedMotion || ent ? 0 : 2600;
    const introFrom = V(path.A.pos).add(new THREE.Vector3(1.2, 1.4, 6.5));
    const pos = new THREE.Vector3();
    let prev = performance.now();
    let debugAt = 0;
    let belowPrepMs = null;
    let fpsFrames = 0, fpsStart = prev, fps = 0;
    let lastSide = null;
    let depthAt = 0;
    const switchLog = VERIFY ? [] : null;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (hidden) return;
      const now = performance.now();
      const frameMs = now - prev;
      prev = now;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const intro = introMs ? Math.min(1, (now - introStart) / introMs) : 1;

      if (entranceActive) {
        ent.pointer = pointer;
        stepEntrance(delta, elapsed);
        warmTick();
        frame += 1;
        renderer.info.reset();
        renderer.render(scene, camera);
        return;
      }
      if (S.tween) {
        const tw = S.tween;
        tw.elapsedMs = now - tw.t0;
        const k = Math.min(1, tw.elapsedMs / tw.dur);
        S.p = tw.from + (tw.to - tw.from) * easeInOut(k);
        if (k >= 1) settle(tw.to);
        needsRender = 3;
      }
      if (reducedMotion && needsRender <= 0 && intro >= 1) return; // static: render on demand only
      needsRender -= 1;

      // Camera along the path; pointer drift fades out during transitions and back in after.
      pointerWeight += ((S.tween ? 0 : 1) - pointerWeight) * 0.05;
      path.pos.getPoint(S.p, pos);
      path.target.getPoint(S.p, lookTarget);
      const fov = path.A.fov + (path.B.fov - path.A.fov) * S.p + 6 * Math.sin(Math.PI * S.p);
      if (Math.abs(camera.fov - fov) > 1e-3) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      if (!reducedMotion) {
        MEDIUM.uTime.value = elapsed;
        water.material.uniforms.time.value += delta * 0.32;
        world.dome.material.uniforms.time.value = elapsed; // slow cloud drift
        sculpture.update(elapsed, pointer, false);
        if (below) below.update(elapsed, false);
        pos.x += (pointer.x * 0.35 + Math.sin(elapsed * 0.11) * 0.25) * pointerWeight;
        pos.y += (-pointer.y * 0.15 + Math.sin(elapsed * 0.17) * 0.06) * pointerWeight * (S.p > 0 && S.p < 1 ? 0 : 1);
        if (intro < 1 && S.p === 0) camera.position.lerpVectors(introFrom, pos, easeOutCubic(intro));
        else if (S.tween) camera.position.copy(pos);
        else camera.position.lerp(pos, 0.08);
      } else {
        camera.position.copy(pos);
      }
      camera.lookAt(lookTarget);
      camera.updateMatrixWorld();

      // Exposure eases between media across +/-0.6 m around the surface.
      const y = camera.position.y;
      const wet = THREE.MathUtils.smoothstep(-y, -0.6, 0.6);
      renderer.toneMappingExposure = (AIR.exposure + (WATER.exposure - AIR.exposure) * wet) * (0.55 + 0.45 * easeOutCubic(Math.min(1, intro * 1.4)));

      frame += 1;
      renderer.info.reset();
      const nearSurface = below && Math.abs(y) < LENS + 0.08;
      if (nearSurface) {
        // Partial submersion: air and water renders composited along the waterline.
        crossing.render(scene, camera, applyMedium, elapsed);
      } else {
        applyMedium(y < 0);
        // Submerged: nothing that casts is visible from below, so the shadow pass is skipped.
        if (!submerged && frame % governor.shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
        renderer.render(scene, camera);
      }
      if (onDepth && now - depthAt > 90) { depthAt = now; onDepth(y); } // live altitude for the navigator
      const side = y < 0 ? 'below' : 'above';
      if (side !== lastSide) {
        lastSide = side;
        onReality?.(side); // the interface theme flips as the camera crosses the surface
        switchLog?.push({ side, t: Math.round(now) });
      }
      if (!reducedMotion && intro >= 1 && !S.tween) governor.sample(frameMs);

      fpsFrames += 1;
      if (now - fpsStart >= 1000) {
        fps = Math.round((fpsFrames * 1000) / (now - fpsStart));
        fpsFrames = 0;
        fpsStart = now;
      }
      if (VERIFY && now - debugAt > 500) {
        debugAt = now;
        window.__LAKSHYA3_DEBUG__ = {
          triangles: renderer.info.render.triangles,
          calls: renderer.info.render.calls,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          programs: renderer.info.programs?.length,
          fps,
          frameMs: +frameMs.toFixed(2),
          dpr: renderer.getPixelRatio(),
          tier: tier.name,
          reality: side,
          state: S.state,
          p: +S.p.toFixed(3),
          belowPrepMs,
          reflectionEvery: governor.reflectionEvery,
          shadowEvery: governor.shadowEvery,
          viewport: `${container.clientWidth}x${container.clientHeight}`,
        };
      }
    };
    if (VERIFY) {
      window.__L3_SCENE__ = scene; // verification builds only: perf scripts toggle layers
      window.__L3_CTRL__ = {
        ...(window.__L3_CTRL__ || {}),
        request: requestReality,
        state: () => ({ ...S, tween: !!S.tween, prep: !!S.prep }),
        log: switchLog,
        // Freezes the camera at path position p (evidence of each transition stage).
        seek: (p) => { S.tween = null; S.p = p; needsRender = 3; },
        skip: controller.skip,
        entrance: () => (ent ? { tau: ent.tau, s: ent.s, T: ent.tl.T, L: ent.tunnel?.length, done: ent.done, skipping: ent.skipping, ready: above.ready } : null),
      };
    }
    controller.request = requestReality;
    cancelAnimationFrame(rafId); // hand the loop from the entrance preview to the main loop
    animate();
    renderer.domElement.style.opacity = '1';
    if (!ent) {
      onPhase?.({ phase: 'ready' });
      onReady?.();
    }
    emit();

    // Deferred: cliffs on low tier, ferns on high tier (already added while the tunnel played).
    await deferredP;
    if (disposed) return;
    await lateP;
    if (disposed) return;

    // Background preparation of Below once Above is usable and the deferred set is in. Waits for
    // an idle period so it never competes with first interaction; a click on Below before then
    // starts it immediately (ensureBelow is single-flight).
    const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 1200));
    idle(() => !disposed && ensureBelow().catch(() => {}));

    if (VERIFY && new URLSearchParams(window.location.search).get('reality') === 'below') {
      await ensureBelow();
      if (disposed) return;
      S.target = 'below';
      settle(1);
      container.dataset.l3Below = 'ready';
    }

    async function prepareBelow() {
      const t0 = performance.now();
      mark('belowStart');
      const report = (phase, loaded = 0, total = 0) => {
        S.prepStatus = { phase, loaded, total };
        emit();
      };
      report('loading');
      const [{ buildBelow, loadBelowAssets }] = await Promise.all([import('./below.js')]); // lazy chunk
      if (disposed) throw new Error('disposed');
      const belowAssets = await loadBelowAssets(renderer, tier, (loaded, total) => report('loading', loaded, total));
      if (disposed) throw new Error('disposed');
      mark('belowAssets');
      disposables.push(...belowAssets.textures);
      const cliffs = (await deferredP).cliffModels || assets.cliffModels;
      const built = buildBelow({ critical: assets, below: belowAssets, cliffModels: cliffs, tier, waterNormals: assets.waterNormals });
      disposables.push(...built.disposables);
      mark('belowBuilt');
      built.particles.material.uniforms.uPx.value = governor.dpr;
      report('preparing');
      for (const t of belowAssets.textures) {
        renderer.initTexture(t);
        await yieldFrame();
        if (disposed) throw new Error('disposed');
      }
      mark('belowTexInit');
      // Compile Below programs in parallel (KHR_parallel_shader_compile) on a staging scene with
      // the same lights/fog, for the screen and for the half-float crossing targets, plus the
      // crossing composite itself. Above programs are untouched.
      const staging = new THREE.Scene();
      staging.fog = scene.fog;
      staging.environment = scene.environment;
      staging.add(sun.clone(), hemi.clone(), camLamp.clone());
      const parts = [built.group, built.underside, built.dome];
      parts.forEach((o) => { o.visible = true; staging.add(o); });
      await compileFor(renderer, staging, camera, null, staging);
      const rt = crossing.halfFloatTarget();
      await compileFor(renderer, staging, camera, rt, staging);
      rt.dispose();
      await compileFor(renderer, crossing.compileTargets.quadScene, crossing.compileTargets.quadCam, null);
      if (disposed) throw new Error('disposed');
      mark('belowCompiled');
      parts.forEach((o) => { o.visible = false; scene.add(o); });
      below = built;
      const under = submerged;
      submerged = null; // re-apply visibility for the current medium
      applyMedium(!!under);
      belowPrepMs = Math.round(performance.now() - t0);
      S.prepStatus = { phase: 'ready', ms: belowPrepMs };
      emit();
    }
  }
}
