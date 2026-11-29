import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ── Sample Festival Data (Isolated Prototype Data) ───────────────────────────
const EVENTS = [
  { id: 'hacksprint', code: 'EVT-01', name: 'HackSprint 24H', category: 'Hackathon', format: 'Team (2–4)', fee: '₹200', venue: 'LDCE Auditorium', capacity: '200 Seats', desc: '24-hour flagship engineering marathon bridging physical hardware telemetry and cloud software architecture.' },
  { id: 'robowars', code: 'EVT-02', name: 'RoboWars Arena', category: 'Robotics', format: 'Team (3–5)', fee: '₹500', venue: 'Main Ground', capacity: '60 Teams', desc: 'Full-contact kinetic combat robotics testing structural chassis engineering and wireless control.' },
  { id: 'codeclash', code: 'EVT-03', name: 'Code Clash', category: 'Coding & AI', format: 'Solo', fee: 'Free', venue: 'Lab 301', capacity: '120 Seats', desc: 'Three-round algorithmic problem solving under strict time and memory complexity constraints.' },
  { id: 'uxsprint', code: 'EVT-04', name: 'UI/UX Design Sprint', category: 'Design', format: 'Solo', fee: '₹100', venue: 'Lab 205', capacity: '50 Seats', desc: 'Six-hour spatial interface and human-centered product design challenge.' },
];

let activeRoute = 'landing';
let selectedEvent = EVENTS[0];
let activePillar = 0;

// ── Camera Targets per Page / Pillar ─────────────────────────────────────────
const CAMERA_PRESETS = {
  landing:       { pos: new THREE.Vector3(3.6, 1.8, 7.2), look: new THREE.Vector3(-1.35, 0.15, 0) },
  about:         { pos: new THREE.Vector3(-4.4, 1.3, 6.2), look: new THREE.Vector3(-0.35, 0.1, 0) },
  events:        { pos: new THREE.Vector3(0.0, 5.4, 6.4), look: new THREE.Vector3(0.0, -0.3, 0) },
  'event-detail':{ pos: new THREE.Vector3(1.8, 1.0, 4.4), look: new THREE.Vector3(-0.4, 0.15, 0) },
  register:      { pos: new THREE.Vector3(-2.5, 2.8, 7.8), look: new THREE.Vector3(0.0, 0.0, 0) },
};

// ── DOM Routing & Interactions ───────────────────────────────────────────────
function navigate(route) {
  activeRoute = route;
  document.querySelectorAll('.page-view').forEach(el => el.classList.remove('active'));
  document.getElementById(`page-${route}`)?.classList.add('active');
  document.querySelectorAll('.nav-link').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.route === route);
  });
  document.getElementById('main-nav')?.classList.remove('open');
  document.getElementById('mobile-menu-btn')?.setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-route]').forEach(el => {
  el.addEventListener('click', () => navigate(el.dataset.route));
});

const menuBtn = document.getElementById('mobile-menu-btn');
const mainNav = document.getElementById('main-nav');
menuBtn?.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});

// Pillars on About
document.querySelectorAll('.pillar-item').forEach(btn => {
  btn.addEventListener('click', () => {
    activePillar = Number(btn.dataset.pillar);
    document.querySelectorAll('.pillar-item').forEach(p => {
      const isSel = p === btn;
      p.classList.toggle('active', isSel);
      p.setAttribute('aria-selected', String(isSel));
    });
  });
});

// Events Catalogue rendering & filtering
const eventsListEl = document.getElementById('events-list');
function renderEvents(filter = 'all') {
  const list = filter === 'all' ? EVENTS : EVENTS.filter(e => e.category === filter);
  eventsListEl.innerHTML = list.map(ev => `
    <div class="event-strip">
      <div class="event-code">${ev.code}</div>
      <div class="event-name">${ev.name}</div>
      <div class="event-cat">${ev.category} · ${ev.format}</div>
      <div class="event-fee">${ev.fee}</div>
      <button class="btn-ghost" data-inspect="${ev.id}" style="min-height:44px;padding:0 1rem;">Inspect →</button>
    </div>
  `).join('');

  eventsListEl.querySelectorAll('[data-inspect]').forEach(btn => {
    btn.addEventListener('click', () => {
      const found = EVENTS.find(e => e.id === btn.dataset.inspect);
      if (found) {
        selectEvent(found);
        navigate('event-detail');
      }
    });
  });
}

function selectEvent(ev) {
  selectedEvent = ev;
  document.getElementById('detail-code').textContent = `${ev.code} // ${ev.category.toUpperCase()}`;
  document.getElementById('detail-title').textContent = ev.name;
  document.getElementById('detail-desc').textContent = ev.desc;
  document.getElementById('detail-format').textContent = ev.format;
  document.getElementById('detail-fee').textContent = ev.fee;
  document.getElementById('detail-venue').textContent = ev.venue;
  document.getElementById('detail-cap').textContent = ev.capacity;

  const regSelect = document.getElementById('reg-event');
  if (regSelect) regSelect.value = ev.id;
  document.getElementById('summary-event-name').textContent = ev.name;
  document.getElementById('summary-fee').textContent = ev.fee;
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderEvents(btn.dataset.filter);
  });
});

document.getElementById('detail-register-btn')?.addEventListener('click', () => navigate('register'));

const regSelect = document.getElementById('reg-event');
if (regSelect) {
  regSelect.innerHTML = EVENTS.map(e => `<option value="${e.id}">${e.name} (${e.fee})</option>`).join('');
  regSelect.addEventListener('change', () => {
    const ev = EVENTS.find(e => e.id === regSelect.value);
    if (ev) selectEvent(ev);
  });
}
document.getElementById('reg-form')?.addEventListener('submit', () => {
  document.getElementById('reg-feedback').textContent = `✓ Mock pass prepared for ${selectedEvent.name} (Prototype only — no DB write).`;
});

renderEvents('all');
selectEvent(EVENTS[0]);

// ── Procedural Surface Textures (Normal + Roughness) ─────────────────────────
function createBrushedMetalTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 110 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// ── Genuine Three.js Scene: The Bifurcated Singularity ───────────────────────
const canvas = document.getElementById('webgl-stage');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  renderer = null;
}

if (!renderer) {
  document.body.classList.add('no-webgl');
  const st = document.getElementById('stage-status');
  if (st) st.textContent = 'CSS FALLBACK (NO WEBGL)';
} else {
  const isMobile = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08090c);
  scene.fog = new THREE.FogExp2(0x08090c, 0.045);

  // Studio IBL Environment
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(isMobile ? 54 : 42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.copy(CAMERA_PRESETS.landing.pos);

  // Lighting
  const keyLight = new THREE.DirectionalLight(0xffdfb8, 2.4);
  keyLight.position.set(6, 9, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const coolRim = new THREE.DirectionalLight(0x7ec8e3, 1.5);
  coolRim.position.set(-7, -3, -5);
  scene.add(coolRim);

  const coreLight = new THREE.PointLight(0xd99b52, 6, 14);
  coreLight.position.set(0, 0.3, 0);
  scene.add(coreLight);

  const metalTex = createBrushedMetalTexture();

  // Materials
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b52, metalness: 0.9, roughness: 0.24, roughnessMap: metalTex, clearcoat: 0.6,
  });
  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x161a22, metalness: 0.75, roughness: 0.2, roughnessMap: metalTex, clearcoat: 0.9,
  });
  const glassCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x7ec8e3, metalness: 0.25, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05, iridescence: 0.95, iridescenceIOR: 1.6,
  });

  // Custom GLSL Energy Halo Shader
  const haloShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColorA: { value: new THREE.Color(0xd99b52) }, uColorB: { value: new THREE.Color(0x7ec8e3) } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(0.95, 0.82, d) * smoothstep(0.55, 0.78, d);
        float pulse = 0.5 + 0.5 * sin(uTime * 1.4 + vUv.x * 6.28);
        vec3 col = mix(uColorA, uColorB, pulse);
        gl_FragColor = vec4(col, ring * 0.42);
      }
    `,
  });

  const assembly = new THREE.Group();
  scene.add(assembly);

  // Central Refractive Core
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.82, 2), glassCoreMat);
  coreMesh.castShadow = true;
  assembly.add(coreMesh);

  // Machined Gyroscope Rings (Physical & Inverted Realities)
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.065, 24, 96), bronzeMat);
  ring1.castShadow = true;
  assembly.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.045, 20, 96), obsidianMat);
  ring2.rotation.x = Math.PI / 3;
  ring2.castShadow = true;
  assembly.add(ring2);

  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.03, 16, 120), bronzeMat);
  ring3.rotation.y = Math.PI / 4;
  assembly.add(ring3);

  // Beveled Orbital Fins (RoundedBoxGeometry — zero harsh primitive edges)
  const finGeo = new RoundedBoxGeometry(0.16, 0.9, 0.36, 4, 0.04);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, i % 2 === 0 ? bronzeMat : obsidianMat);
    fin.position.set(Math.cos(a) * 2.05, Math.sin(a) * 0.35, Math.sin(a) * 2.05);
    fin.lookAt(0, 0, 0);
    fin.castShadow = true;
    assembly.add(fin);
  }

  // Horizon Energy Halo Plane
  const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), haloShaderMat);
  haloPlane.rotation.x = -Math.PI / 2;
  haloPlane.position.y = -0.05;
  assembly.add(haloPlane);

  // Reflective Obsidian Floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 64),
    new THREE.MeshStandardMaterial({ color: 0x0b0d12, metalness: 0.85, roughness: 0.28, roughnessMap: metalTex })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Post-processing Composer
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.28, 0.5, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let pointerX = 0, pointerY = 0;
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 0.7;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 0.4;
  });

  window.addEventListener('resize', () => {
    const mob = window.innerWidth < 768;
    camera.fov = mob ? 54 : 42;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mob ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
  });

  const currentLook = CAMERA_PRESETS.landing.look.clone();
  const clock = new THREE.Clock();

  function animate() {
    const t = clock.getElapsedTime();
    haloShaderMat.uniforms.uTime.value = t;

    const preset = CAMERA_PRESETS[activeRoute] || CAMERA_PRESETS.landing;
    const pillarOffset = activeRoute === 'about' ? activePillar * 0.9 : 0;

    const targetPos = preset.pos.clone().add(new THREE.Vector3(pointerX + pillarOffset, -pointerY, 0));
    camera.position.lerp(targetPos, reducedMotion ? 1 : 0.05);
    currentLook.lerp(preset.look, reducedMotion ? 1 : 0.06);
    camera.lookAt(currentLook);

    if (!reducedMotion) {
      coreMesh.rotation.y = t * 0.25;
      coreMesh.rotation.x = Math.sin(t * 0.4) * 0.2;
      ring1.rotation.x = t * 0.22;
      ring1.rotation.y = t * 0.14;
      ring2.rotation.y = -t * 0.18;
      ring3.rotation.z = t * 0.12;
      assembly.position.y = Math.sin(t * 0.8) * 0.08;
      requestAnimationFrame(animate);
    }
    composer.render();
  }
  animate();
}

