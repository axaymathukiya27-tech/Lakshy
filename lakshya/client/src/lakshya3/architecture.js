import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { applySharedMaterials } from './assets.js';
import { patchUnderwater } from './underwater.js';

const deg = (d) => (d * Math.PI) / 180;

// One InstancedMesh per primitive of the prototype, so N placements cost one draw per material.
export function addInstanced(parent, protoScene, placements, materials, { cast = true } = {}) {
  const proto = materials ? applySharedMaterials(protoScene.clone(), materials, { cast }) : protoScene;
  proto.updateMatrixWorld(true);
  const dummy = new THREE.Object3D();
  const meshes = [];
  proto.traverse((child) => {
    if (!child.isMesh) return;
    const inst = new THREE.InstancedMesh(child.geometry, child.material, placements.length);
    inst.castShadow = cast;
    inst.receiveShadow = true;
    placements.forEach((p, i) => {
      dummy.position.set(...p.pos);
      dummy.rotation.set(p.rotX || 0, p.rotY || 0, p.rotZ || 0);
      const sc = p.scale ?? 1;
      dummy.scale.set(p.sx ?? sc, p.sy ?? sc, p.sx ?? sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix.clone().multiply(child.matrixWorld));
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
    meshes.push(inst);
  });
  return meshes;
}

// Small deterministic value-noise fBm for the procedural headlands.
export function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) {
  let s = 0, amp = 0.5, f = 1;
  for (let o = 0; o < 4; o++) { s += amp * noise(x * f, z * f); amp *= 0.5; f *= 2.03; }
  return s;
}

/**
 * Natural landmass rising out of the water: elliptical falloff shaped by fBm, rock at the
 * waterline grading to dry grass and scrub on the upper slopes (vertex colours), with the shared
 * concrete normal map tiled finely as rock grain.
 */
function createHeadland({ center, size, peak, seed, segments = 64, tilt = 0 }, material) {
  const geo = new THREE.PlaneGeometry(size[0], size[1], segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const nx = x / (size[0] / 2), nz = z / (size[1] / 2);
    const r = Math.sqrt(nx * nx + nz * nz);
    const warp = fbm(x * 0.05 + seed, z * 0.05);
    const fall = THREE.MathUtils.clamp(1 - r * r * (0.75 + 0.5 * warp), 0, 1);
    const n = fbm(x * 0.11 + seed * 3.1, z * 0.11 - seed);
    const ridge = 1 - Math.abs(fbm(x * 0.05 - seed, z * 0.05 + seed * 2.0) * 2 - 1);
    const shoulder = THREE.MathUtils.smoothstep(fall, 0.0, 0.5);
    const lean = 1 + tilt * nx; // tilt < 0: higher to the west, low tip to the east
    const detail = (fbm(x * 0.38 + seed, z * 0.38) - 0.5) * 1.6 * shoulder; // rock breakup
    // V1: ridged multifractal crests and stepped strata give a geological silhouette.
    const crest = Math.pow(1 - Math.abs(fbm(x * 0.075 + seed * 1.7, z * 0.075) * 2 - 1), 2.2);
    let h = peak * lean * (0.45 * shoulder + 0.55 * Math.pow(fall, 1.4)) * (0.5 + 0.22 * n + 0.22 * ridge + 0.36 * crest) + detail - 2.0 * (1 - shoulder);
    if (h > 1.5) h = h - (h % 2.6) * 0.32 * shoulder; // strata ledges
    pos.setY(i, h);
  }
  geo.computeVertexNormals();
  // Colour by height AND slope: steep faces are bare rock, gentle crowns carry scrub and grass.
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  // Tints over the triplanar scanned rock (x2.6 in the shader): neutral stone, darker gullies,
  // wet foot, muted maquis on gentle ground.
  const rock = new THREE.Color('#5a554e'), rockDark = new THREE.Color('#3b3833'), wet = new THREE.Color('#2a2826');
  const grass = new THREE.Color('#3e4a2a'), scrub = new THREE.Color('#35402a');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i);
    const n = fbm(x * 0.11 + seed * 3.1, z * 0.11 - seed);
    const flat = THREE.MathUtils.smoothstep(nrm.getY(i), 0.72, 0.92);
    const t = THREE.MathUtils.clamp((h - 0.6) / (peak * 0.6), 0, 1);
    const veg = 0.85 * flat * THREE.MathUtils.smoothstep(t, 0.2, 0.7) * THREE.MathUtils.smoothstep(n, 0.4, 0.6);
    c.copy(h < 0.45 ? wet : rock).lerp(rockDark, (1 - flat) * 0.55 * (0.6 + 0.8 * hash(x * 0.7, z * 0.9)));
    c.lerp(n > 0.5 ? grass : scrub, veg);
    c.multiplyScalar(0.86 + 0.28 * hash(x * 3.1, z * 2.7));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(center[0], 0, center[1]);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

export const HEADLANDS = [
  // Left headland: its eastern tip reaches into the open-water view behind the spire.
  { center: [-32, -42], size: [70, 46], peak: 24, seed: 1.7, segments: 60, tilt: -0.55 },
  // Right headland framing the open water.
  { center: [40, -36], size: [52, 42], peak: 16, seed: 4.2, segments: 48, tilt: 0.3 },
  // Long, low distant landmass on the horizon.
  { center: [4, -100], size: [80, 14], peak: 6.5, seed: 8.9, segments: 28 },
];

/** Physical sky (three Sky) tuned for a late-afternoon coast, with an output gain for ACES. */
export function makeSky(sunDir) {
  const sky = new Sky();
  sky.scale.setScalar(400);
  sky.name = 'Sky';
  const u = sky.material.uniforms;
  u.turbidity.value = 7.5;
  u.rayleigh.value = 0.62;
  u.mieCoefficient.value = 0.008;
  u.mieDirectionalG.value = 0.86;
  u.cloudCoverage.value = 0.32;
  u.cloudDensity.value = 0.55;
  u.cloudElevation.value = 0.6;
  u.sunPosition.value.copy(sunDir).multiplyScalar(100);
  u.skyGain = { value: 0.68 };
  sky.material.fragmentShader = sky.material.fragmentShader
    .replace('uniform float time;', 'uniform float time;\nuniform float skyGain;')
    .replace('gl_FragColor = vec4( texColor, 1.0 );', 'gl_FragColor = vec4( texColor * skyGain, 1.0 );');
  return sky;
}

/**
 * Above environment: sky/mountain dome, procedural headlands, detailed promenade/loggia kit.
 * Returns hooks to add the deferred photogrammetry cliffs and ferns once loaded.
 */
export function buildAboveArchitecture(scene, assets) {
  const env = new THREE.Group();
  env.name = 'AboveSanctuary';
  const { materials, models, rock } = assets;
  const reflectionHidden = [];

  // Physical (Preetham) sky with soft clouds: golden-hour scattering that also lights the scene
  // through PMREM (see makeSky / Lakshya3Scene).
  const dome = makeSky(assets.sunDir);
  env.add(dome);


  const terrainMat = new THREE.MeshStandardMaterial({
    name: 'terrain', vertexColors: true, roughness: 0.94, metalness: 0,
    normalMap: rock.normal, normalScale: new THREE.Vector2(1.6, 1.6), envMapIntensity: 0.35,
  });
  rock.normal.repeat.set(18, 18);
  patchUnderwater(terrainMat, { rock: rock.color });
  for (const h of HEADLANDS) env.add(createHeadland({ ...h, segments: Math.round((h.segments || 64) * 1.4) }, terrainMat));

  addInstanced(env, models.promenade, [
    { pos: [-10.5, 0.0, 2.2], rotY: deg(24) },
    { pos: [14.5, -0.1, -3.5], rotY: deg(-32), scale: 0.92 },
  ], materials);

  const aboveOnly = []; // entirely above y = 0: skipped while the camera is submerged
  aboveOnly.push(...addInstanced(env, models.loggia, [
    { pos: [-11.8, 0.5, 0.2], rotY: deg(24) },
    { pos: [-25.0, 0.45, -17.5], rotY: deg(16), scale: 1.28 },
  ], materials));

  scene.add(env);

  const addCliffs = (cliffModels) => {
    const group = new THREE.Group();
    group.name = 'Cliffs';
    addInstanced(group, cliffModels.coastal, [
      { pos: [-6.0, 0.2, -25.0], rotY: 2.3, scale: 0.95 },
      { pos: [21.0, 0.4, -24.0], rotY: -1.15, scale: 1.15 },
    ], null, { cast: false }); // their shadows would only land on water (which receives none)
    addInstanced(group, cliffModels.nama, [
      { pos: [14.8, 0.6, -7.8], rotY: -0.72, scale: 0.85 },
      { pos: [10.2, -1.3, 3.2], rotY: 1.4, scale: 0.5 },
      { pos: [-16.5, -1.2, 8.6], rotY: 0.3, scale: 0.62 },
    ], null);
    group.traverse((o) => {
      if (!o.isMesh) return;
      o.material.envMapIntensity = 0.45;
      patchUnderwater(o.material);
    });
    env.add(group);
    return group;
  };

  const addFerns = (fern) => {
    const group = new THREE.Group();
    group.name = 'Ferns';
    addInstanced(group, fern, [
      { pos: [-15.6, 1.75, 1.6], rotY: 0.4, scale: 1.1 },
      { pos: [-14.6, 1.7, 3.6], rotY: 2.1, scale: 0.9 },
      { pos: [12.6, 2.2, -5.0], rotY: 2.5, scale: 1.15 },
      { pos: [13.9, 2.5, -5.6], rotY: 0.9, scale: 1.25 },
      { pos: [9.9, 0.35, 3.3], rotY: 1.2, scale: 0.8 },
    ], null, { cast: false });
    group.traverse((o) => {
      if (!o.isMesh) return;
      o.material.alphaTest = 0.5;
      patchUnderwater(o.material);
    });
    env.add(group);
    reflectionHidden.push(group);
    aboveOnly.push(group);
    return group;
  };

  return { group: env, dome, reflectionHidden, aboveOnly, addCliffs, addFerns };
}
