import * as THREE from 'three';
import { applySharedMaterials } from './assets.js';

function createEllipticalBladeGeometry(rx, ry, width, depth) {
  const outer = new THREE.Shape();
  outer.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);

  const hole = new THREE.Path();
  hole.absellipse(0.08, -0.04, rx - width, ry - width * 1.15, 0, Math.PI * 2, true, 0);
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.026,
    bevelSegments: 3,
    curveSegments: 48,
  });
  geo.center();
  return geo;
}

function createMachinedGimbalGeometry(radius, radialThickness, height) {
  const halfT = radialThickness * 0.5;
  const halfH = height * 0.5;
  const chamfer = 0.016;
  const pts = [
    new THREE.Vector2(radius - halfT + chamfer, -halfH),
    new THREE.Vector2(radius + halfT - chamfer, -halfH),
    new THREE.Vector2(radius + halfT, -halfH + chamfer),
    new THREE.Vector2(radius + halfT, halfH - chamfer),
    new THREE.Vector2(radius + halfT - chamfer, halfH),
    new THREE.Vector2(radius - halfT + chamfer, halfH),
    new THREE.Vector2(radius - halfT, halfH - chamfer),
    new THREE.Vector2(radius - halfT, -halfH + chamfer),
    new THREE.Vector2(radius - halfT + chamfer, -halfH),
  ];
  return new THREE.LatheGeometry(pts, 48);
}

/**
 * Creates the Meridian Astrolabe centerpiece mounted on the Blender-authored
 * stepped octagonal plinth (plinth_central.glb), with procedural fallback.
 */
export function createMeridianAstrolabe(materials, plinthModel = null) {
  const root = new THREE.Group();
  root.name = 'MeridianAstrolabe';

  // 1. Stepped octagonal marble & bronze plinth (Blender GLB or fallback)
  if (plinthModel) {
    const plinth = applySharedMaterials(plinthModel.clone(), materials);
    root.add(plinth);
  } else {
    const fallbackGeo = new THREE.CylinderGeometry(2.1, 2.5, 0.75, 8);
    const fallbackMesh = new THREE.Mesh(fallbackGeo, materials.marble);
    fallbackMesh.position.y = 0.1;
    fallbackMesh.castShadow = true;
    fallbackMesh.receiveShadow = true;
    root.add(fallbackMesh);
  }

  // 2. Sculpture upper assembly (centered around y = 2.75)
  const upperRig = new THREE.Group();
  upperRig.position.y = 2.75;

  const spineGeo = new THREE.CylinderGeometry(0.035, 0.07, 2.35, 16);
  const spineMesh = new THREE.Mesh(spineGeo, materials.bronze);
  spineMesh.position.y = -1.2;
  spineMesh.castShadow = true;
  upperRig.add(spineMesh);

  const bladeA = new THREE.Mesh(
    createEllipticalBladeGeometry(1.55, 2.15, 0.18, 0.12),
    materials.titanium
  );
  bladeA.rotation.y = Math.PI * 0.18;
  bladeA.rotation.z = -0.14;
  bladeA.castShadow = true;
  bladeA.receiveShadow = true;
  upperRig.add(bladeA);

  const bladeB = new THREE.Mesh(
    createEllipticalBladeGeometry(1.25, 1.82, 0.13, 0.09),
    materials.bronze
  );
  bladeB.rotation.y = -Math.PI * 0.32;
  bladeB.rotation.z = 0.22;
  bladeB.castShadow = true;
  bladeB.receiveShadow = true;
  upperRig.add(bladeB);

  const gimbalOuter = new THREE.Mesh(
    createMachinedGimbalGeometry(1.08, 0.075, 0.09),
    materials.titanium
  );
  gimbalOuter.rotation.x = Math.PI * 0.35;
  gimbalOuter.castShadow = true;

  const gimbalMid = new THREE.Mesh(
    createMachinedGimbalGeometry(0.84, 0.06, 0.075),
    materials.bronze
  );
  gimbalMid.rotation.z = Math.PI * 0.28;
  gimbalMid.castShadow = true;

  const gimbalInner = new THREE.Mesh(
    createMachinedGimbalGeometry(0.62, 0.05, 0.065),
    materials.titanium
  );
  gimbalInner.rotation.x = -Math.PI * 0.22;
  gimbalInner.castShadow = true;

  upperRig.add(gimbalOuter, gimbalMid, gimbalInner);

  const coreGeo = new THREE.OctahedronGeometry(0.36, 0);
  coreGeo.scale(0.85, 1.45, 0.85);
  const coreMesh = new THREE.Mesh(coreGeo, materials.bronze);
  coreMesh.castShadow = true;
  upperRig.add(coreMesh);

  root.add(upperRig);

  // 3. Submerged structural anchor spine (y < 0, prepared for Phase 03 Below)
  const subSpineGeo = new THREE.CylinderGeometry(0.06, 0.02, 3.6, 12);
  const subSpine = new THREE.Mesh(subSpineGeo, materials.bronze);
  subSpine.position.y = -2.25;
  root.add(subSpine);

  return {
    root,
    update(elapsed, pointer, reducedMotion) {
      if (reducedMotion) return;
      gimbalOuter.rotation.y = elapsed * 0.14;
      gimbalOuter.rotation.z = Math.sin(elapsed * 0.25) * 0.18;

      gimbalMid.rotation.x = elapsed * -0.19;
      gimbalMid.rotation.y = elapsed * 0.11;

      gimbalInner.rotation.z = elapsed * 0.24;
      gimbalInner.rotation.x = -Math.PI * 0.22 + Math.cos(elapsed * 0.3) * 0.15;

      coreMesh.rotation.y = elapsed * -0.32;
      upperRig.position.y = 2.75 + Math.sin(elapsed * 0.8) * 0.045;

      const targetRotY = pointer.x * 0.05;
      const targetRotX = pointer.y * 0.025;
      root.rotation.y += (targetRotY - root.rotation.y) * 0.04;
      root.rotation.x += (targetRotX - root.rotation.x) * 0.04;
    },
  };
}
