import * as THREE from 'three';
import { applySharedMaterials } from './assets.js';

/**
 * Instantiates a Blender-exported GLB prototype efficiently using InstancedMesh
 * per child mesh/material slot so draw calls remain minimal.
 */
function addInstancedPrototype(parent, protoScene, placements, materials) {
  const cleanProto = applySharedMaterials(protoScene.clone(), materials);
  cleanProto.updateMatrixWorld(true);

  const dummy = new THREE.Object3D();

  cleanProto.traverse((child) => {
    if (!child.isMesh) return;
    const inst = new THREE.InstancedMesh(child.geometry, child.material, placements.length);
    inst.castShadow = true;
    inst.receiveShadow = true;

    placements.forEach((p, idx) => {
      dummy.position.set(...p.pos);
      dummy.rotation.set(0, p.rotY || 0, 0);
      dummy.scale.setScalar(p.scale ?? 1);
      dummy.updateMatrix();
      // Multiply by child local matrix inside the GLB
      const finalMat = dummy.matrix.clone().multiply(child.matrixWorld);
      inst.setMatrixAt(idx, finalMat);
    });
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
  });
}

/**
 * Builds the Milestone A/B asymmetrical Above architectural sanctuary using
 * optimized Blender GLB modules + normalized CC0 Rock 07 shoreline clusters.
 * Note: Three.js uses Y-up (+Z toward camera, -Z into background), matching
 * glTF's automatic Z-up -> Y-up conversion from Blender.
 */
export function buildAboveArchitecture(scene, assets) {
  const envGroup = new THREE.Group();
  envGroup.name = 'AboveArchitecture';
  const { materials, models, rockGltf } = assets;

  // 1. Waterfront Terraces (Platform_Terrace.glb)
  addInstancedPrototype(
    envGroup,
    models.platform,
    [
      { pos: [-8.8, 0.05, 1.2], rotY: (22 * Math.PI) / 180, scale: 1.0 },
      { pos: [9.4, -0.02, 2.4], rotY: (-26 * Math.PI) / 180, scale: 0.85 },
      { pos: [-5.5, 0.10, -16.5], rotY: (6 * Math.PI) / 180, scale: 1.4 },
    ],
    materials
  );

  // 2. Monumental Arches with full spandrel masonry (Arch_Monumental.glb)
  // Left-shifted & angled so center/upper-right sky stays open for LAKSHYA 3.0
  addInstancedPrototype(
    envGroup,
    models.arch,
    [
      { pos: [-8.2, 0.25, -3.2], rotY: (32 * Math.PI) / 180, scale: 1.0 },
      { pos: [11.2, 0.22, -6.5], rotY: (-38 * Math.PI) / 180, scale: 1.0 },
      { pos: [-6.8, 0.34, -16.2], rotY: (8 * Math.PI) / 180, scale: 1.15 },
    ],
    materials
  );

  // 3. Fluted Architectural Pillars (Pillar_Fluted.glb)
  addInstancedPrototype(
    envGroup,
    models.pillar,
    [
      { pos: [-6.0, 0.25, 4.8], rotY: 0, scale: 1.0 },
      { pos: [-9.8, 0.25, 2.2], rotY: 0, scale: 1.0 },
      { pos: [-11.8, 0.25, -0.8], rotY: 0, scale: 1.05 },
      { pos: [6.8, 0.18, 4.4], rotY: 0, scale: 0.92 },
      { pos: [10.6, 0.18, 1.8], rotY: 0, scale: 0.95 },
      { pos: [-1.8, 0.34, -16.4], rotY: 0, scale: 1.15 },
      { pos: [12.5, 0.22, -15.5], rotY: 0, scale: 1.08 },
    ],
    materials
  );

  // 4. Normalized CC0 Rock 07 shoreline clusters
  let rockMeshSource = null;
  rockGltf.scene.traverse((child) => {
    if (child.isMesh && !rockMeshSource) {
      rockMeshSource = child;
    }
  });

  if (rockMeshSource) {
    rockMeshSource.geometry.computeBoundingBox();
    const box = rockMeshSource.geometry.boundingBox;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const normScale = 1.8 / maxDim;

    // Clone geometry & center at origin so scale/placement at y=0 waterline is exact
    const rockGeo = rockMeshSource.geometry.clone();
    rockGeo.translate(-center.x, -center.y, -center.z);
    rockGeo.scale(normScale, normScale, normScale);

    const rockPlacements = [
      { pos: [-4.2, -0.12, 5.4], rot: [0.05, 0.4, 0.02], scale: 1.0 },
      { pos: [-5.1, -0.18, 6.2], rot: [-0.04, 1.2, 0.05], scale: 0.72 },
      { pos: [4.8, -0.14, 5.8], rot: [0.02, 2.2, -0.04], scale: 0.88 },
      { pos: [7.4, -0.16, -2.4], rot: [0.04, 3.6, 0.02], scale: 1.15 },
      { pos: [-3.6, -0.18, -8.5], rot: [-0.03, 1.4, -0.03], scale: 1.25 },
    ];

    const instancedRocks = new THREE.InstancedMesh(rockGeo, rockMeshSource.material, rockPlacements.length);
    instancedRocks.castShadow = true;
    instancedRocks.receiveShadow = true;

    const dummy = new THREE.Object3D();
    rockPlacements.forEach((rp, idx) => {
      dummy.position.set(...rp.pos);
      dummy.rotation.set(...rp.rot);
      dummy.scale.setScalar(rp.scale);
      dummy.updateMatrix();
      instancedRocks.setMatrixAt(idx, dummy.matrix);
    });
    instancedRocks.instanceMatrix.needsUpdate = true;
    envGroup.add(instancedRocks);
  }

  scene.add(envGroup);
  return envGroup;
}
