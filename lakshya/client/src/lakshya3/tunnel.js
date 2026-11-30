import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Entrance tunnel (Checkpoint D). A real 3D architectural passage built along a spline in
 * gateway-local space: the gateway centre is the origin and travel direction is -Z, so the whole
 * structure is placed in the Above world by one transform. The cross-section (a superellipse
 * profile with its own floor line) changes along five architectural sections; ribs, fins,
 * buttresses and light strips vary per section. Everything is procedural, so the entrance adds
 * no downloads.
 */

// Waypoints (x, y, z), gateway-local. Several horizontal turns and climbs/drops, then a straight
// 24 m approach into the hall. y is relative to the gateway centre (camera height at arrival).
export const WAYPOINTS = [
  [-30, 30, 205], [-26, 29, 180], [-10, 26, 156], [14, 21, 134], [30, 17, 110],
  [32, 14, 86], [24, 12, 66], [10, 9, 52], [1, 5, 40],
];
const END_APPROACH = [[0, 0.5, 28], [0, 0.15, 14], [0, 0, 0]];

export const SECTIONS = [
  { id: 'access', u0: 0.0, w: 3.7, h: 3.3, eye: 1.55, n: 4.2 },
  { id: 'gallery', u0: 0.2, w: 5.0, h: 4.3, eye: 1.8, n: 3.0 },
  { id: 'vault', u0: 0.43, w: 7.2, h: 7.4, eye: 2.4, n: 2.3 },
  { id: 'narrows', u0: 0.67, w: 3.3, h: 3.0, eye: 1.5, n: 4.6 },
  { id: 'hall', u0: 0.84, w: 12, h: 10, eye: 2.4, n: 3.2 },
];

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x) => { const s = Math.sin(x * 127.1 + 17.3) * 43758.5453; return s - Math.floor(s); };

/** Cross-section dimensions at path fraction u (blended between sections). */
export function dimsAt(u, hallEye) {
  const out = { ...SECTIONS[0] };
  for (let i = 1; i < SECTIONS.length; i++) {
    const s = SECTIONS[i];
    const width = s.id === 'hall' ? 0.07 : 0.03;
    const t = smooth(s.u0 - width, s.u0 + width, u);
    const eye = s.id === 'hall' ? hallEye : s.eye;
    out.w += (s.w - out.w) * t;
    out.h += (s.h - out.h) * t;
    out.eye += (eye - out.eye) * t;
    out.n += (s.n - out.n) * t;
  }
  return out;
}

function profile(theta, d) {
  const a = d.w / 2, b = d.h / 2, yc = b - d.eye;
  const c = Math.cos(theta), s = Math.sin(theta), e = 2 / d.n;
  const x = a * Math.sign(c) * Math.pow(Math.abs(c), e);
  const y = yc + b * Math.sign(s) * Math.pow(Math.abs(s), e);
  const gx = Math.pow(Math.abs(x / a), d.n - 1) * Math.sign(x) / a;
  const gy = Math.pow(Math.abs((y - yc) / b), d.n - 1) * Math.sign(y - yc) / b;
  const gl = Math.hypot(gx, gy) || 1;
  return { x, y, nx: -gx / gl, ny: -gy / gl };
}

// Angular zones of the profile (CCW from the right end of the floor).
const DF = 0.62, DC = 0.82;
const ZONES = {
  wallR: [-Math.PI / 2 + DF, Math.PI / 2 - DC],
  ceiling: [Math.PI / 2 - DC, Math.PI / 2 + DC],
  wallL: [Math.PI / 2 + DC, (3 * Math.PI) / 2 - DF],
  floor: [(3 * Math.PI) / 2 - DF, (3 * Math.PI) / 2 + DF],
};

function dataTexture(data, size, srgb = false) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/**
 * Compact procedural PBR family for the tunnel. One 4x2 architectural tile per repeat, with
 * coherent albedo / height / roughness. Stone is mineral and matte, titanium is finely brushed,
 * bronze is warmer with a slow patina; no metal reuses the stone albedo.
 */
function pbrMaps(size, seed, kind) {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const g = (i, j) => hash(i * 12.9898 + j * 78.233 + seed * 7.13);
  const vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return g(xi, yi) * (1 - u) * (1 - v) + g(xi + 1, yi) * u * (1 - v) + g(xi, yi + 1) * (1 - u) * v + g(xi + 1, yi + 1) * u * v;
  };
  const cw = size / 4, ch = size / 2; // the tile really is 4 columns x 2 rows
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = Math.floor(x / cw), cy = Math.floor(y / ch);
      const fx = (x % cw) / cw, fy = (y % ch) / ch;
      const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
      const seam = 1 - smooth(0.004, 0.045, edge);
      const cell = hash(cx * 7.1 + cy * 13.3 + seed);
      const fine = vn(x * 0.83, y * 0.83);
      const mid = vn(x * 0.23, y * 0.23);
      const broad = vn(x * 0.07, y * 0.07);
      let rgb, roughV, aoV;
      if (kind === 'stone') {
        const vein = Math.pow(1 - Math.abs(Math.sin((x * 0.045 + y * 0.018 + broad * 2.4) * Math.PI)), 12) * mid;
        height[y * size + x] = 0.55 + 0.17 * mid + 0.07 * fine - 0.42 * seam + 0.05 * vein;
        const k = (0.76 + 0.28 * mid + 0.07 * cell) * (1 - 0.5 * seam) * (0.94 + 0.12 * broad);
        rgb = [0.47, 0.44, 0.40].map((c) => clamp(c * k + 0.035 * vein));
        roughV = clamp(0.76 + 0.16 * fine + 0.08 * seam);
        aoV = clamp(1 - 0.55 * seam - 0.07 * (1 - smooth(0.0, 0.14, edge)));
      } else if (kind === 'titanium') {
        const brush = vn(x * 0.035, y * 0.78);
        height[y * size + x] = 0.5 + 0.18 * brush + 0.04 * fine - 0.12 * seam;
        const k = (0.86 + 0.2 * brush + 0.06 * cell) * (1 - 0.22 * seam);
        rgb = [0.58, 0.62, 0.67].map((c) => clamp(c * k));
        roughV = clamp(0.26 + 0.2 * brush + 0.07 * seam);
        aoV = clamp(1 - 0.18 * seam);
      } else {
        const brush = vn(x * 0.055 + y * 0.018, y * 0.6);
        const patina = vn(x * 0.09, y * 0.09);
        height[y * size + x] = 0.5 + 0.16 * brush + 0.05 * mid - 0.16 * seam;
        const k = (0.82 + 0.22 * brush + 0.09 * patina) * (1 - 0.26 * seam);
        rgb = [0.56, 0.40, 0.25].map((c) => clamp(c * k));
        roughV = clamp(0.32 + 0.2 * brush + 0.09 * patina + 0.06 * seam);
        aoV = clamp(1 - 0.24 * seam);
      }
      const o = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) albedo[o + c] = Math.round(rgb[c] * 255);
      albedo[o + 3] = 255;
      const rv = Math.round(roughV * 255);
      rough[o] = rough[o + 1] = rough[o + 2] = rv;
      rough[o + 3] = 255;
      const bv = Math.round(clamp(height[y * size + x]) * 255);
      bump[o] = bump[o + 1] = bump[o + 2] = bv;
      bump[o + 3] = 255;
    }
  }
  return {
    albedo: dataTexture(albedo, size, true),
    bump: dataTexture(bump, size),
    rough: dataTexture(rough, size),
  };
}

/** PMREM-only studio for the entrance: no downloaded HDRI, no extra runtime shadow lights. */
export function createTunnelEnvScene() {
  const sc = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(50, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vD;
        void main(){
          float h = smoothstep(-0.45, 0.9, vD.y);
          vec3 lo = vec3(0.010, 0.012, 0.016);
          vec3 mid = vec3(0.035, 0.040, 0.050);
          vec3 hi = vec3(0.080, 0.087, 0.098);
          vec3 col = mix(lo, mix(mid, hi, smoothstep(0.1, 1.0, h)), h);
          col += vec3(0.045, 0.031, 0.018) * exp(-abs(vD.y + 0.06) * 11.0);
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  sc.add(dome);
  const panel = (c, i, sx, sy, sz, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
    m.position.set(x, y, z);
    sc.add(m);
  };
  panel('#ffe6c4', 8.0, 15, 0.45, 3.0, 0, 17, 0);    // warm overhead ribbon
  panel('#a7dfe8', 3.4, 0.45, 7.5, 13, -23, 5, 2);   // cool side fill
  panel('#ffd2a0', 2.8, 0.5, 5.5, 11, 23, 3, 5);     // warm bounce side
  panel('#fff2dc', 10, 8, 8, 0.45, 0, 3, -40);       // bright gateway panel
  panel('#c69a6a', 1.8, 11, 0.4, 12, -2, -13, 14);   // low warm floor bounce
  panel('#b8dbe2', 1.4, 7, 0.35, 9, 12, -9, -12);    // distant cool spill
  return sc;
}

export function createTunnel({ tier, gateY = 2.7, envTex = null }) {
  const lo = tier?.name === 'lo';
  const floorWorld = 0.35;
  const hallEye = gateY - floorWorld;
  const floorRel = -hallEye;

  const curve = new THREE.CatmullRomCurve3([...WAYPOINTS, ...END_APPROACH].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  curve.arcLengthDivisions = 3000;
  const L = curve.getLength();
  const ds = lo ? 1.1 : 0.75;
  const N = Math.ceil(L / ds);
  const up = new THREE.Vector3(0, 1, 0);

  // ---- frames along the path (with banking), sampled once ---------------------------------
  const P = [], T = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    P.push(curve.getPointAt(u));
    T.push(curve.getTangentAt(u).normalize());
  }
  let prev = Math.atan2(T[0].x, -T[0].z);
  const yaw = [prev];
  for (let i = 1; i <= N; i++) {
    let a = Math.atan2(T[i].x, -T[i].z);
    while (a - prev > Math.PI) a -= 2 * Math.PI;
    while (a - prev < -Math.PI) a += 2 * Math.PI;
    yaw.push(a);
    prev = a;
  }
  const dstep = L / N;
  let roll = yaw.map((a, i) => (i === 0 ? 0 : ((a - yaw[i - 1]) / dstep) * 6.0));
  for (let pass = 0; pass < 3; pass++) { // smooth over roughly +/-10 m
    const k = Math.round(7 / dstep);
    roll = roll.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - k); j <= Math.min(N, i + k); j++) { s += roll[j]; c++; } return s / c; });
  }
  roll = roll.map((r) => Math.max(-0.3, Math.min(0.3, r)));
  const R = [], U = [];
  for (let i = 0; i <= N; i++) {
    const r0 = new THREE.Vector3().crossVectors(T[i], up).normalize();
    const u0 = new THREE.Vector3().crossVectors(r0, T[i]).normalize();
    const q = new THREE.Quaternion().setFromAxisAngle(T[i], roll[i]);
    R.push(r0.applyQuaternion(q));
    U.push(u0.applyQuaternion(q));
  }
  const idxAt = (s) => Math.min(N - 1e-6, Math.max(0, s / dstep));
  /** Interpolated frame at arc length s (0..L). */
  function frameAt(s, out = {}) {
    const f = idxAt(s), i = Math.floor(f), t = f - i;
    out.P = (out.P || new THREE.Vector3()).lerpVectors(P[i], P[Math.min(N, i + 1)], t);
    out.T = (out.T || new THREE.Vector3()).lerpVectors(T[i], T[Math.min(N, i + 1)], t).normalize();
    out.R = (out.R || new THREE.Vector3()).lerpVectors(R[i], R[Math.min(N, i + 1)], t).normalize();
    out.U = (out.U || new THREE.Vector3()).lerpVectors(U[i], U[Math.min(N, i + 1)], t).normalize();
    out.roll = roll[i] + (roll[Math.min(N, i + 1)] - roll[i]) * t;
    return out;
  }

  // ---- materials ---------------------------------------------------------------------------
  const stoneSize = tier?.tunnelStoneMap || (lo ? 128 : 256);
  const metalSize = tier?.tunnelMetalMap || (lo ? 64 : 128);
  const stoneMaps = pbrMaps(stoneSize, 3, 'stone');
  const tiMaps = pbrMaps(metalSize, 11, 'titanium');
  const bronzeMaps = pbrMaps(metalSize, 17, 'bronze');
  const allMaps = [...Object.values(stoneMaps), ...Object.values(tiMaps), ...Object.values(bronzeMaps)];
  const env = envTex ? { envMap: envTex } : {};
  // Height/bump instead of a tangent-space normal map keeps shader cost close to the verified
  // baseline while still giving each material its own mineral/brushed/bronze relief.
  const stoneStandard = (color, vertexColors) => new THREE.MeshStandardMaterial({
    color, map: stoneMaps.albedo, bumpMap: stoneMaps.bump, bumpScale: 0.85,
    roughnessMap: stoneMaps.rough, roughness: 1, metalness: 0.04,
    vertexColors, envMapIntensity: 0.62, ...env,
  });
  const metalStandard = (maps, color, metalness, envMapIntensity, vertexColors) => new THREE.MeshStandardMaterial({
    color, map: maps.albedo, bumpMap: maps.bump, bumpScale: 0.45,
    roughnessMap: maps.rough, roughness: 1, metalness,
    vertexColors, envMapIntensity, ...env,
  });
  const mats = {
    stone: stoneStandard('#ffffff', true),
    stoneWarm: stoneStandard('#d9c6a8', false),
    stoneCool: stoneStandard('#a9c4cc', false),
    titanium: metalStandard(tiMaps, '#ffffff', 0.9, 1.15, true),
    titaniumPlain: metalStandard(tiMaps, '#ffffff', 0.9, 1.15, false),
    bronze: metalStandard(bronzeMaps, '#ffffff', 0.95, 1.1, true),
    bronzePlain: metalStandard(bronzeMaps, '#ffffff', 0.95, 1.1, false),
    champagne: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe3b5').multiplyScalar(2.6) }),
    warm: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc98a').multiplyScalar(2.2) }),
    cool: new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe6ee').multiplyScalar(2.2) }),
    dark: new THREE.MeshBasicMaterial({ color: '#07080a' }),
  };
  const secMat = {
    access: { floor: 'stone', wall: 'stone', ceiling: 'stone' },
    gallery: { floor: 'stone', wall: 'titanium', ceiling: 'stone' },
    vault: { floor: 'stone', wall: 'stone', ceiling: 'titanium' },
    narrows: { floor: 'stone', wall: 'stone', ceiling: 'bronze' },
    hall: { floor: 'stone', wall: 'stone', ceiling: 'stone' },
  };
  const group = new THREE.Group();
  group.name = 'EntranceTunnel';
  const secBounds = SECTIONS.map((s, i) => [s.u0 * N, (i + 1 < SECTIONS.length ? SECTIONS[i + 1].u0 : 1) * N]);
  const secOf = (u) => { let k = 0; for (let i = 0; i < SECTIONS.length; i++) if (u >= SECTIONS[i].u0) k = i; return SECTIONS[k]; };

  // ---- swept shell, one mesh per section and zone group ----------------------------------
  function sweep(i0, i1, zones, material, tint = 1) {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    const rings = [];
    for (let i = Math.round(i0); i <= Math.round(i1); i++) rings.push(i);
    const zoneRanges = zones.map((z) => ZONES[z]);
    let base = 0;
    for (const [a0, a1] of zoneRanges) {
      const M = Math.max(2, Math.round(((a1 - a0) / (2 * Math.PI)) * (lo ? 22 : 34)));
      for (let ri = 0; ri < rings.length; ri++) {
        const i = rings[ri];
        const d = dimsAt(i / N, hallEye);
        const vr = 0.94 + 0.08 * hash(Math.floor(i / 3));
        for (let j = 0; j <= M; j++) {
          const th = a0 + ((a1 - a0) * j) / M;
          const pt = profile(th, d);
          pos.push(
            P[i].x + R[i].x * pt.x + U[i].x * pt.y, P[i].y + R[i].y * pt.x + U[i].y * pt.y, P[i].z + R[i].z * pt.x + U[i].z * pt.y
          );
          nor.push(R[i].x * pt.nx + U[i].x * pt.ny, R[i].y * pt.nx + U[i].y * pt.ny, R[i].z * pt.nx + U[i].z * pt.ny);
          uv.push(i * dstep * 0.25, th * 1.2);
          // baked occlusion: darker at the floor corners and ceiling, slight per-ring variation
          const corner = 1 - 0.38 * smooth(0.55, 1.0, Math.abs(pt.x) / (d.w / 2)) * (1 - smooth(-d.eye, -d.eye + 0.8, pt.y) * 0.5);
          const ceil = 1 - 0.18 * smooth(0.3, 1, (pt.y + d.eye) / d.h);
          const c = vr * corner * ceil * tint;
          col.push(c, c, c);
        }
      }
      const rowN = M + 1;
      for (let ri = 0; ri < rings.length - 1; ri++) {
        for (let j = 0; j < M; j++) {
          const a = base + ri * rowN + j, b = base + (ri + 1) * rowN + j, c2 = a + 1, d2 = b + 1;
          idx.push(a, c2, b, b, c2, d2);
        }
      }
      base += rings.length * rowN;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  SECTIONS.forEach((s, k) => {
    const [i0, i1] = secBounds[k];
    const m = secMat[s.id];
    sweep(i0, i1, ['floor'], mats[m.floor]);
    sweep(i0, i1, ['wallR', 'wallL'], mats[m.wall], m.wall === 'titanium' ? 0.95 : 1);
    sweep(i0, i1, ['ceiling'], mats[m.ceiling], m.ceiling === 'stone' ? 0.8 : 1);
  });

  // ---- baked detail geometry, merged per material ----------------------------------------
  const detail = tier?.tunnelDetail ?? !lo;
  const bake = { stone: [], titanium: [], bronze: [], champagne: [], warm: [], cool: [], dark: [] };
  const fr = {};
  const basis = new THREE.Matrix4();
  const place = (geo, s, x, y) => {
    frameAt(Math.min(L, Math.max(0, s)), fr);
    const z = new THREE.Vector3().crossVectors(fr.R, fr.U);
    basis.makeBasis(fr.R, fr.U, z);
    basis.setPosition(fr.P.x + fr.R.x * x + fr.U.x * y, fr.P.y + fr.R.y * x + fr.U.y * y, fr.P.z + fr.R.z * x + fr.U.z * y);
    geo.applyMatrix4(basis);
    return geo;
  };
  // Only substantial fins/beams get a bevel; hairline reveals stay plain boxes so the merged
  // detail buckets do not explode in triangle count. Low tier keeps everything plain.
  const box = (key, s, x, y, sx, sy, sz, bevel = 0.045) => {
    const r = detail ? Math.min(bevel, sx * 0.45, sy * 0.45, sz * 0.45) : 0;
    const geo = r >= 0.03 ? new RoundedBoxGeometry(sx, sy, sz, 1, r) : new THREE.BoxGeometry(sx, sy, sz);
    bake[key].push(place(geo, s, x, y));
  };
  function ring(key, s, outset0, depth, thick = 0.35, dimsOverride = null) {
    const outset = Math.max(0.035, outset0);
    const d = dimsOverride || dimsAt(s / L, hallEye);
    const K = tier?.tunnelRibSegments || (lo ? 24 : 36);
    const outer = [], inner = [];
    for (let k = 0; k < K; k++) {
      const th = -Math.PI / 2 + (2 * Math.PI * k) / K;
      const o = profile(th, { ...d, w: d.w + 2 * (outset + thick), h: d.h + 2 * (outset + thick), eye: d.eye + outset + thick });
      const n2 = profile(th, { ...d, w: d.w + 2 * outset, h: d.h + 2 * outset, eye: d.eye + outset });
      outer.push(new THREE.Vector2(o.x, o.y));
      inner.push(new THREE.Vector2(n2.x, n2.y));
    }
    const shape = new THREE.Shape(outer);
    shape.holes.push(new THREE.Path(inner));
    const bevel = detail && thick >= 0.2 && depth >= 0.26; // main structural ribs only
    const BevelSize = Math.min(0.025, thick * 0.22);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth, steps: 1, curveSegments: detail ? 2 : 1,
      bevelEnabled: bevel, bevelThickness: Math.min(0.025, depth * 0.18), bevelSize: BevelSize, bevelSegments: 1,
    });
    g.translate(0, 0, -depth / 2);
    bake[key].push(place(g, s, 0, 0));
  }
  function stripSweep(key, i0, i1, theta, halfW, inset = 0.02) {
    const pos = [], idx = [];
    for (let i = Math.round(i0); i <= Math.round(i1); i++) {
      const d = dimsAt(i / N, hallEye);
      const a = profile(theta - 0.01, d), b = profile(theta + 0.01, d);
      const tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1;
      const c = profile(theta, d);
      for (const sgn of [-1, 1]) {
        const x = c.x + (tx / tl) * halfW * sgn + c.nx * inset, y = c.y + (ty / tl) * halfW * sgn + c.ny * inset;
        pos.push(P[i].x + R[i].x * x + U[i].x * y, P[i].y + R[i].y * x + U[i].y * y, P[i].z + R[i].z * x + U[i].z * y);
      }
    }
    const rows = pos.length / 6;
    for (let r = 0; r < rows - 1; r++) { const a = r * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    bake[key].push(g.toNonIndexed());
  }
  const rim = (k) => { const [a, b2] = secBounds[k]; return [a * dstep, b2 * dstep]; };

  // Continuous baseboards, shadow reveals and narrow wall inlays. These are strips in the existing
  // merged buckets, not new objects, so draw calls stay flat while edges read clearly up close.
  for (let k = 0; k < SECTIONS.length; k++) {
    const [i0, i1] = secBounds[k];
    stripSweep('dark', i0, i1, ZONES.floor[0] - 2 * Math.PI + 0.13, 0.055, 0.035);
    stripSweep('dark', i0, i1, ZONES.floor[1] - 0.13, 0.055, 0.035);
    stripSweep(k % 2 ? 'bronze' : 'champagne', i0, i1, Math.PI / 2 - 0.92, 0.025, 0.045);
    stripSweep(k % 2 ? 'cool' : 'champagne', i0, i1, Math.PI / 2 + 0.92, 0.025, 0.045);
  }

  // access: shallow stone ribs with titanium edging, cool low strips
  { const [a, b] = rim(0);
    for (let s = a + 6; s < b - 2; s += 7.5) {
      ring('dark', s - 0.26, 0.045, 0.14, 0.1);
      ring('stone', s, 0.02, 0.5, 0.42);
      ring('titanium', s, 0.0, 0.14, 0.08);
    }
    for (let s = a + 3; s < b - 2; s += 3.6) { const d = dimsAt(s / L, hallEye); for (const sg of [-1, 1]) box('dark', s, sg * (d.w / 2 - 0.03), 0.05, 0.045, d.h * 0.5, 0.045, 0.012); }
    stripSweep('cool', secBounds[0][0], secBounds[0][1], ZONES.floor[0] - 2 * Math.PI + 0.06, 0.05);
    stripSweep('cool', secBounds[0][0], secBounds[0][1], ZONES.floor[1] - 0.06, 0.05); }
  // gallery: panel seams, bronze ribs, continuous champagne ceiling line
  { const [a, b] = rim(1);
    for (let s = a + 4; s < b - 2; s += 9) { ring('dark', s - 0.2, 0.04, 0.12, 0.1); ring('bronze', s, 0.02, 0.32, 0.22); }
    for (let s = a + 3; s < b - 1; s += 1.5) { const d = dimsAt(s / L, hallEye); for (const sg of [-1, 1]) box('dark', s, sg * (d.w / 2 - 0.02), 0.1, 0.05, d.h * 0.62, 0.05, 0.012); }
    stripSweep('champagne', secBounds[1][0], secBounds[1][1], Math.PI / 2, 0.1); }
  // vault: buttresses with light slots between them, titanium ceiling fins
  { const [a, b] = rim(2);
    for (let s = a + 5; s < b - 3; s += 8) {
      const d = dimsAt(s / L, hallEye);
      for (const sg of [-1, 1]) {
        box('dark', s - 0.62, sg * (d.w / 2 - 0.22), d.h / 2 - d.eye, 0.1, d.h * 0.82, 0.18, 0.02);
        box('stone', s, sg * (d.w / 2 - 0.35), d.h / 2 - d.eye, 0.9, d.h * 0.86, 1.4);
        box('warm', s + 4, sg * (d.w / 2 - 0.08), d.h / 2 - d.eye - 0.3, 0.05, d.h * 0.64, 0.28, 0.012);
      }
      ring('titanium', s + 4, 0.02, 0.26, 0.2);
    }
    stripSweep('warm', secBounds[2][0], secBounds[2][1], Math.PI / 2 - 0.5, 0.07);
    stripSweep('warm', secBounds[2][0], secBounds[2][1], Math.PI / 2 + 0.5, 0.07); }
  // narrows: compressed, dark, overhead cross-beams, a single faint bronze marker line
  { const [a, b] = rim(3);
    for (let s = a + 2; s < b - 1; s += 4.2) {
      const d = dimsAt(s / L, hallEye);
      box('dark', s - 0.26, 0, d.h - d.eye - 0.12, d.w * 0.98, 0.14, 0.16, 0.018);
      box('bronze', s, 0, d.h - d.eye - 0.12, d.w * 0.96, 0.22, 0.45);
    }
    stripSweep('warm', secBounds[3][0], secBounds[3][1], ZONES.floor[0] - 2 * Math.PI + 0.02, 0.025); }
  // hall: titanium ribs, a colonnade of tall fins with champagne edges, bronze floor guide lines
  { const [a] = rim(4);
    for (let s = a + 4; s < L - 6; s += 8) {
      const d = dimsAt(s / L, hallEye);
      ring('titanium', s, 0.0, 0.3, 0.3);
      for (const sg of [-1, 1]) {
        box('dark', s + 3.6, sg * (d.w / 2 - 1.3), d.h / 2 - d.eye, 0.06, d.h * 0.92, 0.16, 0.014);
        box('stone', s + 4, sg * (d.w / 2 - 1.3), d.h / 2 - d.eye, 0.9, d.h * 0.9, 0.9);
        box('champagne', s + 4, sg * (d.w / 2 - 1.3 - 0.47), d.h / 2 - d.eye, 0.04, d.h * 0.86, 0.14, 0.01);
      }
    }
    stripSweep('champagne', secBounds[4][0], secBounds[4][1], Math.PI / 2, 0.14);
    stripSweep('champagne', secBounds[4][0], secBounds[4][1], Math.PI / 2 - 0.55, 0.1);
    stripSweep('cool', secBounds[4][0], secBounds[4][1], Math.PI / 2 + 0.55, 0.1);
    for (const sg of [-1, 1]) box('bronze', (a + L) / 2, sg * 1.6, -hallEye + 0.03, 0.07, 0.04, L - a - 2); }
  // transition portals between sections hide the material seams
  for (let k = 1; k < SECTIONS.length; k++) {
    const s = SECTIONS[k].u0 * L;
    ring('dark', s - 0.34, 0.04, 0.18, 0.11);
    ring(k % 2 ? 'bronze' : 'titanium', s, 0.0, 0.9, 0.55);
  }
  // gateway-adjacent shell: a last shadow reveal and metal edge before the aperture
  ring('dark', L - 1.1, 0.04, 0.24, 0.14);
  ring('bronze', L - 0.7, 0.0, 0.18, 0.12);
  const keyMat = { stone: mats.stoneWarm, titanium: mats.titaniumPlain, bronze: mats.bronzePlain, champagne: mats.champagne, warm: mats.warm, cool: mats.cool, dark: mats.dark };
  for (const [k, list] of Object.entries(bake)) {
    if (!list.length) continue;
    const norm = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); if (!n.attributes.normal) n.computeVertexNormals(); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((n.attributes.position.count) * 2), 2)); return n; });
    const merged = mergeGeometries(norm, false);
    const mesh = new THREE.Mesh(merged, keyMat[k]);
    mesh.frustumCulled = false;
    group.add(mesh);
    list.forEach((g) => g.dispose());
  }

  // ---- the gateway ------------------------------------------------------------------------
  const gw = new THREE.Group();
  gw.name = 'Gateway';
  const apW = 4.8, apH = 5.8, aT = floorRel + apH;
  const hallTop = floorRel + 10;
  const gbox = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); gw.add(m); return m; };
  // end wall (left half warm stone, right half cool stone), 2.6 m thick, with the aperture cut
  gbox(mats.stoneWarm, 6 - apW / 2, 10, 2.6, -(apW / 2 + (6 - apW / 2) / 2), floorRel + 5, -1.3);
  gbox(mats.stoneCool, 6 - apW / 2, 10, 2.6, apW / 2 + (6 - apW / 2) / 2, floorRel + 5, -1.3);
  gbox(mats.stone === undefined ? mats.stoneWarm : mats.stoneCool, apW, hallTop - aT, 2.6, 0, aT + (hallTop - aT) / 2, -1.3);
  // nested frame: three stepped titanium/bronze reveals around the aperture
  for (let k = 0; k < 3; k++) {
    const o = 0.18 + k * 0.34, th = 0.16;
    const m = k === 1 ? mats.bronzePlain : mats.titaniumPlain;
    const zz = 0.2 + k * 0.28;
    gbox(m, th, apH + 2 * o, 0.34, -(apW / 2 + o), floorRel + apH / 2, zz);
    gbox(m, th, apH + 2 * o, 0.34, apW / 2 + o, floorRel + apH / 2, zz);
    gbox(m, apW + 2 * o + th, th, 0.34, 0, aT + o, zz);
  }
  gbox(mats.bronzePlain, apW + 1.4, 0.16, 1.2, 0, floorRel + 0.05, 0.1); // threshold sill
  // jamb light slits: warm on the left (Above), cool on the right (Below)
  gbox(mats.champagne, 0.07, apH, 0.1, -(apW / 2 + 0.06), floorRel + apH / 2, 0.15);
  gbox(mats.cool, 0.07, apH, 0.1, apW / 2 + 0.06, floorRel + apH / 2, 0.15);
  // waterline inlay across the end wall at mid-aperture height
  gbox(mats.bronzePlain, 6 - apW / 2, 0.07, 0.06, -(apW / 2 + (6 - apW / 2) / 2), floorRel + apH / 2, 0.06);
  gbox(mats.bronzePlain, 6 - apW / 2, 0.07, 0.06, apW / 2 + (6 - apW / 2) / 2, floorRel + apH / 2, 0.06);
  // lintel inlay
  gbox(mats.champagne, apW + 1.0, 0.06, 0.08, 0, aT + 0.95, 0.12);
  // door leaves (slide apart): brushed titanium with a bronze edge and a centre light seam
  const leafW = apW / 2 + 0.02;
  const leaf = (sg) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(leafW, apH, 0.3), mats.titaniumPlain);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, apH, 0.34), mats.bronzePlain);
    edge.position.x = -sg * (leafW / 2 - 0.03);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, apH * 0.9, 0.34), sg < 0 ? mats.champagne : mats.cool);
    seam.position.x = -sg * (leafW / 2 - 0.09);
    g.add(body, edge, seam);
    g.position.set(sg * leafW / 2, floorRel + apH / 2, 0.25);
    gw.add(g);
    return g;
  };
  const leafL = leaf(-1), leafR = leaf(1);
  // the veil: warm sky above a sinuous waterline, turquoise below; dissolves as the doors finish
  const veilMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 } },
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uAlpha; varying vec2 vUv;
      float hazeAt(vec2 p, float t){
        float a = sin(p.x*2.1 + t) * sin(p.y*1.7 - t*0.7);
        float b = sin((p.x + p.y)*3.3 - t*0.4);
        return 0.5 + 0.25*a + 0.25*b;
      }
      float causticAt(vec2 p, float t){
        vec2 w = p + vec2(sin(p.y*1.9 + t*0.8), cos(p.x*1.5 - t*0.6))*0.55;
        float a = pow(1.0 - clamp(abs(sin(w.x*2.4 + t)*sin(w.y*2.7 - t*0.8)), 0.0, 1.0), 6.0);
        float b = pow(1.0 - clamp(abs(sin(w.y*3.9 + t*0.6)*sin(w.x*3.1 - t)), 0.0, 1.0), 8.0);
        return clamp(a*0.7 + b*0.5, 0.0, 1.0);
      }
      void main(){
        vec2 p = vUv;
        float wave = 0.5
          + 0.016*sin(p.x*13.0 + uTime*1.1)
          + 0.008*sin(p.x*29.0 - uTime*1.7)
          + 0.004*sin(p.x*53.0 + uTime*2.3);
        float below = smoothstep(wave + 0.004, wave - 0.004, p.y);
        float haze = hazeAt(p*4.0, uTime*0.22);
        vec3 warm = mix(vec3(0.94,0.78,0.55), vec3(1.0,0.91,0.74), smoothstep(0.42,1.0,p.y));
        warm *= 0.92 + 0.16*haze;
        float sun = exp(-length((p - vec2(0.5,0.68))*vec2(1.5,1.9))*4.2);
        warm += vec3(1.0,0.78,0.52) * sun * 0.34;
        vec3 cool = mix(vec3(0.035,0.22,0.30), vec3(0.16,0.58,0.63), causticAt(p*7.0, uTime*0.7));
        cool *= 0.62 + 0.46*(1.0 - p.y);
        vec3 col = mix(warm, cool, below);
        col += vec3(1.0,0.96,0.86) * exp(-abs(p.y - wave)*115.0) * 1.15;
        col *= 0.96 + 0.06*haze;
        gl_FragColor = vec4(col, uAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(apW, apH), veilMat);
  veil.position.set(0, floorRel + apH / 2, -0.45);
  veil.renderOrder = 5;
  gw.add(veil);
  group.add(gw);

  const state = { doors: 0, veil: 1 };
  function setDoors(o) {
    state.doors = o;
    const x = leafW / 2 + o * (leafW + 0.25);
    leafL.position.x = -x;
    leafR.position.x = x;
  }
  function setVeil(a) {
    state.veil = a;
    veilMat.uniforms.uAlpha.value = a;
    veil.visible = a > 0.002;
  }
  function update(t) { veilMat.uniforms.uTime.value = t; }

  const disposables = [];
  group.traverse((o) => { if (o.geometry) disposables.push(o.geometry); });
  disposables.push(...Object.values(mats), ...allMaps, veilMat);

  return {
    group, length: L, N, ds: dstep, gateY, floorRel, hallEye, curve, mats, frameAt, veil, setDoors, setVeil, update,
    sectionAt: (s) => secOf(s / L).id,
    dispose() {
      group.removeFromParent();
      disposables.forEach((d) => d.dispose?.());
    },
  };
}

/** Path analysis for design and tests: radius of curvature, peak yaw rate at a given speed. */
export function analyzePath(tunnel, speedAt = () => 55) {
  const { frameAt, length: L } = tunnel;
  const out = { minRadius: Infinity, minRadiusAt: 0, maxYawDegPerS: 0, maxPitchDeg: 0, maxRollDeg: 0 };
  let prev = frameAt(0, {}).T.clone();
  for (let s = 1; s <= L; s += 1) {
    const f = frameAt(s, {});
    const yaw = Math.abs(Math.atan2(f.T.x, -f.T.z) - Math.atan2(prev.x, -prev.z));
    const ang = Math.min(yaw, 2 * Math.PI - yaw);
    if (ang > 1e-4) {
      const r = 1 / ang;
      if (r < out.minRadius) { out.minRadius = r; out.minRadiusAt = s; }
      out.maxYawDegPerS = Math.max(out.maxYawDegPerS, ((ang * speedAt(s)) * 180) / Math.PI);
    }
    out.maxPitchDeg = Math.max(out.maxPitchDeg, Math.abs((Math.asin(f.T.y) * 180) / Math.PI));
    out.maxRollDeg = Math.max(out.maxRollDeg, Math.abs((f.roll * 180) / Math.PI));
    prev = f.T.clone();
  }
  return out;
}
