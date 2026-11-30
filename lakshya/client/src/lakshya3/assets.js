import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const L3 = '/assets/l3';

// Kit GLBs carry named materials (Mat_Concrete / Mat_Travertine / Mat_Marble / Mat_Bronze).
export function applySharedMaterials(root, materials, { cast = true } = {}) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = cast;
    child.receiveShadow = true;
    const mapOne = (mat) => {
      const name = mat?.name || '';
      if (name.includes('Concrete')) return materials.concrete;
      if (name.includes('Marble')) return materials.marble;
      if (name.includes('Bronze')) return materials.bronze;
      if (name.includes('Titanium')) return materials.titanium;
      if (name.includes('Glass')) return materials.glass;
      return materials.travertine;
    };
    child.material = Array.isArray(child.material) ? child.material.map(mapOne) : mapOne(child.material);
  });
  return root;
}

function makeLoaders(renderer, isMobile, onItem) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => onItem?.(loaded, total);
  // ImageBitmapLoader decodes JPEGs off the main thread (TextureLoader decodes at upload time).
  const bitmapLoader = new THREE.ImageBitmapLoader(manager);
  bitmapLoader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
  const maxAniso = Math.min(isMobile ? 2 : 8, renderer.capabilities.getMaxAnisotropy());

  const tex = (url, { srgb = false, repeat = 1 } = {}) =>
    new Promise((resolve, reject) => {
      bitmapLoader.load(url, (bitmap) => {
        const t = new THREE.Texture(bitmap);
        t.flipY = false; // already flipped during decode
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeat, repeat);
        t.anisotropy = maxAniso;
        t.needsUpdate = true;
        resolve(t);
      }, undefined, reject);
    });

  return { manager, tex, gltf: new GLTFLoader(manager) };
}

/**
 * Critical set: everything the first usable frame needs (environment, architecture, shared PBR,
 * water). Sizes come from the device tier; see scripts/assets/optimize_l3_assets.py.
 */
export async function loadCriticalAssets(renderer, tier, { onItem } = {}) {
  const isMobile = tier.name === 'lo';
  const L = makeLoaders(renderer, isMobile, onItem);
  const T = (n) => `${L3}/tex/${tier.tex}/${n}.jpg`;
  const cliffs = tier.cliffsCritical ? loadCliffs(L) : Promise.resolve(null);

  // V1: the sky is a physical sky model (no HDRI / backdrop download); terrain uses scanned rock.
  const [rockC, rockN, promenade, loggia, dais, waterNormals,
    concC, concN, concR, travC, travN, travR, marC, marN, marR, tiN, tiR, brN, brR, cliffModels] = await Promise.all([
    L.tex(T('rock_color'), { srgb: true }),
    L.tex(T('rock_normal')),
    L.gltf.loadAsync(`${L3}/models/promenade.glb`),
    L.gltf.loadAsync(`${L3}/models/loggia.glb`),
    L.gltf.loadAsync(`${L3}/models/dais.glb`),
    L.tex(T('waternormals')),
    // Box-UV scale in the kit is 0.3 (1 tile per ~3.3 m); repeat brings stone to real-world scale.
    L.tex(T('concrete_color'), { srgb: true, repeat: 2.2 }),
    L.tex(T('concrete_normal'), { repeat: 2.2 }),
    L.tex(T('concrete_rough'), { repeat: 2.2 }),
    L.tex(T('limestone_color'), { srgb: true, repeat: 1.8 }), // neutral limestone (V1)
    L.tex(T('travertine_normal'), { repeat: 2.6 }),
    L.tex(T('travertine_rough'), { repeat: 2.6 }),
    L.tex(T('marble_color'), { srgb: true, repeat: 1.6 }),
    L.tex(T('marble_normal'), { repeat: 1.6 }),
    L.tex(T('marble_rough'), { repeat: 1.6 }),
    L.tex(T('titanium_normal'), { repeat: 2 }),
    L.tex(T('titanium_rough'), { repeat: 2 }),
    L.tex(T('bronze_normal'), { repeat: 2 }),
    L.tex(T('bronze_rough'), { repeat: 2 }),
    cliffs,
  ]);

  const materials = {
    concrete: new THREE.MeshStandardMaterial({
      name: 'concrete', map: concC, normalMap: concN, normalScale: new THREE.Vector2(0.45, 0.45), roughnessMap: concR,
      color: new THREE.Color('#b4b2ad'), roughness: 0.93, metalness: 0, envMapIntensity: 0.55,
    }),
    travertine: new THREE.MeshStandardMaterial({
      name: 'travertine', map: travC, normalMap: travN, roughnessMap: travR,
      color: new THREE.Color('#d9cdbb'), roughness: 0.86, metalness: 0, envMapIntensity: 0.65,
    }),
    marble: new THREE.MeshStandardMaterial({
      name: 'marble', map: marC, normalMap: marN, normalScale: new THREE.Vector2(0.4, 0.4), roughnessMap: marR,
      color: new THREE.Color('#e7e2da'), roughness: 0.36, metalness: 0, envMapIntensity: 1.0,
    }),
    // Standard (not Physical) metals: same look under this lighting, far cheaper shader.
    titanium: new THREE.MeshStandardMaterial({
      name: 'titanium', normalMap: tiN, normalScale: new THREE.Vector2(0.25, 0.25), roughnessMap: tiR,
      color: new THREE.Color('#e3e8ee'), metalness: 1, roughness: 0.2, envMapIntensity: 1.35,
    }),
    bronze: new THREE.MeshStandardMaterial({
      name: 'bronze', normalMap: brN, normalScale: new THREE.Vector2(0.3, 0.3), roughnessMap: brR,
      color: new THREE.Color('#b08560'), metalness: 1, roughness: 0.3, envMapIntensity: 1.2,
    }),
    glass: new THREE.MeshStandardMaterial({
      name: 'glass', color: new THREE.Color('#3b4d55'), metalness: 0.85, roughness: 0.12, envMapIntensity: 2.2,
    }),
  };

  return {
    rock: { color: rockC, normal: rockN },
    waterNormals,
    materials,
    models: { promenade: promenade.scene, loggia: loggia.scene, dais: dais.scene },
    cliffModels,
    textures: [rockC, rockN, waterNormals, concC, concN, concR, travC, travN, travR, marC, marN, marR, tiN, tiR, brN, brR],
    loaders: L,
  };
}

function loadCliffs(L) {
  return Promise.all([
    L.gltf.loadAsync(`${L3}/models/coastal_cliff.glb`),
    L.gltf.loadAsync(`${L3}/models/namaqualand_cliff.glb`),
  ]).then(([c, n]) => ({ coastal: c.scene, nama: n.scene }));
}

/** Deferred set: loaded after the landing is usable. */
export async function loadDeferredAssets(critical, tier) {
  const [cliffModels, fern] = await Promise.all([
    critical.cliffModels ? Promise.resolve(critical.cliffModels) : loadCliffs(critical.loaders),
    tier.fern ? critical.loaders.gltf.loadAsync(`${L3}/models/fern.glb`).then((g) => g.scene) : Promise.resolve(null),
  ]);
  return { cliffModels, fern };
}
