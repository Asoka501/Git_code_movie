/**
 * High-Detail 3D Articulated Toon-Shaded Character Builders (Git_code_movie v3)
 * Features:
 * - 3-step cool-shadow Toon Ramp (MeshToonMaterial) + Inverted-Hull cel outlines
 * - Layered anime eyes, brows, accessories, boots, gauntlets, armor trims, hair tiers
 * - Translucent fairy wings, halos, floating crowns, runic weapons & glowing aura cores
 * - Cloth-physics-style swaying scarves/capes & real-time stone petrification (`setCharacterStone`)
 * - 100% compatible exports & userData keys with scene.js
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
    attachInvertedHullOutline(mesh, outlineThickness, 0x140d24);
  }
  return mesh;
}

function glowMesh(geo, colorHex, opacity = 1.0, additive = false) {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: opacity < 1.0 || additive,
    opacity,
    side: additive ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: !additive && opacity >= 0.99,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  return new THREE.Mesh(geo, mat);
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

function addAnimeEyes(parent, { y = 1.72, z = 0.30, sep = 0.13, scale = 1.0, irisColor = 0xff6b22, browTilt = 0.0, browColor = 0x2b1620 } = {}) {
  const grp = new THREE.Group();
  for (const side of [-1, 1]) {
    const x = side * sep;
    // Sclera
    const sclera = glowMesh(new THREE.SphereGeometry(0.068 * scale, 10, 8), 0xfff8f5);
    sclera.scale.set(1.0, 1.18, 0.45);
    sclera.position.set(x, y, z);
    grp.add(sclera);
    // Colored Iris
    const iris = glowMesh(new THREE.SphereGeometry(0.048 * scale, 10, 8), irisColor);
    iris.scale.set(0.95, 1.18, 0.50);
    iris.position.set(x, y - 0.005 * scale, z + 0.022 * scale);
    grp.add(iris);
    // Pupil
    const pupil = glowMesh(new THREE.SphereGeometry(0.026 * scale, 8, 8), 0x160b22);
    pupil.scale.set(0.9, 1.1, 0.5);
    pupil.position.set(x, y - 0.004 * scale, z + 0.036 * scale);
    grp.add(pupil);
    // Dual specular highlights
    const gl1 = glowMesh(new THREE.SphereGeometry(0.016 * scale, 6, 6), 0xffffff);
    gl1.position.set(x + side * 0.015 * scale, y + 0.022 * scale, z + 0.046 * scale);
    const gl2 = glowMesh(new THREE.SphereGeometry(0.009 * scale, 6, 6), 0xffffff);
    gl2.position.set(x - side * 0.014 * scale, y - 0.020 * scale, z + 0.046 * scale);
    grp.add(gl1, gl2);
    // Upper eyelash arc
    const lash = glowMesh(new THREE.BoxGeometry(0.13 * scale, 0.022 * scale, 0.03 * scale), 0x1a0e24);
    lash.position.set(x, y + 0.068 * scale, z + 0.028 * scale);
    lash.rotation.z = side * -browTilt * 0.45;
    grp.add(lash);
    // Eyebrow
    const brow = glowMesh(new THREE.BoxGeometry(0.125 * scale, 0.022 * scale, 0.025 * scale), browColor);
    brow.position.set(x, y + 0.115 * scale, z + 0.025 * scale);
    brow.rotation.z = side * browTilt;
    grp.add(brow);
  }
  parent.add(grp);
  return grp;
}

// Soft radial-gradient grounded contact shadow texture (shared across characters)
let _contactShadowTex = null;
function getContactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(6, 2, 16, 0.72)');
  g.addColorStop(0.55, 'rgba(6, 2, 16, 0.34)');
  g.addColorStop(1.0, 'rgba(6, 2, 16, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _contactShadowTex = new THREE.CanvasTexture(cv);
  return _contactShadowTex;
}

function addContactShadow(group, radius = 0.78) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI * 0.5);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.95,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.025;
  group.add(shadow);
  group.userData.contactShadow = shadow;
}

// Single continuous subdivided cloth mesh (replaces disconnected floating boxes!)
function buildFlowingCape(colorHex, segments = 6, segLen = 0.30, width = 0.38, trimColor = null) {
  const root = new THREE.Group();
  const totalLen = Math.max(1.2, segments * segLen);
  const segX = 16;
  const segZ = 6;
  const geo = new THREE.PlaneGeometry(totalLen, width, segX, segZ);
  // Orient horizontally extending toward -X from shoulder anchor x = 0.08 (slight overlap into torso!)
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(-totalLen * 0.5 + 0.08, 0, 0);

  // Store rest positions & apply graceful outward/downward drape taper
  const pos = geo.attributes.position;
  const rest = new Float32Array(pos.array.length);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = Math.max(0, Math.min(1, (0.08 - x) / totalLen)); // 0 at shoulder, 1 at tail tip
    const z = pos.getZ(i) * (0.78 + u * 0.42); // gently flare out
    const y = -u * u * (totalLen * 0.42); // natural gravity drape
    pos.setY(i, y);
    pos.setZ(i, z);
    rest[i * 3] = x;
    rest[i * 3 + 1] = y;
    rest[i * 3 + 2] = z;
  }
  geo.computeVertexNormals();

  // Optional crisp painted cloth trim gradient via CanvasTexture
  let map = null;
  if (trimColor !== null) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#' + new THREE.Color(colorHex).getHexString();
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#' + new THREE.Color(trimColor).getHexString();
    ctx.fillRect(0, 0, 26, 64); // painted tail border trim!
    ctx.fillRect(0, 0, 256, 5);
    ctx.fillRect(0, 59, 256, 5);
    map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
  }

  const mat = new THREE.MeshToonMaterial({
    color: map ? 0xffffff : colorHex,
    map,
    gradientMap: GRAD,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.baseColor = new THREE.Color(map ? 0xffffff : colorHex);
  mesh.userData.baseEmissiveInt = 0;
  mesh.userData.restPos = rest;
  mesh.userData.totalLen = totalLen;
  root.add(mesh);
  root.userData.clothMesh = mesh;
  return root;
}

export function animateCape(cape, t, stone = 0) {
  if (!cape || !cape.userData.clothMesh) return;
  const mesh = cape.userData.clothMesh;
  const pos = mesh.geometry.attributes.position;
  const rest = mesh.userData.restPos;
  const totalLen = mesh.userData.totalLen;
  const amp = 0.24 * (1 - stone * 0.94);

  for (let i = 0; i < pos.count; i++) {
    const rx = rest[i * 3];
    const ry = rest[i * 3 + 1];
    const rz = rest[i * 3 + 2];
    const u = Math.max(0, Math.min(1, (0.08 - rx) / totalLen)); // pinned at shoulder (u=0)
    const wave = Math.sin(t * 7.8 - u * 5.2 + rz * 2.4) * amp * (u * 1.15);
    const flutter = Math.cos(t * 11.4 - u * 7.6) * amp * 0.26 * u * u;
    pos.setY(i, ry + wave + flutter);
    pos.setZ(i, rz + Math.sin(t * 4.5 - u * 3.0) * 0.06 * u * (1 - stone * 0.9));
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

// ============================================================================
// 1. ヒノ (HINO) — 熱血炎の武闘家
// ============================================================================
export function createHino() {
  const g = new THREE.Group();

  // Legs + Armored Boots
  for (const sx of [-0.18, 0.18]) {
    const thigh = toonMesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 10), 0x1d294d);
    thigh.position.set(sx, 0.48, 0);
    const boot = toonMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 10), 0x261420);
    boot.position.set(sx, 0.19, 0.02);
    const cuff = toonMesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 10), 0xff8c2a, 1.03);
    cuff.position.set(sx, 0.34, 0.02);
    const foot = toonMesh(new THREE.BoxGeometry(0.24, 0.14, 0.38), 0x301726);
    foot.position.set(sx, 0.07, 0.08);
    g.add(thigh, boot, cuff, foot);
  }

  // Gi lower skirt flaps
  const skirt = toonMesh(new THREE.CylinderGeometry(0.31, 0.44, 0.34, 10), 0x243462);
  skirt.position.y = 0.68;
  const skirtTrim = toonMesh(new THREE.TorusGeometry(0.42, 0.032, 6, 18), 0xff5722, 1.02);
  skirtTrim.rotation.x = Math.PI * 0.5;
  skirtTrim.position.y = 0.52;
  g.add(skirt, skirtTrim);

  // Torso Gi + Crimson Lapels
  const torso = toonMesh(new THREE.CylinderGeometry(0.35, 0.28, 0.78, 12), 0x243462);
  torso.position.y = 1.12;
  const chestPlate = toonMesh(new THREE.BoxGeometry(0.38, 0.50, 0.42), 0x182246, 1.03);
  chestPlate.position.set(0, 1.18, 0.06);
  const lapelL = toonMesh(new THREE.BoxGeometry(0.10, 0.52, 0.14), 0xff6b1e, 1.02);
  lapelL.position.set(-0.15, 1.16, 0.25);
  lapelL.rotation.z = 0.22;
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.15;
  lapelR.rotation.z = -0.22;
  g.add(torso, chestPlate, lapelL, lapelR);

  // Gold Belt + Buckle + Sash
  const belt = toonMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.13, 12), 0xffb82e);
  belt.position.y = 0.80;
  const buckle = toonMesh(new THREE.BoxGeometry(0.20, 0.16, 0.08), 0xffea75, 1.03, 0xff9500, 0.3);
  buckle.position.set(0, 0.80, 0.30);
  g.add(belt, buckle);

  // Arms + Shoulder pads + Wristbands
  const lArm = toonMesh(new THREE.CapsuleGeometry(0.11, 0.44, 6, 8), 0xf4c6a4);
  lArm.position.set(-0.48, 1.16, 0.05);
  lArm.rotation.z = 0.32;
  const lPad = toonMesh(new THREE.SphereGeometry(0.17, 10, 8), 0xff5a1e, 1.04);
  lPad.position.set(-0.38, 1.40, 0);
  const lBand = toonMesh(new THREE.CylinderGeometry(0.125, 0.125, 0.14, 10), 0xffb82e, 1.03);
  lBand.position.set(-0.56, 0.96, 0.10);
  lBand.rotation.z = 0.32;

  const rArm = toonMesh(new THREE.CapsuleGeometry(0.11, 0.48, 6, 8), 0xf4c6a4);
  rArm.position.set(0.48, 1.22, 0.10);
  rArm.rotation.z = -0.92;
  const rPad = toonMesh(new THREE.SphereGeometry(0.17, 10, 8), 0xff5a1e, 1.04);
  rPad.position.set(0.38, 1.40, 0);
  g.add(lArm, lPad, lBand, rArm, rPad);

  // Head + Fierce Face + Headband (Hachimaki)
  const head = toonMesh(new THREE.SphereGeometry(0.33, 20, 16), 0xf9d1b2);
  head.position.y = 1.78;
  g.add(head);
  addAnimeEyes(g, { y: 1.76, z: 0.28, sep: 0.12, scale: 1.02, irisColor: 0xff5500, browTilt: 0.24, browColor: 0x801a00 });

  const hachimaki = toonMesh(new THREE.TorusGeometry(0.33, 0.048, 8, 24), 0xff3b1f, 1.03);
  hachimaki.rotation.x = Math.PI * 0.5;
  hachimaki.position.y = 1.94;
  const emblem = glowMesh(new THREE.BoxGeometry(0.18, 0.10, 0.05), 0xffe066);
  emblem.position.set(0, 1.94, 0.34);
  g.add(hachimaki, emblem);

  // 2-tier dynamic spiky flame hair
  const hairGrp = new THREE.Group();
  hairGrp.position.y = 1.96;
  const spikeAngles = [-1.25, -0.85, -0.45, 0, 0.45, 0.85, 1.25];
  spikeAngles.forEach((a, idx) => {
    const h = 0.58 + (idx % 2) * 0.18;
    const sp = toonMesh(new THREE.ConeGeometry(0.15, h, 6), 0xff5d14, 1.04, 0xff3d00, 0.26);
    sp.position.set(Math.sin(a) * 0.28, Math.cos(a) * 0.16 + 0.08, (idx % 2 - 0.5) * 0.14);
    sp.rotation.z = -a * 1.15;
    sp.rotation.x = -0.18;
    hairGrp.add(sp);

    const tip = glowMesh(new THREE.ConeGeometry(0.08, h * 0.48, 5), 0xffc83d, 0.9);
    tip.position.set(Math.sin(a) * 0.36, Math.cos(a) * 0.26 + 0.24, (idx % 2 - 0.5) * 0.16);
    tip.rotation.z = -a * 1.15;
    hairGrp.add(tip);
  });
  g.add(hairGrp);

  // Billowing flame scarf
  const scarf = buildFlowingCape(0xff6b1e, 6, 0.30, 0.28, 0xffd044);
  scarf.position.set(-0.20, 1.50, -0.10);
  g.add(scarf);
  g.userData.cape = scarf;

  // Blazing Flame Aura Fist (layered core + outer glow + fire ring)
  const fist = new THREE.Group();
  fist.position.set(0.76, 1.24, 0.22);
  const core = glowMesh(new THREE.SphereGeometry(0.22, 14, 12), 0xfff08a);
  const aura = glowMesh(new THREE.SphereGeometry(0.36, 14, 12), 0xff5500, 0.42, true);
  const flameRing = glowMesh(new THREE.TorusGeometry(0.38, 0.045, 8, 24), 0xffaa22, 0.85, true);
  flameRing.rotation.y = Math.PI * 0.35;
  fist.add(core, aura, flameRing);
  g.add(fist);
  g.userData.weapon = fist;
  addContactShadow(g, 0.72);
  return g;
}

// ============================================================================
// 2. ポフ (POFU) — 星屑の妖精
// ============================================================================
export function createPofu() {
  const g = new THREE.Group();

  // Stubby floating feet
  for (const sx of [-0.20, 0.20]) {
    const foot = toonMesh(new THREE.SphereGeometry(0.14, 12, 10), 0x9962eb);
    foot.scale.set(1.0, 0.72, 1.3);
    foot.position.set(sx, 0.48, 0.08);
    g.add(foot);
  }

  // Fluffy plush body + cream belly patch
  const body = toonMesh(new THREE.SphereGeometry(0.56, 24, 18), 0xbe90ff, 1.052, 0x512582, 0.24);
  body.position.y = 1.02;
  const belly = toonMesh(new THREE.SphereGeometry(0.38, 18, 14), 0xf6ebff, 1.0);
  belly.scale.set(0.92, 0.88, 0.45);
  belly.position.set(0, 0.90, 0.38);
  g.add(body, belly);

  // Cute ears with pink inner triangles & golden ear-ring
  for (const sx of [-1, 1]) {
    const ear = toonMesh(new THREE.ConeGeometry(0.18, 0.58, 8), 0xab78f5);
    ear.position.set(sx * 0.35, 1.62, -0.02);
    ear.rotation.z = sx * -0.28;
    const inner = toonMesh(new THREE.ConeGeometry(0.095, 0.38, 6), 0xffa8e2, 1.0);
    inner.position.set(sx * 0.35, 1.60, 0.08);
    inner.rotation.z = sx * -0.28;
    g.add(ear, inner);
  }
  const eRing = toonMesh(new THREE.TorusGeometry(0.085, 0.022, 8, 16), 0xffd74a, 1.02);
  eRing.position.set(-0.48, 1.56, 0.02);
  g.add(eRing);

  // Mini floating golden crown
  const crown = new THREE.Group();
  crown.position.set(0, 1.68, 0.06);
  const cBand = toonMesh(new THREE.CylinderGeometry(0.18, 0.14, 0.10, 6), 0xffdf59, 1.03, 0xffaa00, 0.35);
  crown.add(cBand);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = toonMesh(new THREE.ConeGeometry(0.045, 0.14, 4), 0xffe875, 1.02, 0xffb300, 0.4);
    spike.position.set(Math.cos(a) * 0.14, 0.10, Math.sin(a) * 0.14);
    crown.add(spike);
  }
  g.add(crown);

  // Sparkling violet anime eyes + rosy cheeks
  addAnimeEyes(g, { y: 1.12, z: 0.47, sep: 0.18, scale: 1.25, irisColor: 0x7c3aed, browTilt: -0.06, browColor: 0x4c1d95 });
  for (const sx of [-0.30, 0.30]) {
    const blush = glowMesh(new THREE.SphereGeometry(0.065, 8, 8), 0xff80b5, 0.72);
    blush.scale.set(1.25, 0.65, 0.35);
    blush.position.set(sx, 1.00, 0.45);
    g.add(blush);
  }

  // Translucent luminous fairy wings
  const wings = new THREE.Group();
  wings.position.set(0, 1.10, -0.44);
  for (const sx of [-1, 1]) {
    const upper = glowMesh(new THREE.SphereGeometry(0.36, 12, 10), 0x7ce8ff, 0.48, true);
    upper.scale.set(1.25, 0.72, 0.12);
    upper.position.set(sx * 0.46, 0.24, -0.05);
    upper.rotation.z = sx * 0.42;
    const lower = glowMesh(new THREE.SphereGeometry(0.24, 10, 8), 0xffa8ef, 0.42, true);
    lower.scale.set(1.05, 0.62, 0.12);
    lower.position.set(sx * 0.34, -0.14, -0.08);
    lower.rotation.z = sx * -0.28;
    wings.add(upper, lower);
  }
  g.add(wings);
  g.userData.wings = wings;

  // Star Wand with glowing halo ring
  const wand = new THREE.Group();
  const shaft = toonMesh(new THREE.CylinderGeometry(0.038, 0.032, 1.0, 10), 0xfff0d4, 1.02);
  shaft.position.y = 0.36;
  shaft.rotation.z = -0.5;
  wand.add(shaft);
  const star = new THREE.Group();
  star.position.set(0.28, 0.78, 0);
  const coreStar = glowMesh(new THREE.OctahedronGeometry(0.23, 0), 0xfff275);
  const starRing = glowMesh(new THREE.TorusGeometry(0.30, 0.032, 8, 22), 0x80f0ff, 0.85, true);
  starRing.rotation.x = 0.5;
  star.add(coreStar, starRing);
  wand.add(star);
  wand.position.set(0.56, 0.94, 0.14);
  g.add(wand);
  g.userData.weapon = star;
  addContactShadow(g, 0.58);
  return g;
}

// ============================================================================
// 3. ルナ (LUNA) — 月光の巫女
// ============================================================================
export function createLuna() {
  const g = new THREE.Group();

  // Layered Priestess Gown + Gold Hemline Trim
  const innerRobe = toonMesh(new THREE.ConeGeometry(0.58, 1.54, 16), 0x1e2c72);
  innerRobe.position.y = 0.78;
  const outerRobe = toonMesh(new THREE.CylinderGeometry(0.26, 0.54, 1.08, 14), 0x3b4fa8);
  outerRobe.position.y = 0.88;
  const hemTrim = toonMesh(new THREE.TorusGeometry(0.55, 0.035, 8, 28), 0xf6d575, 1.02);
  hemTrim.rotation.x = Math.PI * 0.5;
  hemTrim.position.y = 0.05;
  const sash = toonMesh(new THREE.BoxGeometry(0.22, 0.96, 0.12), 0x99d0ff, 1.02);
  sash.position.set(0, 0.74, 0.34);
  g.add(innerRobe, outerRobe, hemTrim, sash);

  // Silver shoulder mantle + Diamond brooch
  const mantle = toonMesh(new THREE.CylinderGeometry(0.22, 0.48, 0.36, 14), 0xe6eeff);
  mantle.position.y = 1.38;
  const brooch = glowMesh(new THREE.OctahedronGeometry(0.085, 0), 0x70e0ff);
  brooch.position.set(0, 1.38, 0.32);
  g.add(mantle, brooch);

  // Bell sleeves
  for (const sx of [-1, 1]) {
    const sleeve = toonMesh(new THREE.ConeGeometry(0.18, 0.58, 10), 0xdbe8ff);
    sleeve.position.set(sx * 0.42, 1.16, 0.08);
    sleeve.rotation.z = sx * -0.45;
    g.add(sleeve);
  }

  // Head + Silver hair + Serene sapphire eyes
  const head = toonMesh(new THREE.SphereGeometry(0.32, 20, 16), 0xfbe0d2);
  head.position.y = 1.72;
  g.add(head);
  addAnimeEyes(g, { y: 1.70, z: 0.27, sep: 0.115, scale: 0.98, irisColor: 0x2563eb, browTilt: -0.05, browColor: 0x5c75a8 });

  // Side silver hair locks + ornate hood
  for (const sx of [-1, 1]) {
    const lock = toonMesh(new THREE.ConeGeometry(0.10, 0.68, 6), 0xd6e2ff, 1.02);
    lock.position.set(sx * 0.28, 1.56, 0.14);
    lock.rotation.z = sx * 0.10;
    g.add(lock);
  }
  const hood = toonMesh(new THREE.ConeGeometry(0.40, 0.58, 12), 0xdce6ff);
  hood.position.y = 2.04;
  const crest = glowMesh(new THREE.TorusGeometry(0.12, 0.025, 8, 18, Math.PI * 1.4), 0xffeb80);
  crest.position.set(0, 2.02, 0.28);
  crest.rotation.z = 0.6;
  g.add(hood, crest);

  // Floating celestial halo behind head
  const halo = glowMesh(new THREE.TorusGeometry(0.56, 0.028, 8, 36), 0xa8d8ff, 0.78, true);
  halo.position.set(0, 1.88, -0.24);
  g.add(halo);

  // Flowing silk veil cape
  const veil = buildFlowingCape(0x94c2ff, 6, 0.30, 0.34, 0xf6d575);
  veil.position.set(-0.22, 1.56, -0.10);
  g.add(veil);
  g.userData.cape = veil;

  // Ornate Crescent Moon Staff + Suspended Starlight Orb
  const staffGrp = new THREE.Group();
  const staff = toonMesh(new THREE.CylinderGeometry(0.042, 0.036, 2.15, 10), 0xebd184, 1.02);
  staff.position.set(0.56, 1.08, 0.10);
  staffGrp.add(staff);
  const crescent = glowMesh(new THREE.TorusGeometry(0.28, 0.052, 10, 24, Math.PI * 1.45), 0xffe87d);
  crescent.position.set(0.56, 2.26, 0.10);
  crescent.rotation.z = 0.52;
  const orb = glowMesh(new THREE.SphereGeometry(0.12, 14, 12), 0x99f2ff, 0.95, true);
  orb.position.set(0.56, 2.26, 0.10);
  staffGrp.add(crescent, orb);
  g.add(staffGrp);
  g.userData.weapon = crescent;
  addContactShadow(g, 0.74);
  return g;
}

// ============================================================================
// 4. ガルド (GALD) — 断空の聖騎士
// ============================================================================
export function createGald() {
  const g = new THREE.Group();

  // Heavy Armored Greaves + Knee Guards
  for (const sx of [-0.24, 0.24]) {
    const leg = toonMesh(new THREE.BoxGeometry(0.30, 0.62, 0.34), 0x5c667d);
    leg.position.set(sx, 0.34, 0);
    const knee = toonMesh(new THREE.OctahedronGeometry(0.14, 0), 0xb8c4dc, 1.03);
    knee.position.set(sx, 0.58, 0.18);
    const foot = toonMesh(new THREE.BoxGeometry(0.32, 0.16, 0.48), 0x454e63);
    foot.position.set(sx, 0.08, 0.08);
    g.add(leg, knee, foot);
  }

  // Sculpted Breastplate + Crimson-Gold Chest Emblem + Tassets
  const torso = toonMesh(new THREE.BoxGeometry(0.92, 1.04, 0.58), 0x76829c);
  torso.position.y = 1.14;
  const chestCore = toonMesh(new THREE.BoxGeometry(0.56, 0.58, 0.64), 0x9ba7c2, 1.03);
  chestCore.position.y = 1.24;
  const emblem = glowMesh(new THREE.OctahedronGeometry(0.14, 0), 0xe83b4a);
  emblem.scale.set(0.85, 1.35, 0.45);
  emblem.position.set(0, 1.26, 0.34);
  const belt = toonMesh(new THREE.BoxGeometry(0.96, 0.16, 0.62), 0x2f3647, 1.03);
  belt.position.y = 0.68;
  g.add(torso, chestCore, emblem, belt);

  // Layered Spiked Pauldrons
  for (const sx of [-1, 1]) {
    const p1 = toonMesh(new THREE.SphereGeometry(0.32, 14, 10), 0x8692ab);
    p1.scale.set(1.15, 0.92, 1.05);
    p1.position.set(sx * 0.60, 1.50, 0);
    const pRim = toonMesh(new THREE.TorusGeometry(0.28, 0.04, 6, 16), 0xf6c959, 1.02);
    pRim.position.set(sx * 0.60, 1.44, 0);
    pRim.rotation.x = Math.PI * 0.5;
    const spike = toonMesh(new THREE.ConeGeometry(0.08, 0.34, 5), 0xe2ecff, 1.03);
    spike.position.set(sx * 0.78, 1.72, 0);
    spike.rotation.z = sx * -0.58;
    g.add(p1, pRim, spike);
  }

  // Winged Greathelm + Glowing T-Visor + Crimson Plume
  const head = toonMesh(new THREE.SphereGeometry(0.37, 18, 14), 0x9aa6c2);
  head.position.y = 1.94;
  const visor = glowMesh(new THREE.BoxGeometry(0.38, 0.095, 0.10), 0xffe45e);
  visor.position.set(0.04, 1.95, 0.35);
  const vStem = glowMesh(new THREE.BoxGeometry(0.08, 0.24, 0.09), 0xffe45e);
  vStem.position.set(0.04, 1.86, 0.35);
  const plume = toonMesh(new THREE.ConeGeometry(0.14, 0.56, 6), 0xdb333d, 1.03);
  plume.position.set(-0.02, 2.38, -0.14);
  plume.rotation.x = -0.65;
  g.add(head, visor, vStem, plume);

  for (const sx of [-0.30, 0.30]) {
    const w = toonMesh(new THREE.ConeGeometry(0.13, 0.72, 5), 0xf6f6ff, 1.03);
    w.position.set(sx, 2.28, -0.02);
    w.rotation.z = sx < 0 ? 0.58 : -0.58;
    g.add(w);
  }

  // Royal crimson split cape
  const cape = buildFlowingCape(0xdb333d, 6, 0.34, 0.56, 0xffd054);
  cape.position.set(-0.32, 1.56, -0.18);
  g.add(cape);
  g.userData.cape = cape;

  // Massive Runic Greatsword with full crossguard & pommel gem
  const sword = new THREE.Group();
  sword.position.set(0.84, 1.48, 0.22);
  sword.rotation.z = -0.24;
  const blade = toonMesh(new THREE.BoxGeometry(0.20, 2.15, 0.06), 0xe6f0ff, 1.04, 0x6ea8ff, 0.26);
  blade.position.y = 0.70;
  const tip = toonMesh(new THREE.ConeGeometry(0.14, 0.42, 4), 0xf0f6ff, 1.03, 0x80c0ff, 0.35);
  tip.rotation.y = Math.PI * 0.25;
  tip.position.y = 1.96;
  const guard = toonMesh(new THREE.BoxGeometry(0.68, 0.14, 0.18), 0xf6c959, 1.03);
  guard.position.y = -0.36;
  const hilt = toonMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 8), 0x3b1f2b, 1.02);
  hilt.position.y = -0.64;
  const pommel = glowMesh(new THREE.OctahedronGeometry(0.10, 0), 0xff4757);
  pommel.position.y = -0.90;
  sword.add(blade, tip, guard, hilt, pommel);
  g.add(sword);
  g.userData.weapon = sword;
  addContactShadow(g, 0.88);
  return g;
}

// ============================================================================
// 5. ライカ (RAIKA) — 迅雷のスピードスター
// ============================================================================
export function createRaika() {
  const g = new THREE.Group();

  // Legs + Speed Boots with ankle fins
  for (const sx of [-0.17, 0.17]) {
    const leg = toonMesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 8), 0x163252);
    leg.position.set(sx, 0.38, 0);
    const boot = toonMesh(new THREE.CylinderGeometry(0.13, 0.15, 0.26, 8), 0x203e66);
    boot.position.set(sx, 0.14, 0.02);
    const fin = toonMesh(new THREE.ConeGeometry(0.07, 0.28, 4), 0xffe03c, 1.02, 0xffaa00, 0.25);
    fin.position.set(sx * 1.45, 0.26, -0.10);
    fin.rotation.x = -0.75;
    g.add(leg, boot, fin);
  }

  // Sleek cyan-navy speedster torso + lightning bolt chest emblem
  const torso = toonMesh(new THREE.CylinderGeometry(0.30, 0.24, 0.86, 12), 0x28b8f5);
  torso.position.y = 1.02;
  const jacket = toonMesh(new THREE.BoxGeometry(0.46, 0.44, 0.36), 0x123254, 1.03);
  jacket.position.set(0, 1.20, 0.04);
  const bolt = glowMesh(new THREE.BoxGeometry(0.10, 0.34, 0.06), 0xffe845);
  bolt.position.set(0, 1.18, 0.24);
  bolt.rotation.z = 0.28;
  g.add(torso, jacket, bolt);

  // Arms + Electric Gauntlets
  for (const sx of [-1, 1]) {
    const arm = toonMesh(new THREE.CapsuleGeometry(0.095, 0.40, 5, 8), 0x20a8e6);
    arm.position.set(sx * 0.42, 1.16, 0.06);
    arm.rotation.z = sx * -0.42;
    const spark = glowMesh(new THREE.OctahedronGeometry(0.15, 0), 0x70f8ff, 0.88, true);
    spark.position.set(sx * 0.56, 0.94, 0.14);
    g.add(arm, spark);
  }

  // Head + Electric-cyan eyes + Visor goggle
  const head = toonMesh(new THREE.SphereGeometry(0.32, 20, 16), 0xfadcb8);
  head.position.y = 1.70;
  g.add(head);
  addAnimeEyes(g, { y: 1.68, z: 0.27, sep: 0.12, scale: 1.05, irisColor: 0x06b6d4, browTilt: 0.18, browColor: 0x0e7490 });

  for (const sx of [-0.24, 0.24]) {
    const ear = toonMesh(new THREE.ConeGeometry(0.13, 0.60, 6), 0xffdf3c, 1.04, 0xffaa00, 0.22);
    ear.position.set(sx, 2.08, -0.02);
    ear.rotation.z = sx < 0 ? 0.24 : -0.24;
    const inner = toonMesh(new THREE.ConeGeometry(0.065, 0.38, 5), 0x1e2c44, 1.0);
    inner.position.set(sx, 2.05, 0.06);
    inner.rotation.z = sx < 0 ? 0.24 : -0.24;
    g.add(ear, inner);
  }

  const goggle = glowMesh(new THREE.TorusGeometry(0.115, 0.032, 8, 16), 0x45ebff);
  goggle.position.set(0.12, 1.88, 0.27);
  const goggle2 = glowMesh(new THREE.TorusGeometry(0.115, 0.032, 8, 16), 0x45ebff);
  goggle2.position.set(-0.12, 1.88, 0.27);
  g.add(goggle, goggle2);

  // Thunderbolt scarf/tail
  const tail = buildFlowingCape(0xffe03c, 5, 0.28, 0.16, 0x45ebff);
  tail.position.set(-0.22, 0.72, -0.08);
  g.add(tail);
  g.userData.cape = tail;
  addContactShadow(g, 0.65);
  return g;
}

// ============================================================================
// 6. ガルム (GARM) — 虚空の重装将軍
// ============================================================================
export function createGarm() {
  const g = new THREE.Group();

  // Massive Armored Legs
  for (const sx of [-0.46, 0.46]) {
    const leg = toonMesh(new THREE.BoxGeometry(0.54, 0.90, 0.60), 0x35124c, 1.04);
    leg.position.set(sx, 0.48, 0);
    const foot = toonMesh(new THREE.BoxGeometry(0.58, 0.24, 0.76), 0x220a33, 1.04);
    foot.position.set(sx, 0.12, 0.12);
    g.add(leg, foot);
  }

  // Towering Plate Torso + Glowing Void Rune Core
  const torso = toonMesh(new THREE.BoxGeometry(1.66, 1.62, 1.08), 0x451a60, 1.04, 0x240836, 0.35);
  torso.position.y = 1.66;
  const chestCore = glowMesh(new THREE.OctahedronGeometry(0.32, 0), 0xd85cff, 0.92, true);
  chestCore.position.set(0, 1.72, 0.56);
  const coreRing = glowMesh(new THREE.TorusGeometry(0.42, 0.045, 8, 22), 0xff45d6, 0.80, true);
  coreRing.position.set(0, 1.72, 0.56);
  g.add(torso, chestCore, coreRing);

  // Massive Jagged Pauldrons + Spikes
  for (const sx of [-1, 1]) {
    const s = toonMesh(new THREE.SphereGeometry(0.52, 14, 12), 0x5c2280, 1.04);
    s.position.set(sx * 1.04, 2.18, 0);
    const sp = toonMesh(new THREE.ConeGeometry(0.16, 0.68, 5), 0xdc8fff, 1.03, 0xa838ff, 0.35);
    sp.position.set(sx * 1.32, 2.60, 0);
    sp.rotation.z = sx * -0.52;
    const arm = toonMesh(new THREE.BoxGeometry(0.46, 1.05, 0.48), 0x3b1454, 1.03);
    arm.position.set(sx * 1.12, 1.44, 0.14);
    g.add(s, sp, arm);
  }

  // Horned Demon-Knight Head + Burning Visor
  const head = toonMesh(new THREE.SphereGeometry(0.54, 18, 14), 0x321048);
  head.position.y = 2.82;
  for (const sx of [-0.38, 0.38]) {
    const horn = toonMesh(new THREE.ConeGeometry(0.19, 1.05, 6), 0xdc8fff, 1.03, 0xa838ff, 0.42);
    horn.position.set(sx, 3.44, 0);
    horn.rotation.z = sx < 0 ? 0.36 : -0.36;
    g.add(horn);
  }
  const eye = glowMesh(new THREE.BoxGeometry(0.50, 0.12, 0.10), 0xffe8ff);
  eye.position.set(0, 2.84, 0.52);
  g.add(head, eye);

  // Heavy tattered cape
  const cape = buildFlowingCape(0x280d3d, 5, 0.40, 0.92, 0xaa44ff);
  cape.position.set(-0.55, 2.25, -0.45);
  g.add(cape);
  g.userData.cape = cape;
  addContactShadow(g, 1.18);
  return g;
}

// ============================================================================
// 7. ヌル (NULL) — 虚空の使者（ラスボス）
// ============================================================================
export function createNull() {
  const g = new THREE.Group();

  // Multi-tiered Imperial Void Robe + Glowing Hem Trim
  const robe = toonMesh(new THREE.ConeGeometry(1.18, 3.05, 10), 0x1a0729, 1.04, 0x4f127a, 0.38);
  robe.position.y = 1.65;
  const innerMantle = toonMesh(new THREE.ConeGeometry(0.86, 1.65, 8), 0x2d0d47, 1.03, 0x7b1fa2, 0.45);
  innerMantle.position.y = 2.35;
  const hemRing = glowMesh(new THREE.TorusGeometry(1.16, 0.055, 8, 32), 0xe86cff, 0.85, true);
  hemRing.rotation.x = Math.PI * 0.5;
  hemRing.position.y = 0.22;
  g.add(robe, innerMantle, hemRing);

  // Exposed pulsing Void Singularity Core inside chest
  const core = glowMesh(new THREE.SphereGeometry(0.28, 16, 14), 0x0b0214);
  core.position.set(0, 2.42, 0.52);
  const coreHalo = glowMesh(new THREE.TorusGeometry(0.38, 0.045, 8, 28), 0xff85ff, 0.95, true);
  coreHalo.position.set(0, 2.42, 0.52);
  g.add(core, coreHalo);

  // Alabaster Porcelain Mask + Glowing Eye Slits + Floating Crown Halo
  const mask = toonMesh(new THREE.SphereGeometry(0.50, 20, 16), 0xf6e2ff, 1.04, 0xe8a8ff, 0.55);
  mask.scale.set(0.82, 1.22, 0.85);
  mask.position.y = 3.38;
  g.add(mask);
  for (const sx of [-0.15, 0.15]) {
    const slit = glowMesh(new THREE.BoxGeometry(0.065, 0.24, 0.08), 0x62e8ff);
    slit.position.set(sx, 3.42, 0.40);
    slit.rotation.z = sx * -0.4;
    g.add(slit);
  }
  const halo1 = glowMesh(new THREE.TorusGeometry(0.95, 0.036, 8, 42), 0xffe0ff, 0.85, true);
  halo1.position.set(0, 3.42, -0.22);
  const halo2 = glowMesh(new THREE.TorusGeometry(1.26, 0.025, 8, 48), 0x62e8ff, 0.65, true);
  halo2.position.set(0, 3.42, -0.28);
  g.add(halo1, halo2);

  // 12-Blade Layered Luminous Angel-Void Wings
  const wings = new THREE.Group();
  wings.position.y = 2.45;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const ang = -0.55 + k * 0.24;
      const len = 3.1 - k * 0.24;
      const blade = glowMesh(new THREE.ConeGeometry(0.13, len, 4), k % 2 === 0 ? 0xffe6ff : 0x7ef0ff, 0.92, true);
      blade.position.set(side * (1.28 + Math.cos(ang) * 0.78), Math.sin(ang) * 1.05, -0.40);
      blade.rotation.z = side * (-Math.PI * 0.5 + ang);
      wings.add(blade);
    }
  }
  g.add(wings);
  g.userData.wings = wings;
  addContactShadow(g, 1.25);
  return g;
}

// ============================================================================
// 8. 虚空の雑兵 (VOIDLING)
// ============================================================================
export function createVoidling() {
  const g = new THREE.Group();
  const body = toonMesh(new THREE.IcosahedronGeometry(0.38, 1), 0x3b1154, 1.05, 0x7b1fa2, 0.45);
  g.add(body);
  const eye = glowMesh(new THREE.SphereGeometry(0.13, 10, 10), 0xffffff);
  eye.position.set(0, 0, 0.32);
  const pupil = glowMesh(new THREE.SphereGeometry(0.065, 10, 10), 0xc028ff);
  pupil.position.set(0, 0, 0.41);
  g.add(eye, pupil);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = toonMesh(new THREE.ConeGeometry(0.08, 0.36, 4), 0xd85cff, 1.03, 0xa828ff, 0.5);
    sp.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0);
    sp.rotation.z = a - Math.PI * 0.5;
    g.add(sp);
  }
  const ring = glowMesh(new THREE.TorusGeometry(0.54, 0.025, 6, 20), 0xe664ff, 0.55, true);
  g.add(ring);
  return g;
}
