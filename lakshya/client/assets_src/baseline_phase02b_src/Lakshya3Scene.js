import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { loadLakshya3Assets } from './assets.js';
import { createMeridianAstrolabe } from './sculpture.js';
import { buildAboveArchitecture } from './architecture.js';

/**
 * Computes responsive camera FOV and position so the central Meridian Astrolabe
 * and framing colonnades remain composed across desktop, tablet, and mobile viewports.
 */
function getResponsiveCameraConfig(width, height) {
  const params = new URLSearchParams(window.location.search);
  const closeup = params.get('closeup');
  if (closeup === 'arch') {
    return { fov: 40, pos: [-3.2, 3.8, 7.8], target: [-7.8, 3.4, -2.5] };
  }
  if (closeup === 'sculpture') {
    return { fov: 38, pos: [1.8, 3.1, 6.2], target: [0, 2.55, 0] };
  }

  const aspect = width / Math.max(1, height);
  if (aspect < 0.72) {
    // Portrait phone (360x800, 390x844, 430x932)
    return { fov: 54, pos: [0, 3.8, 19.2], target: [0, 2.5, 0] };
  }
  if (aspect < 1.05) {
    // Portrait tablet (768x1024)
    return { fov: 48, pos: [0, 3.6, 17.5], target: [0, 2.4, 0] };
  }
  if (height < 500 && aspect > 1.5) {
    // Mobile landscape (844x390)
    return { fov: 48, pos: [0, 3.1, 17.2], target: [0, 2.4, 0] };
  }
  if (aspect < 1.45) {
    // Compact laptop / 4:3 tablet landscape (1024x768)
    return { fov: 45, pos: [0, 3.3, 16.0], target: [0, 2.3, 0] };
  }
  // Desktop / widescreen (1366x768, 1440x900, 1920x1080)
  return { fov: 44, pos: [0, 3.2, 15.5], target: [0, 2.3, 0] };
}

export async function initLakshya3Scene(container, { onProgress, onReady, onContextLost, onError }) {
  const isMobileViewport = () => window.innerWidth < 768;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobileViewport() ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.5 : 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#c8d4de', 0.011);

  const initialCam = getResponsiveCameraConfig(container.clientWidth, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(
    initialCam.fov,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    300
  );
  camera.position.set(...initialCam.pos);
  const lookTarget = new THREE.Vector3(...initialCam.target);
  camera.lookAt(lookTarget);

  // Context loss handling
  const handleContextLost = (e) => {
    e.preventDefault();
    onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

  let assets;
  try {
    assets = await loadLakshya3Assets(renderer, onProgress);
  } catch (err) {
    onError?.(err);
    return () => {};
  }

  scene.environment = assets.envMap;
  scene.background = assets.envMap;
  scene.backgroundBlurriness = 0.04;

  // Lighting: Natural warm sunlight + subtle sky hemisphere fill
  const sunDir = new THREE.Vector3(14, 16, 10).normalize();
  const sunLight = new THREE.DirectionalLight('#fff4e0', 2.6);
  sunLight.position.copy(sunDir).multiplyScalar(28);
  sunLight.castShadow = true;
  const shadowSize = isMobileViewport() ? 512 : 1024;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 75;
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 18;
  sunLight.shadow.camera.bottom = -18;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight('#dce8f5', '#4b4338', 0.65);
  scene.add(hemiLight);

  // Reflective Water Surface at y = 0
  const waterRTSize = isMobileViewport() ? 256 : 512;
  const waterGeo = new THREE.PlaneGeometry(240, 240);
  const water = new Water(waterGeo, {
    textureWidth: waterRTSize,
    textureHeight: waterRTSize,
    waterNormals: assets.waterNormals,
    sunDirection: sunDir,
    sunColor: 0xfff5e4,
    waterColor: 0x09202a,
    distortionScale: 1.35,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;
  scene.add(water);

  // Submerged basin floor (y = -7.5) prepared for Phase 03 Below dimension
  const floorGeo = new THREE.PlaneGeometry(240, 240);
  const floorMat = new THREE.MeshStandardMaterial({ color: '#071821', roughness: 0.9 });
  const basinFloor = new THREE.Mesh(floorGeo, floorMat);
  basinFloor.rotation.x = -Math.PI / 2;
  basinFloor.position.y = -7.5;
  scene.add(basinFloor);

  // Central Meridian Astrolabe & Above Architecture
  const sculpture = createMeridianAstrolabe(assets.materials, assets.models.plinth);
  scene.add(sculpture.root);
  buildAboveArchitecture(scene, assets);

  // Subtle pointer parallax
  const pointer = { x: 0, y: 0 };
  const onPointerMove = (e) => {
    pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  // Responsive resize
  const onResize = () => {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    const cfg = getResponsiveCameraConfig(w, h);
    camera.fov = cfg.fov;
    camera.aspect = w / h;
    camera.position.set(...cfg.pos);
    lookTarget.set(...cfg.target);
    camera.lookAt(lookTarget);
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.5 : 2));
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  // Coordinated single animation loop
  const clock = new THREE.Clock();
  let rafId = 0;
  let frameCount = 0;
  let lastFpsSample = performance.now();
  let currentFps = 0;

  const animate = () => {
    rafId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (!prefersReducedMotion) {
      water.material.uniforms['time'].value += delta * 0.45;
    }
    sculpture.update(elapsed, pointer, prefersReducedMotion);

    // Subtle camera breathing on desktop without reduced motion
    if (!prefersReducedMotion) {
      const baseCfg = getResponsiveCameraConfig(container.clientWidth, container.clientHeight);
      camera.position.x += (baseCfg.pos[0] + pointer.x * 0.35 - camera.position.x) * 0.03;
      camera.position.y += (baseCfg.pos[1] - pointer.y * 0.15 - camera.position.y) * 0.03;
      camera.lookAt(lookTarget);
    }

    renderer.render(scene, camera);

    frameCount += 1;
    const now = performance.now();
    if (now - lastFpsSample >= 1000) {
      currentFps = Math.round((frameCount * 1000) / (now - lastFpsSample));
      frameCount = 0;
      lastFpsSample = now;
    }

    window.__LAKSHYA3_DEBUG__ = {
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      fps: currentFps,
      dpr: renderer.getPixelRatio(),
      viewport: `${container.clientWidth}x${container.clientHeight}`,
    };
  };

  animate();
  onReady?.();

  // Complete resource disposal
  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
    delete window.__LAKSHYA3_DEBUG__;

    scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
    assets.textures.forEach((t) => t.dispose());
    assets.envRT.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };
}

