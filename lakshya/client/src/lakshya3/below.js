import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { applySharedMaterials } from './assets.js';
import { HEADLANDS, addInstanced, fbm, hash } from './architecture.js';
import { createSubmergedSpire } from './sculpture.js';
import {
  patchUnderwater, createUnderside, createUnderwaterDome, createLightShafts, createParticles, createSeagrass,
} from './underwater.js';

const deg = (d) => (d * Math.PI) / 180;
const SEABED = -11;

/** Seabed height: dunes and rock ridges at ~-11 m, rising to meet the Above headlands' flanks. */
export function seabedY(x, z) {
  let y = SEABED + (fbm(x * 0.035 + 7.1, z * 0.035) - 0.5) * 3.2 + Math.sin(x * 0.21 + z * 0.08) * 0.35;
  for (const h of HEADLANDS) {
    const nx = (x - h.center[0]) / (h.size[0] * 0.62), nz = (z - h.center[1]) / (h.size[1] * 0.62);
    const r = Math.sqrt(nx * nx + nz * nz);
    const rise = 1 - THREE.MathUtils.smoothstep(r, 0.72, 1.25);
    if (rise > 0) y = Math.max(y, THREE.MathUtils.lerp(SEABED, -2.4, rise) + (fbm(x * 0.12, z * 0.12) - 0.5) * 2.2 * rise);
  }
  return y;
}

function createSeabed(material, segments) {
  const geo = new THREE.PlaneGeometry(150, 150, segments, segments);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -30);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, seabedY(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color('#cbc3aa'), sandDark = new THREE.Color('#9d9784'), rock = new THREE.Color('#5d6869'), algae = new THREE.Color('#56685c');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const steep = 1 - THREE.MathUtils.smoothstep(nrm.getY(i), 0.78, 0.95);
    const n = fbm(x * 0.15 + 2.0, z * 0.15);
    c.copy(sand).lerp(sandDark, THREE.MathUtils.smoothstep(n, 0.35, 0.7)).lerp(rock, steep * 0.9);
    c.lerp(algae, THREE.MathUtils.smoothstep(n, 0.6, 0.78) * (1 - steep) * 0.35);
    c.multiplyScalar(0.88 + 0.24 * hash(x * 2.3, z * 1.7));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = 'Seabed';
  return mesh;
}

/** Loads the Below-only assets (never on the Above startup path). */
export async function loadBelowAssets(renderer, tier, onItem) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, loaded, total) => onItem?.(loaded, total);
  const bitmap = new THREE.ImageBitmapLoader(manager);
  bitmap.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
  const tex = (n, srgb, repeat) => new Promise((resolve, reject) => bitmap.load(`/assets/l3/tex/${tier.tex}/${n}.jpg`, (b) => {
    const t = new THREE.Texture(b);
    t.flipY = false;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    resolve(t);
  }, undefined, reject));
  const gltf = new GLTFLoader(manager);
  // V1: Below stone reuses Above's limestone albedo; only the sea-stone relief maps are loaded.
  const [normal, rough, arch, pillar] = await Promise.all([
    tex('seastone_normal', false, 3.4), tex('seastone_rough', false, 3.4),
    // Phase 02B kit pieces, reused as the submerged processional arches and colonnade.
    gltf.loadAsync('/assets/models/arch_monumental.glb'),
    gltf.loadAsync('/assets/models/pillar_fluted.glb'),
  ]);
  return { textures: [normal, rough], seastone: { normal, rough }, arch: arch.scene, pillar: pillar.scene };
}

/**
 * Below reality: the same place under the waterline. The loggias hang inverted from the
 * foundations they share with Above, terraces step down into the deep along a processional
 * path of arches, the Meridian Spire hangs over its own empty plinth, and the headlands
 * continue as submerged slopes. All materials share Above's textures where possible.
 */
export function buildBelow({ critical, below, cliffModels, tier, waterNormals }) {
  const group = new THREE.Group();
  group.name = 'Below';
  const lo = tier.name === 'lo';
  const { seastone } = below;
  const m = {
    // V1 palette: the same limestone as Above, muted to submerged grey-blue with subtle sea-stone
    // relief (no cobble pattern), verdigris patina, restrained pearl, one luminous core.
    stone: new THREE.MeshStandardMaterial({ name: 'b-stone', map: critical.materials.travertine.map, normalMap: seastone.normal, normalScale: new THREE.Vector2(0.35, 0.35), roughnessMap: seastone.rough, color: '#93a8ab', roughness: 0.92 }),
    algaeStone: new THREE.MeshStandardMaterial({ name: 'b-algae', map: critical.materials.travertine.map, normalMap: seastone.normal, normalScale: new THREE.Vector2(0.3, 0.3), roughnessMap: seastone.rough, color: '#86998f', roughness: 0.95 }),
    paleStone: new THREE.MeshStandardMaterial({ name: 'b-pale', map: critical.materials.travertine.map, color: '#bfd0cf', roughness: 0.7 }),
    patina: new THREE.MeshStandardMaterial({ name: 'b-patina', normalMap: critical.materials.bronze.normalMap, color: '#4f8f88', metalness: 0.6, roughness: 0.4 }),
    pearl: new THREE.MeshStandardMaterial({ name: 'b-pearl', normalMap: critical.materials.titanium.normalMap, color: '#d4e8ea', metalness: 0.85, roughness: 0.18, envMapIntensity: 1.1 }),
    glow: new THREE.MeshStandardMaterial({ name: 'b-glow', color: '#c3f7f2', emissive: '#4fdcd4', emissiveIntensity: 2.0, roughness: 0.3 }),
    sand: new THREE.MeshStandardMaterial({ name: 'b-sand', vertexColors: true, normalMap: seastone.normal.clone(), normalScale: new THREE.Vector2(0.55, 0.55), roughness: 1 }),
  };
  m.sand.normalMap.repeat.set(30, 30);
  m.sand.normalMap.needsUpdate = true;
  for (const [k, mat] of Object.entries(m)) patchUnderwater(mat, { weather: ['stone', 'algaeStone', 'paleStone'].includes(k) });
  // Kit mapping for Below: concrete -> sea stone, travertine -> algae stone, marble -> pale stone,
  // bronze -> verdigris patina, titanium -> pearl.
  const kitMats = { concrete: m.stone, travertine: m.algaeStone, marble: m.paleStone, bronze: m.patina, titanium: m.pearl };
  const kit = (proto) => applySharedMaterials(proto.clone(), kitMats, { cast: false });
  const opts = { cast: false };

  group.add(createSeabed(m.sand, lo ? 72 : 110));

  // 1. Inverted loggias hanging from the shared foundations (bastions swap ends).
  addInstanced(group, kit(critical.models.loggia), [
    { pos: [-11.8, -0.95, 0.2], rotZ: Math.PI, rotY: deg(24) },
    { pos: [-25.0, -1.0, -17.5], rotZ: Math.PI, rotY: deg(16), scale: 1.28 },
  ], null, opts);

  // 2. Terraces stepping down into the deep: the promenade, repeated and sunk.
  addInstanced(group, kit(critical.models.promenade), [
    { pos: [-7.5, -5.4, -3.5], rotY: deg(24), scale: 0.8 },
    { pos: [3.5, -8.1, -13.0], rotY: deg(-8), scale: 0.9 },
    { pos: [15.0, -9.4, -6.5], rotY: deg(-40), scale: 0.9 },
  ], null, opts);

  // 2b. Supports: every sunk terrace bears on piers founded on the seabed (no floating slabs).
  const supports = [];
  for (const t of [{ p: [-7.5, -5.4, -3.5], r: deg(24), s: 0.8 }, { p: [3.5, -8.1, -13.0], r: deg(-8), s: 0.9 }, { p: [15.0, -9.4, -6.5], r: deg(-40), s: 0.9 }]) {
    for (const [lx, lz] of [[-6.5, -3.0], [6.5, -3.0], [-6.5, 3.0], [6.5, 3.0], [0, 0]]) {
      const x = t.p[0] + (lx * Math.cos(t.r) + lz * Math.sin(t.r)) * t.s;
      const z = t.p[2] + (-lx * Math.sin(t.r) + lz * Math.cos(t.r)) * t.s;
      const top = t.p[1] - 0.9 * t.s, base = seabedY(x, z) - 0.3;
      if (top - base > 0.4) supports.push({ pos: [x, base, z], sy: (top - base) / 5.06, sx: 0.85, rotY: lx * 0.3 });
    }
  }
  addInstanced(group, kit(below.pillar), supports, null, opts);

  // 3. The spire's empty plinth on the seabed directly beneath the dais.
  addInstanced(group, kit(critical.models.dais), [{ pos: [0, seabedY(0, 0) + 0.55, 0], scale: 1.15 }], null, opts);
  const plinthGlow = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.035, 8, 128), m.glow);
  plinthGlow.rotation.x = Math.PI / 2;
  plinthGlow.position.set(0, seabedY(0, 0) + 0.55 + 0.85, 0);
  group.add(plinthGlow);

  // 4. Processional arches receding along the seabed path; the last one has fallen.
  const arches = [];
  for (let i = 0; i < 5; i++) {
    const z = -11 - i * 7.0, x = 1.5 + Math.sin(i * 0.9) * 1.4;
    arches.push({ pos: [x - 3.0, seabedY(x, z) - 0.3, z], rotY: deg(-6 + i * 3), scale: 1.2 });
  }
  arches.push({ pos: [9.5, seabedY(10, -52) + 0.6, -52], rotY: deg(30), rotZ: deg(78), scale: 1.08 });
  addInstanced(group, kit(below.arch), arches, null, opts);

  // 5. Colonnade flanking the path: standing, leaning and fallen pillars.
  const pillars = [];
  for (let i = 0; i < 6; i++) {
    for (const side of [-1, 1]) {
      const x = 1.5 + side * (5.8 + (i % 2) * 0.6), z = -8 - i * 6.5;
      const fallen = (i + (side > 0 ? 1 : 0)) % 4 === 3;
      pillars.push({ pos: [x, seabedY(x, z) - (fallen ? -0.5 : 0.3), z], rotY: i * 0.7, rotZ: fallen ? deg(84) : side * deg(i * 1.6), scale: 1.15 });
    }
  }
  addInstanced(group, kit(below.pillar), pillars, null, opts);

  // 6. Submerged cliffs and rock formations (shared photogrammetry geometry + textures).
  if (cliffModels) {
    const rockGroup = new THREE.Group();
    addInstanced(rockGroup, cliffModels.coastal, [
      { pos: [-27, -8.5, -27], rotY: 1.0, scale: 1.2 },
      { pos: [-24, seabedY(-24, -10) - 0.5, -10], rotY: 0.4, scale: 0.85 }, // seated on the slope
      { pos: [26, -8.0, -32], rotY: -2.2, scale: 1.1 },
    ], null, opts);
    addInstanced(rockGroup, cliffModels.nama, [
      { pos: [18, seabedY(18, -20) + 1.0, -20], rotY: 0.6, scale: 1.3 },
      { pos: [-14, seabedY(-14, -36) + 0.8, -36], rotY: 2.0, scale: 1.1 },
      { pos: [11.5, seabedY(11.5, 2) + 0.3, 2], rotY: 0.7, scale: 0.75 }, // seated on the seabed
      { pos: [-6, seabedY(-6, 6) + 0.6, 6], rotY: 1.3, scale: 0.7 },
    ], null, opts);
    rockGroup.traverse((o) => o.isMesh && patchUnderwater(o.material));
    group.add(rockGroup);
  }

  // 7. Living layer: seagrass clusters, light shafts, suspended particles.
  const grassCount = lo ? 200 : 400;
  group.add(createSeagrass(grassCount, (i, d) => {
    const cluster = Math.floor(i / 20);
    const cx = Math.sin(cluster * 2.4) * 14, cz = 4 - ((cluster * 7.3) % 40);
    const a = hash(i, 1) * Math.PI * 2, r = hash(i, 2) * 3.2;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    d.position.set(x, seabedY(x, z) - 0.05, z);
    d.rotation.set(0, hash(i, 3) * Math.PI, 0);
    d.scale.set(1.4, 1.2 + hash(i, 4) * 2.2, 1);
  }));
  const shafts = createLightShafts(lo ? 7 : 10, { x: [-14, 14], z: [-26, 8] });
  const particles = createParticles(lo ? 300 : 600, { x: [-26, 26], y: [-11, -0.6], z: [-38, 16] });
  group.add(shafts, particles);

  const spire = createSubmergedSpire(m);
  group.add(spire.root);

  const underside = createUnderside(waterNormals);
  const dome = createUnderwaterDome();

  group.traverse((o) => { o.receiveShadow = false; o.castShadow = false; }); // caustics light Below; no shadow sampling
  const disposables = [...Object.values(m), m.sand.normalMap];
  group.traverse((o) => {
    if (o.geometry) disposables.push(o.geometry);
    if (o.material?.isShaderMaterial) disposables.push(o.material);
  });
  disposables.push(underside.geometry, underside.material, dome.geometry, dome.material);

  return {
    group, underside, dome, particles, disposables,
    update(t, reduced) {
      spire.update(t, reduced);
    },
  };
}
