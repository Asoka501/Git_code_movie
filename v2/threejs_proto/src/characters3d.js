/**
 * Full 3D Articulated Toon-Shaded Character Builders (Git_code_movie v2)
 * Features:
 * - 3-step cool-shadow Toon Ramp (MeshToonMaterial)
 * - Inverted-Hull cel outlines (THREE.BackSide)
 * - Cloth-physics-style swaying scarves/capes
 * - Glowing weapons & real-time stone petrification transition (`setStone(0..1)`)
 */
import * as THREE from 'three';
import { createToonGradientMap, createToonMaterial, attachInvertedHullOutline } from './toon_materials.js';

const GRAD = createToonGradientMap(3);

function toonMesh(geo, colorHex, outlineThickness = 1.055, emissiveHex = 0x000000, emissiveIntensity = 0.0) {
  const mat = createToonMaterial(colorHex, GRAD, emissiveHex, emissiveIntensity);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.baseColor = new THREE.Color(colorHex);
  mesh.userData.baseEmissive = new THREE.Color(emissiveHex);
  mesh.userData.baseEmissiveInt = emissiveIntensity;
  if (outlineThickness > 1.0) {
    attachInvertedHullOutline(mesh, outlineThickness, 0x160f26);
  }
  return mesh;
}

/** Recursively blend every MeshToonMaterial inside a character group toward grey stone. */
export function setCharacterStone(group, amount) {
  const s = Math.max(0, Math.min(1, amount));
  const stoneCol = new THREE.Color(0x88869a);
  group.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material.isMeshToonMaterial && obj.userData.baseColor) {
      obj.material.color.copy(obj.userData.baseColor).lerp(stoneCol, s);
      obj.material.emissiveIntensity = (obj.userData.baseEmissiveInt || 0) * (1 - s);
    }
  });
}

function buildFlowingCape(colorHex, segments = 5, segLen = 0.34, width = 0.36) {
  const root = new THREE.Group();
  const parts = [];
  for (let i = 0; i < segments; i++) {
    const m = toonMesh(new THREE.BoxGeometry(segLen, 0.08, width * (1 - i * 0.09)), colorHex, 1.04);
    m.position.set(-segLen * (i + 0.5), 0, 0);
    root.add(m);
    parts.push(m);
  }
  root.userData.parts = parts;
  return root;
}

export function animateCape(cape, t, stone = 0) {
  if (!cape || !cape.userData.parts) return;
  const amp = 0.16 * (1 - stone * 0.94);
  cape.userData.parts.forEach((p, i) => {
    p.position.y = Math.sin(t * 8.5 - i * 0.8) * amp * (i + 0.6);
    p.rotation.z = Math.cos(t * 8.5 - i * 0.8) * amp * 0.9;
  });
}

export function createHino() {
  const g = new THREE.Group();
  // Legs
  const lLeg = toonMesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 8), 0x1d294d);
  lLeg.position.set(-0.18, 0.35, 0);
  const rLeg = toonMesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 8), 0x1d294d);
  rLeg.position.set(0.18, 0.35, 0);
  g.add(lLeg, rLeg);

  // Torso gi
  const torso = toonMesh(new THREE.CylinderGeometry(0.32, 0.28, 0.92, 10), 0x243462);
  torso.position.y = 1.02;
  g.add(torso);

  // Gold belt
  const belt = toonMesh(new THREE.CylinderGeometry(0.30, 0.30, 0.12, 10), 0xffb82e);
  belt.position.y = 0.72;
  g.add(belt);

  // Head
  const head = toonMesh(new THREE.SphereGeometry(0.34, 16, 12), 0xf9d1b2);
  head.position.y = 1.72;
  g.add(head);

  // Spiky flame hair cones
  const hairGrp = new THREE.Group();
  hairGrp.position.y = 1.92;
  const spikeAngles = [-0.8, -0.4, 0, 0.4, 0.8, 1.15, -1.15];
  spikeAngles.forEach((a, idx) => {
    const sp = toonMesh(new THREE.ConeGeometry(0.16, 0.56 + (idx % 2) * 0.14, 6), 0xff6b1e, 1.04, 0xff4500, 0.18);
    sp.position.set(Math.sin(a) * 0.26, Math.cos(a) * 0.18, (idx % 2 - 0.5) * 0.12);
    sp.rotation.z = -a;
    hairGrp.add(sp);
  });
  g.add(hairGrp);

  // Flowing flame scarf
  const scarf = buildFlowingCape(0xff7024, 5, 0.32, 0.26);
  scarf.position.set(-0.22, 1.44, 0);
  g.add(scarf);
  g.userData.cape = scarf;

  // Blazing flame fist
  const fist = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffc64a }),
  );
  fist.position.set(0.66, 1.18, 0.1);
  g.add(fist);
  g.userData.weapon = fist;
  return g;
}

export function createPofu() {
  const g = new THREE.Group();
  // Fluffy body
  const body = toonMesh(new THREE.SphereGeometry(0.56, 20, 16), 0xbe90ff, 1.055, 0x4b227a, 0.25);
  body.position.y = 1.0;
  g.add(body);

  // Pointed ears
  const lEar = toonMesh(new THREE.ConeGeometry(0.18, 0.52, 6), 0xab78f5);
  lEar.position.set(-0.34, 1.62, 0);
  lEar.rotation.z = 0.25;
  const rEar = toonMesh(new THREE.ConeGeometry(0.18, 0.52, 6), 0xab78f5);
  rEar.position.set(0.34, 1.62, 0);
  rEar.rotation.z = -0.25;
  g.add(lEar, rEar);

  // Eyes (simple dark spheres + white specular)
  for (const sx of [-0.14, 0.2]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0x1a0d2e }));
    eye.position.set(sx, 1.08, 0.49);
    g.add(eye);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    gl.position.set(sx + 0.025, 1.11, 0.55);
    g.add(gl);
  }

  // Star Wand
  const wand = new THREE.Group();
  const shaft = toonMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), 0xfff0d4, 1.0);
  shaft.position.y = 0.3;
  shaft.rotation.z = -0.55;
  wand.add(shaft);
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0xffea70 }),
  );
  star.position.set(0.28, 0.68, 0);
  wand.add(star);
  wand.position.set(0.54, 0.96, 0.14);
  g.add(wand);
  g.userData.weapon = star;
  return g;
}

export function createLuna() {
  const g = new THREE.Group();
  const robe = toonMesh(new THREE.ConeGeometry(0.54, 1.48, 12), 0x2e3d8f);
  robe.position.y = 0.78;
  g.add(robe);
  const head = toonMesh(new THREE.SphereGeometry(0.32, 16, 12), 0xfbe0d2);
  head.position.y = 1.66;
  g.add(head);
  const hood = toonMesh(new THREE.ConeGeometry(0.38, 0.56, 10), 0xdce6ff);
  hood.position.y = 1.98;
  g.add(hood);

  const veil = buildFlowingCape(0x94c2ff, 5, 0.30, 0.32);
  veil.position.set(-0.24, 1.56, 0);
  g.add(veil);
  g.userData.cape = veil;

  // Crescent staff
  const staff = toonMesh(new THREE.CylinderGeometry(0.045, 0.045, 2.0, 8), 0xebd184, 1.0);
  staff.position.set(0.52, 1.05, 0.1);
  g.add(staff);
  const orb = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.055, 8, 18, Math.PI * 1.45),
    new THREE.MeshBasicMaterial({ color: 0xffe87d }),
  );
  orb.position.set(0.52, 2.15, 0.1);
  orb.rotation.z = 0.5;
  g.add(orb);
  g.userData.weapon = orb;
  return g;
}

export function createGald() {
  const g = new THREE.Group();
  const torso = toonMesh(new THREE.BoxGeometry(0.86, 1.08, 0.54), 0x758099);
  torso.position.y = 1.08;
  g.add(torso);
  for (const sx of [-0.52, 0.52]) {
    const p = toonMesh(new THREE.SphereGeometry(0.28, 12, 10), 0x8692ab);
    p.position.set(sx, 1.44, 0);
    g.add(p);
  }
  const head = toonMesh(new THREE.SphereGeometry(0.36, 16, 12), 0x929db8);
  head.position.y = 1.88;
  g.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.1), new THREE.MeshBasicMaterial({ color: 0xffe05a }));
  visor.position.set(0.06, 1.9, 0.34);
  g.add(visor);

  // Wing crests
  for (const sx of [-0.28, 0.28]) {
    const w = toonMesh(new THREE.ConeGeometry(0.14, 0.62, 5), 0xf6f6ff, 1.03);
    w.position.set(sx, 2.24, 0);
    w.rotation.z = sx < 0 ? 0.55 : -0.55;
    g.add(w);
  }

  const cape = buildFlowingCape(0xdb333d, 5, 0.34, 0.48);
  cape.position.set(-0.34, 1.52, -0.1);
  g.add(cape);
  g.userData.cape = cape;

  // Greatsword
  const blade = toonMesh(new THREE.BoxGeometry(0.16, 1.95, 0.06), 0xe2ecff, 1.04, 0x88b4ff, 0.2);
  blade.position.set(0.76, 1.55, 0.2);
  blade.rotation.z = -0.25;
  g.add(blade);
  g.userData.weapon = blade;
  return g;
}

export function createRaika() {
  const g = new THREE.Group();
  const torso = toonMesh(new THREE.CylinderGeometry(0.28, 0.24, 0.88, 10), 0x28b8f5);
  torso.position.y = 0.98;
  g.add(torso);
  const head = toonMesh(new THREE.SphereGeometry(0.32, 16, 12), 0xfadcb8);
  head.position.y = 1.66;
  g.add(head);
  for (const sx of [-0.22, 0.22]) {
    const ear = toonMesh(new THREE.ConeGeometry(0.13, 0.52, 5), 0xffdf3c, 1.04, 0xffaa00, 0.15);
    ear.position.set(sx, 2.04, 0);
    ear.rotation.z = sx < 0 ? 0.22 : -0.22;
    g.add(ear);
  }
  const goggle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 14), new THREE.MeshBasicMaterial({ color: 0x45ebff }));
  goggle.position.set(0.12, 1.82, 0.26);
  g.add(goggle);

  const tail = buildFlowingCape(0xffe03c, 4, 0.28, 0.12);
  tail.position.set(-0.22, 0.65, 0);
  g.add(tail);
  g.userData.cape = tail;
  return g;
}

export function createGarm() {
  const g = new THREE.Group();
  const torso = toonMesh(new THREE.BoxGeometry(1.55, 1.65, 1.05), 0x451a60, 1.04, 0x240836, 0.35);
  torso.position.y = 1.55;
  g.add(torso);
  for (const sx of [-0.95, 0.95]) {
    const s = toonMesh(new THREE.SphereGeometry(0.46, 12, 10), 0x5c2280, 1.04);
    s.position.set(sx, 2.05, 0);
    g.add(s);
  }
  const head = toonMesh(new THREE.SphereGeometry(0.54, 16, 12), 0x321048);
  head.position.y = 2.65;
  g.add(head);
  for (const sx of [-0.36, 0.36]) {
    const horn = toonMesh(new THREE.ConeGeometry(0.18, 0.88, 6), 0xdc8fff, 1.03, 0xa838ff, 0.35);
    horn.position.set(sx, 3.22, 0);
    horn.rotation.z = sx < 0 ? 0.32 : -0.32;
    g.add(horn);
  }
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.08), new THREE.MeshBasicMaterial({ color: 0xffebff }));
  eye.position.set(-0.08, 2.66, 0.50);
  g.add(eye);
  return g;
}

export function createNull() {
  const g = new THREE.Group();
  const robe = toonMesh(new THREE.ConeGeometry(1.05, 2.85, 8), 0x1e082e, 1.04, 0x4f127a, 0.35);
  robe.position.y = 1.7;
  g.add(robe);
  const mask = toonMesh(new THREE.SphereGeometry(0.48, 16, 14), 0xf4dcff, 1.04, 0xe8a8ff, 0.55);
  mask.scale.set(0.82, 1.18, 0.85);
  mask.position.y = 3.25;
  g.add(mask);

  // Geometric luminous wings
  const wings = new THREE.Group();
  wings.position.y = 2.4;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const ang = -0.45 + k * 0.24;
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 2.7 - k * 0.2, 4),
        new THREE.MeshBasicMaterial({ color: 0xffe0ff }),
      );
      blade.position.set(side * (1.2 + Math.cos(ang) * 0.7), Math.sin(ang) * 0.9, -0.35);
      blade.rotation.z = side * (-Math.PI * 0.5 + ang);
      wings.add(blade);
    }
  }
  g.add(wings);
  g.userData.wings = wings;
  return g;
}

export function createVoidling() {
  const g = new THREE.Group();
  const body = toonMesh(new THREE.IcosahedronGeometry(0.38, 1), 0x3b1154, 1.05, 0x7b1fa2, 0.4);
  g.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  eye.position.set(0, 0, 0.33);
  g.add(eye);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xc028ff }));
  pupil.position.set(0, 0, 0.41);
  g.add(pupil);
  return g;
}
