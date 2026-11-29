import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ── Spatial Landmarks in 3D World Coordinates ────────────────────────────────
const LANDMARKS = [
  { id: 'about',    label: 'About',    code: '01 · Courtyard',      pos: new THREE.Vector3(-4.2, 3.2, 4.0),  desc: 'Discover the dual-reality story of Lakshya 2026 at L.D. College of Engineering.' },
  { id: 'timeline', label: 'Timeline', code: '02 · Meridian Span',  pos: new THREE.Vector3(4.2, 2.4, 2.5),   desc: 'Two-day schedule bridging physical hardware arenas and digital sprints.' },
  { id: 'events',   label: 'Events',   code: '03 · Central Gateway',pos: new THREE.Vector3(0.0, 2.5, -6.5),  desc: 'Cross the dimensional gateway into Robotics, Coding, Hackathon, and Design.', isPrimary: true },
  { id: 'team',     label: 'Team',     code: '04 · Pavilion',       pos: new THREE.Vector3(-4.2, 2.2, -2.0), desc: 'Meet the student organizers and engineering leads behind Lakshya.' },
  { id: 'sponsors', label: 'Sponsors', code: '05 · Exhibition',     pos: new THREE.Vector3(4.2, 1.8, -3.8),  desc: 'Industry partners supporting student innovation.' },
  { id: 'register', label: 'Register', code: '06 · Entry Desk',     pos: new THREE.Vector3(-3.8, 3.9, -5.0), desc: 'Claim your festival pass and QR ticket.' },
];

// ── DOM References ───────────────────────────────────────────────────────────
const pinsContainer = document.getElementById('spatial-pins');
const directoryOverlay = document.getElementById('directory-overlay');
const directoryGrid = document.getElementById('directory-grid');
const indexTrigger = document.getElementById('index-trigger');
const closeDirBtn = document.getElementById('close-directory');
const thresholdPanel = document.getElementById('threshold-panel');
const thresholdKicker = document.getElementById('threshold-kicker');
const thresholdTitle = document.getElementById('threshold-title');
const thresholdDesc = document.getElementById('threshold-desc');
const returnBtn = document.getElementById('return-meridian-btn');
const arrivalHero = document.getElementById('arrival-hero');
const scrollCue = document.getElementById('scroll-cue');

let inEventsTransition = false;
let scrollProgress = 0;

// Build spatial pins & accessible directory items
const pinElements = LANDMARKS.map(lm => {
  const btn = document.createElement('button');
  btn.className = `spatial-pin${lm.isPrimary ? ' primary-gateway' : ''}`;
  btn.textContent = lm.label;
  btn.setAttribute('aria-label', `Explore ${lm.label} (${lm.code})`);
  btn.addEventListener('click', () => activateDestination(lm));
  pinsContainer.appendChild(btn);
  return { lm, el: btn };
});

directoryGrid.innerHTML = LANDMARKS.map(lm => `
  <button class="dir-item" data-dest="${lm.id}">
    <span>${lm.code}</span>
    <strong>${lm.label}</strong>
  </button>
`).join('');
directoryGrid.querySelectorAll('[data-dest]').forEach(btn => {
  btn.addEventListener('click', () => {
    const lm = LANDMARKS.find(l => l.id === btn.dataset.dest);
    toggleDirectory(false);
    if (lm) activateDestination(lm);
  });
});

function toggleDirectory(open) {
  directoryOverlay.classList.toggle('open', open);
  indexTrigger.setAttribute('aria-expanded', String(open));
  if (open) closeDirBtn.focus();
}

indexTrigger.addEventListener('click', () => toggleDirectory(!directoryOverlay.classList.contains('open')));
closeDirBtn.addEventListener('click', () => toggleDirectory(false));

function activateDestination(lm) {
  if (lm.id === 'events') {
    inEventsTransition = true;
    thresholdKicker.textContent = 'Dimensional Transition Complete';
    thresholdTitle.textContent = 'Entering Events';
    thresholdDesc.textContent = 'You have crossed the LDCE Meridian into the Events Gateway. (Phase 01A-R2 scope stops at this transition.)';
    setTimeout(() => thresholdPanel.classList.add('open'), 650);
  } else {
    thresholdKicker.textContent = lm.code;
    thresholdTitle.textContent = lm.label;
    thresholdDesc.textContent = `${lm.desc} (Previewed within Phase 01A-R2 entry scope.)`;
    thresholdPanel.classList.add('open');
  }
}

document.getElementById('enter-events-btn').addEventListener('click', () => {
  activateDestination(LANDMARKS.find(l => l.id === 'events'));
});

returnBtn.addEventListener('click', () => {
  inEventsTransition = false;
  thresholdPanel.classList.remove('open');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    toggleDirectory(false);
    inEventsTransition = false;
    thresholdPanel.classList.remove('open');
  }
});

window.addEventListener('scroll', () => {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  arrivalHero.classList.toggle('faded', scrollProgress > 0.22);
  scrollCue.style.opacity = scrollProgress > 0.15 ? '0' : '1';
}, { passive: true });

// ── Three.js Inverted LDCE Meridian World ────────────────────────────────────
const canvas = document.getElementById('world-canvas');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  renderer = null;
}

if (!renderer) {
  document.body.classList.add('no-webgl');
} else {
  const isMobile = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0e14);
  scene.fog = new THREE.FogExp2(0x0c0e14, 0.032);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(isMobile ? 58 : 44, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 2.2, 13.5);

  // Warm Golden-Hour Sunlight (Physical World) + Cool Inverted Uplight (Digital World)
  const sun = new THREE.DirectionalLight(0xffd79e, 2.6);
  sun.position.set(10, 14, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const upperGlow = new THREE.DirectionalLight(0x6ec4db, 1.4);
  upperGlow.position.set(-8, -6, 4);
  scene.add(upperGlow);

  // Load real LDCE campus masonry/window facade texture
  const texLoader = new THREE.TextureLoader();
  const ldceTex = texLoader.load('/assets/ldce3.jpg');
  ldceTex.colorSpace = THREE.SRGBColorSpace;
  ldceTex.wrapS = ldceTex.wrapT = THREE.RepeatWrapping;

  const brickMat = new THREE.MeshStandardMaterial({ color: 0xb8523b, map: ldceTex, roughness: 0.88, metalness: 0.04 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xc8bfb2, roughness: 0.9, metalness: 0.02 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.25, metalness: 0.85 });
  const cyanStripMat = new THREE.MeshBasicMaterial({ color: 0x6ec4db });

  // Reflective Meridian Promenade Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 60),
    new THREE.MeshStandardMaterial({ color: 0x0e1118, roughness: 0.22, metalness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Central Sandstone Promenade Strip
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 42), concreteMat);
  walkway.position.set(0, 0.04, -4);
  walkway.receiveShadow = true;
  scene.add(walkway);

  // Lower Physical Reality: LDCE Heritage Colonnade Bays (Left & Right)
  const lowerWorld = new THREE.Group();
  const upperWorld = new THREE.Group();
  scene.add(lowerWorld);
  scene.add(upperWorld);

  for (let i = 0; i < 6; i++) {
    const z = 8 - i * 3.6;
    for (const side of [-1, 1]) {
      const x = side * 4.8;
      // Physical bay (plinth + masonry wall + cornice)
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 3.0), concreteMat);
      plinth.position.set(x, 0.22, z);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      lowerWorld.add(plinth);

      const facade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.6, 2.8), brickMat);
      facade.position.set(x, 2.25, z);
      facade.castShadow = true;
      facade.receiveShadow = true;
      lowerWorld.add(facade);

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 3.1), concreteMat);
      cornice.position.set(x, 4.15, z);
      lowerWorld.add(cornice);

      // Upper Inverted Technological Twin (suspended upside down)
      const invFacade = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.2, 2.6), slateMat);
      invFacade.position.set(x, 7.6, z);
      upperWorld.add(invFacade);

      const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.25, 0.12), cyanStripMat);
      conduit.position.set(x - side * 0.88, 7.6, z);
      upperWorld.add(conduit);
    }
  }

  // Central Events Dimensional Gateway (Portal Arch at z = -6.5)
  const gatewayGroup = new THREE.Group();
  gatewayGroup.position.set(0, 0, -6.5);
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.85), slateMat);
  archLeft.position.set(-2.2, 2.6, 0);
  const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.85), slateMat);
  archRight.position.set(2.2, 2.6, 0);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.65, 0.9), slateMat);
  archTop.position.set(0, 5.2, 0);

  const portalShader = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.y * 14.0 - uTime * 2.2 + sin(vUv.x * 6.0) * 1.5);
        vec3 col = mix(vec3(0.08, 0.14, 0.24), vec3(0.43, 0.77, 0.86), wave * 0.65);
        float edge = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
        gl_FragColor = vec4(col, 0.52 * edge);
      }
    `,
  });
  const portalVeil = new THREE.Mesh(new THREE.PlaneGeometry(3.75, 4.8), portalShader);
  portalVeil.position.set(0, 2.45, 0);
  gatewayGroup.add(archLeft, archRight, archTop, portalVeil);
  scene.add(gatewayGroup);

  let pointerX = 0, pointerY = 0;
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 0.8;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 0.4;
  }, { passive: true });

  window.addEventListener('resize', () => {
    const mob = window.innerWidth < 768;
    camera.fov = mob ? 58 : 44;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mob ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const projVec = new THREE.Vector3();
  const clock = new THREE.Clock();

  function updatePins() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const padX = 72;
    const padTop = 76;
    const padBottom = 64;

    const compact = w < 960;
    for (const { lm, el } of pinElements) {
      if (compact && !lm.isPrimary) {
        el.style.display = 'none';
        continue;
      }
      projVec.copy(lm.pos).project(camera);
      if (projVec.z > 1) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'flex';
      const rawX = (projVec.x * 0.5 + 0.5) * w;
      const rawY = (-projVec.y * 0.5 + 0.5) * h;
      // Clamp inside safe viewport bounds so pins are NEVER clipped off-screen
      const x = Math.min(w - padX, Math.max(padX, rawX));
      const y = Math.min(h - padBottom, Math.max(padTop, rawY));
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }
  }

  function animate() {
    const t = clock.getElapsedTime();
    portalShader.uniforms.uTime.value = t;

    const targetZ = inEventsTransition ? -9.5 : 13.5 - scrollProgress * 12.0;
    const targetY = inEventsTransition ? 2.4 : 2.2 + scrollProgress * 0.5;
    camera.position.x += (pointerX - camera.position.x) * (reducedMotion ? 1 : 0.06);
    camera.position.y += (targetY - pointerY - camera.position.y) * (reducedMotion ? 1 : 0.06);
    camera.position.z += (targetZ - camera.position.z) * (reducedMotion ? 1 : 0.06);
    camera.lookAt(0, 2.3, camera.position.z - 8);

    // Subtle counter-gravity shift on upper inverted world
    if (!reducedMotion) {
      upperWorld.position.y = Math.sin(t * 0.6) * 0.12;
      requestAnimationFrame(animate);
    }

    updatePins();
    renderer.render(scene, camera);
  }
  animate();
}

