import * as THREE from 'three';

/**
 * Shared medium state. One set of uniforms drives every patched material, so switching
 * between Above and Below (or blending across the waterline later) never recompiles shaders.
 */
export const MEDIUM = {
  uTime: { value: 0 },
  uSubmerged: { value: 0 }, // 0 = camera in air, 1 = camera under water
  uCaustics: { value: 1.0 },
  uAbsorb: { value: new THREE.Vector3(0.16, 0.055, 0.04) }, // per-metre RGB absorption (red goes first)
  uSurfaceY: { value: 0 },
};

const CAUSTIC_GLSL = /* glsl */ `
uniform float uTime;
uniform float uSubmerged;
uniform float uCaustics;
uniform vec3 uAbsorb;
uniform float uSurfaceY;
varying vec3 vL3World;
float l3Hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float l3Noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(l3Hash(i), l3Hash(i + vec2(1.0, 0.0)), u.x), mix(l3Hash(i + vec2(0.0, 1.0)), l3Hash(i + 1.0), u.x), u.y);
}
float l3Caustic(vec2 p, float t) {
  vec2 q = p * 0.42;
  vec2 w = q + vec2(sin(q.y * 1.7 + t * 0.9), cos(q.x * 1.3 - t * 0.7)) * 0.65;
  float c = abs(sin(w.x * 2.1 + t) * sin(w.y * 2.3 - t * 0.8));
  vec2 w2 = q * 1.7 + vec2(cos(q.y * 2.1 - t * 0.6), sin(q.x * 1.9 + t * 0.5)) * 0.5;
  c += abs(sin(w2.x * 1.9 - t * 0.7) * sin(w2.y * 2.2 + t));
  return pow(1.0 - clamp(c * 0.55, 0.0, 1.0), 7.0);
}
`;

/**
 * Adds underwater response to a built-in lit material: animated caustics on up-facing
 * surfaces below the waterline and depth-dependent colour absorption. Gated by uSubmerged,
 * so Above rendering is unchanged when the camera is in air.
 *
 * V1 options (compile-time defines, no per-frame cost when unused):
 *  weather: world-space macro variation that breaks texture tiling, plus a darker wet band and
 *           contact darkening where surfaces meet the water.
 *  rock:    triplanar scanned-rock albedo (tinted by vertex colour), for procedural terrain.
 */
export function patchUnderwater(material, { weather = false, rock = null } = {}) {
  if (material.userData.l3Underwater) return material;
  material.userData.l3Underwater = true;
  if (weather || rock) material.defines = { ...(material.defines || {}), ...(weather ? { L3_WEATHER: '' } : {}), ...(rock ? { L3_ROCK: '' } : {}) };
  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile?.call(material, shader, renderer);
    Object.assign(shader.uniforms, MEDIUM);
    if (rock) shader.uniforms.uRock = { value: rock };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL3World;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 l3wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    l3wp = instanceMatrix * l3wp;
  #endif
  vL3World = (modelMatrix * l3wp).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${CAUSTIC_GLSL}\n#ifdef L3_ROCK\nuniform sampler2D uRock;\n#endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  #ifdef L3_ROCK
    vec3 l3gn = normalize(cross(dFdx(vL3World), dFdy(vL3World)));
    vec3 l3bw = pow(abs(l3gn), vec3(4.0));
    l3bw /= (l3bw.x + l3bw.y + l3bw.z);
    vec3 l3p = vL3World * 0.085;
    vec3 l3rock = texture2D(uRock, l3p.zy).rgb * l3bw.x + texture2D(uRock, l3p.xz).rgb * l3bw.y + texture2D(uRock, l3p.xy).rgb * l3bw.z;
    vec3 l3rock2 = texture2D(uRock, l3p.xz * 0.23 + 0.37).rgb;
    diffuseColor.rgb *= mix(l3rock, l3rock2, 0.35) * 2.6;
  #endif
  #ifdef L3_WEATHER
    float l3m = l3Noise(vL3World.xz * 0.09 + vL3World.y * 0.05) * 0.65 + l3Noise(vL3World.xz * 0.6 + vL3World.yy * 0.4) * 0.35;
    diffuseColor.rgb *= mix(0.82, 1.07, l3m);
    float l3streak = l3Noise(vec2((vL3World.x + vL3World.z) * 2.3, vL3World.y * 0.35));
    diffuseColor.rgb *= mix(1.0, 0.9, smoothstep(0.55, 0.9, l3streak));
    float l3aboveW = vL3World.y - uSurfaceY;
    float l3wet = (1.0 - smoothstep(0.0, 0.6, l3aboveW)) * step(-0.35, l3aboveW);
    diffuseColor.rgb *= mix(1.0, 0.58, l3wet * (1.0 - uSubmerged));
  #endif`)
      .replace('#include <opaque_fragment>', `
  if (uSubmerged > 0.001) {
    float l3depth = max(uSurfaceY - vL3World.y, 0.0);
    vec3 l3n = inverseTransformDirection(normal, viewMatrix);
    float l3up = clamp(l3n.y * 0.8 + 0.2, 0.0, 1.0);
    float l3c = l3Caustic(vL3World.xz, uTime * 0.9) * 1.35;
    float l3fade = exp(-l3depth * 0.09) * smoothstep(0.0, 0.6, l3depth);
    outgoingLight += diffuseColor.rgb * vec3(0.75, 1.0, 0.95) * l3c * l3up * l3fade * uCaustics * 1.6 * uSubmerged;
    outgoingLight *= mix(vec3(1.0), exp(-uAbsorb * l3depth), uSubmerged);
  }
  #include <opaque_fragment>`);
  };
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|l3uw${weather ? 'w' : ''}${rock ? 'r' : ''}`;
  material.needsUpdate = true;
  return material;
}

/** Underside of the water surface: Snell's window to the sky, total internal reflection outside it. */
export function createUnderside(normalTex) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tNormal: { value: normalTex },
      uZenith: { value: new THREE.Color('#8ec9e8') },
      uHorizon: { value: new THREE.Color('#f4dcc0') },
      uTime: MEDIUM.uTime,
      uDeep: { value: new THREE.Color('#0c3c4c') },
      uShallow: { value: new THREE.Color('#2b8d9c') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tNormal; uniform vec3 uZenith; uniform vec3 uHorizon; uniform float uTime;
      uniform vec3 uDeep; uniform vec3 uShallow;
      varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <logdepthbuf_fragment>
        vec2 uv = vW.xz * 0.045;
        vec3 n1 = texture2D(tNormal, uv + vec2(uTime * 0.013, uTime * 0.009)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(tNormal, uv * 1.9 - vec2(uTime * 0.011, -uTime * 0.016)).xyz * 2.0 - 1.0;
        vec2 ripple = (n1.xy + n2.xy) * 0.5;
        vec3 V = normalize(vW - cameraPosition);
        vec3 N = normalize(vec3(ripple.x * 0.22, -1.0, ripple.y * 0.22));
        vec3 R = refract(V, N, 1.333);
        float inside = step(0.0001, dot(R, R));
        vec3 sky = vec3(0.0);
        if (inside > 0.5) {
          vec3 d = normalize(R);
          sky = mix(uHorizon, uZenith, smoothstep(0.0, 0.7, d.y)) * 1.25;
        }
        float edge = smoothstep(0.58, 0.72, V.y);          // soft rim of the window
        float dist = length(vW.xz - cameraPosition.xz);
        vec3 tir = mix(uShallow, uDeep, clamp(dist / 90.0, 0.0, 1.0));
        tir += vec3(0.06, 0.12, 0.12) * (ripple.x * 0.5 + 0.5);
        vec3 col = mix(tir, sky * vec3(0.82, 1.0, 1.02), inside * edge);
        col += pow(max(0.0, ripple.x + ripple.y), 3.0) * 0.45 * edge;   // glints
        col += tir * 0.35 * pow(max(0.0, ripple.y), 2.0) * (1.0 - edge); // ripple sheen outside it
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.FrontSide,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), mat);
  mesh.rotation.x = Math.PI / 2; // faces down
  mesh.position.y = -0.02;
  mesh.name = 'WaterUnderside';
  mesh.frustumCulled = false;
  return mesh;
}

/** Deep-water backdrop: turquoise near the surface fading to deep blue below. */
export function createUnderwaterDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTop: { value: new THREE.Color('#2c8798') }, uBottom: { value: new THREE.Color('#041a24') } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uBottom; varying vec3 vD;
      void main(){ float t = smoothstep(-0.55, 0.25, vD.y); gl_FragColor = vec4(mix(uBottom, uTop, t), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), mat);
  dome.renderOrder = -1;
  dome.name = 'UnderwaterDome';
  return dome;
}

/** Light shafts: cylindrical billboards, additive, noise-striped, fading with depth. */
export function createLightShafts(count, area) {
  const geo = new THREE.PlaneGeometry(1, 1, 1, 8);
  geo.translate(0, -0.5, 0); // hang from the top edge
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: MEDIUM.uTime, uIntensity: { value: 0.55 } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      varying vec2 vUv; varying float vSeed;
      void main() {
        vUv = uv; vSeed = aSeed;
        vec4 base = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), 1.0);
        vec3 toCam = cameraPosition - base.xyz; toCam.y = 0.0;
        vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(toCam + 1e-4)));
        vec3 p = base.xyz + right * position.x * scale.x + vec3(0.0, 1.0, 0.0) * position.y * scale.y;
        p.xz += vec2(0.6, 0.25) * -position.y * scale.y * 0.08; // slanted by the sun angle
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uIntensity;
      varying vec2 vUv; varying float vSeed;
      void main() {
        float x = vUv.x;
        float stripes = 0.55 + 0.45 * sin(x * 18.0 + vSeed * 7.0 + uTime * 0.35) * sin(x * 7.0 - uTime * 0.21 + vSeed);
        float edge = smoothstep(0.0, 0.35, x) * smoothstep(1.0, 0.65, x);
        float fade = pow(vUv.y, 1.6);
        float a = stripes * edge * fade * uIntensity * (0.7 + 0.3 * sin(uTime * 0.4 + vSeed * 3.0));
        gl_FragColor = vec4(vec3(0.75, 0.95, 0.9) * a, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const seeds = new Float32Array(count);
  const d = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const f = i / count;
    d.position.set(area.x[0] + (area.x[1] - area.x[0]) * ((f * 7.31) % 1), -0.1, area.z[0] + (area.z[1] - area.z[0]) * ((f * 3.17 + 0.2) % 1));
    d.scale.set(2.5 + 3 * ((f * 5.3) % 1), 11 + 5 * ((f * 2.7) % 1), 1);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
    seeds[i] = (f * 13.7) % 1;
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  mesh.frustumCulled = false;
  mesh.name = 'LightShafts';
  mesh.renderOrder = 2;
  return mesh;
}

/** Suspended particles: GPU-animated points, no per-frame CPU work. */
export function createParticles(count, box) {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = (k) => {
      const s = Math.sin((i + 1) * (12.9898 + k * 78.233)) * 43758.5453;
      return s - Math.floor(s);
    };
    pos[i * 3] = box.x[0] + (box.x[1] - box.x[0]) * r(1);
    pos[i * 3 + 1] = box.y[0] + (box.y[1] - box.y[0]) * r(2);
    pos[i * 3 + 2] = box.z[0] + (box.z[1] - box.z[0]) * r(3);
    seed[i] = r(4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: MEDIUM.uTime, uPx: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
      void main() {
        vec3 p = position;
        float t = uTime * (0.15 + aSeed * 0.2) + aSeed * 40.0;
        p += vec3(sin(t) * 0.6, sin(t * 0.7) * 0.35 + mod(uTime * 0.05 * (0.3 + aSeed), 1.0) * 1.2, cos(t * 0.8) * 0.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (1.2 + aSeed * 2.2) * uPx * (22.0 / -mv.z);
        vA = smoothstep(55.0, 6.0, -mv.z) * (0.35 + 0.4 * aSeed);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() { vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)) * vA; gl_FragColor = vec4(vec3(0.82, 0.95, 0.92), a); }`,
    transparent: true,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.name = 'Particles';
  pts.renderOrder = 3;
  return pts;
}

/** Seagrass: instanced tapered blades; sway happens in the vertex shader. */
export function createSeagrass(count, placeFn) {
  const blade = new THREE.PlaneGeometry(0.09, 1, 1, 5);
  blade.translate(0, 0.5, 0);
  const p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - p.getY(i) * 0.85)); // taper
  const mat = patchUnderwater(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide }));
  const sway = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, r) => {
    sway(shader, r);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float l3h = position.y;
      #ifdef USE_INSTANCING
        float l3ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.4;
      #else
        float l3ph = 0.0;
      #endif
      transformed.x += sin(uTime * 0.9 + l3ph) * 0.18 * l3h * l3h;
      transformed.z += cos(uTime * 0.7 + l3ph * 1.3) * 0.12 * l3h * l3h;`);
  };
  mat.customProgramCacheKey = () => 'l3uw-seagrass';
  const mesh = new THREE.InstancedMesh(blade, mat, count);
  const d = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    placeFn(i, d);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
    mesh.setColorAt(i, col.setHSL(0.27 + ((i * 0.137) % 0.1), 0.42, 0.32 + ((i * 0.071) % 0.14)));
  }
  mesh.receiveShadow = true;
  mesh.name = 'Seagrass';
  return mesh;
}
