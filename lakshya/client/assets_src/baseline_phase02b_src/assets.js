import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Maps Blender PLACEHOLDER material names inside exported GLBs to shared
 * Three.js PBR material instances (zero duplicate GPU textures).
 */
export function applySharedMaterials(root, materials) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;

    const mapOne = (mat) => {
      const name = mat?.name || '';
      if (name.includes('Marble')) return materials.marble;
      if (name.includes('Bronze')) return materials.bronze;
      if (name.includes('Titanium')) return materials.titanium;
      return materials.travertine;
    };

    if (Array.isArray(child.material)) {
      child.material = child.material.map(mapOne);
    } else {
      child.material = mapOne(child.material);
    }
  });
  return root;
}

/**
 * Loads all Phase 02B Above assets through a single LoadingManager:
 * - 1K HDRI environment -> PMREM
 * - Optimized texture-deduplicated Blender GLBs (arch, pillar, plinth, platform)
 * - CC0 Rock 07 glTF
 * - Shared 1K PBR texture sets (with redundant metal color/metalness maps removed)
 */
export async function loadLakshya3Assets(renderer, onProgress) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => {
    if (total > 0 && onProgress) {
      onProgress(Math.min(1, loaded / total));
    }
  };

  const textureLoader = new THREE.TextureLoader(manager);
  const rgbeLoader = new RGBELoader(manager);
  const gltfLoader = new GLTFLoader(manager);

  const loadTex = (url, { srgb = false, repeat = [1, 1] } = {}) =>
    new Promise((resolve, reject) => {
      textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeat[0], repeat[1]);
          tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          resolve(tex);
        },
        undefined,
        reject
      );
    });

  const [
    hdrTexture,
    archGltf,
    pillarGltf,
    plinthGltf,
    platformGltf,
    rockGltf,
    waterNormals,
    travertineColor,
    travertineNormal,
    travertineRoughness,
    marbleColor,
    marbleNormal,
    marbleRoughness,
    titaniumNormal,
    titaniumRoughness,
    bronzeNormal,
    bronzeRoughness,
  ] = await Promise.all([
    rgbeLoader.loadAsync('/assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr'),
    gltfLoader.loadAsync('/assets/models/arch_monumental.glb'),
    gltfLoader.loadAsync('/assets/models/pillar_fluted.glb'),
    gltfLoader.loadAsync('/assets/models/plinth_central.glb'),
    gltfLoader.loadAsync('/assets/models/platform_terrace.glb'),
    gltfLoader.loadAsync('/assets/models/rock_07/rock_07_1k.gltf'),
    loadTex('/assets/textures/water/waternormals.jpg', { repeat: [1, 1] }),
    loadTex('/assets/textures/stone/Travertine001_1K-JPG_Color.jpg', { srgb: true, repeat: [1, 1] }),
    loadTex('/assets/textures/stone/Travertine001_1K-JPG_NormalGL.jpg', { repeat: [1, 1] }),
    loadTex('/assets/textures/stone/Travertine001_1K-JPG_Roughness.jpg', { repeat: [1, 1] }),
    loadTex('/assets/textures/marble/marble_01_diffuse_1k.jpg', { srgb: true, repeat: [1, 1] }),
    loadTex('/assets/textures/marble/marble_01_nor_gl_1k.jpg', { repeat: [1, 1] }),
    loadTex('/assets/textures/marble/marble_01_rough_1k.jpg', { repeat: [1, 1] }),
    loadTex('/assets/textures/metal/Metal049A_1K-JPG_NormalGL.jpg', { repeat: [2, 2] }),
    loadTex('/assets/textures/metal/Metal049A_1K-JPG_Roughness.jpg', { repeat: [2, 2] }),
    loadTex('/assets/textures/metal/Metal008_1K-JPG_NormalGL.jpg', { repeat: [2, 2] }),
    loadTex('/assets/textures/metal/Metal008_1K-JPG_Roughness.jpg', { repeat: [2, 2] }),
  ]);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const envRT = pmremGenerator.fromEquirectangular(hdrTexture);
  hdrTexture.dispose();
  pmremGenerator.dispose();

  return {
    envMap: envRT.texture,
    envRT,
    models: {
      arch: archGltf.scene,
      pillar: pillarGltf.scene,
      plinth: plinthGltf.scene,
      platform: platformGltf.scene,
    },
    rockGltf,
    waterNormals,
    materials: {
      travertine: new THREE.MeshStandardMaterial({
        map: travertineColor,
        normalMap: travertineNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: travertineRoughness,
        roughness: 0.82,
        metalness: 0.03,
        envMapIntensity: 0.85,
      }),
      marble: new THREE.MeshStandardMaterial({
        map: marbleColor,
        normalMap: marbleNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: marbleRoughness,
        roughness: 0.28,
        metalness: 0.04,
        envMapIntensity: 1.1,
      }),
      titanium: new THREE.MeshPhysicalMaterial({
        normalMap: titaniumNormal,
        normalScale: new THREE.Vector2(0.3, 0.3),
        roughnessMap: titaniumRoughness,
        color: new THREE.Color('#dfe6ed'),
        metalness: 0.96,
        roughness: 0.17,
        clearcoat: 0.45,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.5,
      }),
      bronze: new THREE.MeshPhysicalMaterial({
        normalMap: bronzeNormal,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: bronzeRoughness,
        color: new THREE.Color('#b68953'),
        metalness: 0.92,
        roughness: 0.24,
        clearcoat: 0.25,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.35,
      }),
    },
    textures: [
      waterNormals,
      travertineColor,
      travertineNormal,
      travertineRoughness,
      marbleColor,
      marbleNormal,
      marbleRoughness,
      titaniumNormal,
      titaniumRoughness,
      bronzeNormal,
      bronzeRoughness,
    ],
  };
}
