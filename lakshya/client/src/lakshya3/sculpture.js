import * as THREE from 'three';
import { applySharedMaterials } from './assets.js';

/**
 * Twisted ribbon swept up a tapering helix: a thin blade (rectangular section) whose width
 * narrows and whose radius closes toward the tip, so two of them braid into a flame-like spire.
 */
export function createRibbon({ height, radius, turns, width, thickness, phase = 0, segs = 180 }) {
  const ring = 4;
  const pos = new Float32Array((segs + 1) * ring * 3);
  const idx = [];
  const c = new THREE.Vector3(), radial = new THREE.Vector3(), tangent = new THREE.Vector3(), across = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = phase + t * turns * Math.PI * 2;
    const r = radius * Math.pow(1 - t, 0.85) * (0.92 + 0.08 * Math.sin(t * Math.PI));
    c.set(Math.cos(a) * r, t * height, Math.sin(a) * r);
    radial.set(Math.cos(a), 0, Math.sin(a));
    tangent.set(-Math.sin(a), 0, Math.cos(a));
    // The blade's broad face leans from tangential toward vertical as it climbs (the twist).
    const lean = 0.35 + t * 0.9;
    across.copy(tangent).multiplyScalar(Math.cos(lean)).addScaledVector(up, Math.sin(lean) * 0.35).normalize();
    const w = width * (1 - t * 0.82) * (0.75 + 0.25 * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5));
    const th = thickness * (1 - t * 0.6);
    const corners = [[-w, -th], [w, -th], [w, th], [-w, th]];
    corners.forEach(([u, v], k) => {
      const o = (i * ring + k) * 3;
      pos[o] = c.x + across.x * u + radial.x * v;
      pos[o + 1] = c.y + across.y * u;
      pos[o + 2] = c.z + across.z * u + radial.z * v;
    });
    if (i < segs) {
      for (let k = 0; k < ring; k++) {
        const a0 = i * ring + k, a1 = i * ring + ((k + 1) % ring), b0 = a0 + ring, b1 = a1 + ring;
        idx.push(a0, b0, a1, a1, b0, b1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildSpireForm(m, { glowCore = false } = {}) {
  const g = new THREE.Group();
  const add = (geo, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...p);
    mesh.rotation.set(...r);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  // Stepped socket.
  add(new THREE.CylinderGeometry(0.7, 0.74, 0.06, 64), m.accent, [0, 0.03, 0]);
  add(new THREE.CylinderGeometry(0.5, 0.62, 0.32, 64), m.secondary, [0, 0.22, 0]);
  // Two braided ribbons rising to a single point.
  add(createRibbon({ height: 7.6, radius: 1.25, turns: 0.62, width: 0.34, thickness: 0.05, phase: 0 }), m.primary, [0, 0.38, 0]);
  add(createRibbon({ height: 7.0, radius: 1.05, turns: 0.62, width: 0.26, thickness: 0.045, phase: Math.PI }), m.secondary, [0, 0.38, 0]);
  // Central filament and the faceted core held inside the braid.
  add(new THREE.CylinderGeometry(0.012, 0.03, 6.9, 12), m.accent, [0, 3.83, 0]);
  const core = add(new THREE.OctahedronGeometry(0.34, 0).scale(0.62, 1.9, 0.62), glowCore ? m.glow : m.primary, [0, 3.3, 0]);
  // A single thin horizon halo: the sculpture's own waterline.
  const halo = add(new THREE.TorusGeometry(1.55, 0.016, 10, 160), m.accent, [0, 2.15, 0], [Math.PI / 2, 0, 0]);
  return { group: g, core, halo };
}

/**
 * The Meridian Spire (V1): a braided pair of tapering titanium and bronze ribbons rising
 * 8 m from the dais around a faceted core, with a fine bronze horizon halo. Replaces the
 * gyroscope-like rings while keeping the same landmark position and material family.
 */
export function createMeridianAstrolabe(materials, daisModel = null) {
  const root = new THREE.Group();
  root.name = 'MeridianSpire';
  if (daisModel) root.add(applySharedMaterials(daisModel.clone(), materials));
  const rig = new THREE.Group();
  rig.position.y = 0.73;
  root.add(rig);
  const form = buildSpireForm({ primary: materials.titanium, secondary: materials.bronze, accent: materials.bronze });
  rig.add(form.group);
  return {
    root,
    rig, // above-water part (hidden while submerged)
    reflectionHidden: [],
    update(elapsed, pointer, reducedMotion) {
      if (reducedMotion) return;
      form.group.rotation.y = elapsed * 0.05;
      form.core.rotation.y = -elapsed * 0.22;
      form.core.position.y = 3.3 + Math.sin(elapsed * 0.7) * 0.05;
      form.halo.rotation.z = elapsed * 0.03;
      root.rotation.y += (pointer.x * 0.04 - root.rotation.y) * 0.035;
    },
  };
}

/**
 * Below counterpart: the same braided form, inverted, hanging from the dais underside toward its
 * empty seabed plinth. Pearl and verdigris instead of titanium and bronze, a glowing core that
 * lights the deep, and slower pendulum motion.
 */
export function createSubmergedSpire(m) {
  const root = new THREE.Group();
  root.name = 'SubmergedSpire';
  const pivot = new THREE.Group();
  pivot.position.y = -0.7;
  root.add(pivot);
  const form = buildSpireForm({ primary: m.pearl, secondary: m.patina, accent: m.patina }, { glowCore: true });
  form.core.material = m.glow;
  form.group.rotation.x = Math.PI; // inverted
  form.group.traverse((o) => { o.castShadow = false; });
  pivot.add(form.group);
  return {
    root,
    update(t, reduced) {
      if (reduced) return;
      pivot.rotation.z = Math.sin(t * 0.3) * 0.04;
      pivot.rotation.x = Math.sin(t * 0.21 + 1.1) * 0.03;
      form.group.rotation.y = -t * 0.04;
      form.core.rotation.y = t * 0.12;
      m.glow.emissiveIntensity = 2.0 + Math.sin(t * 0.8) * 0.4;
    },
  };
}
