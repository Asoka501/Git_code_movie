/**
 * Subspace Emissary (スマブラX 亜空の使者) Tribute — Sculpted PBR 3D Character Builders (v6)
 * ZERO boxy BoxGeometry torsos, ZERO sharp traffic-cone dresses, ZERO flat cel outlines!
 * Built with:
 * - Smooth revolved LatheGeometry anatomy, hourglass armor, curved satin gowns, boots & helmets
 * - Swept organic TubeGeometry hair strands, demon horns & plumes
 * - Beveled ExtrudeGeometry double-edged greatsword blade & crests
 * - Rich PBR MeshPhysicalMaterial / MeshStandardMaterial (brushed steel, satin cloth, clearcoat gems)
 * - Continuous vertex-animated cloth ribbons (PlaneGeometry) & grounded radial contact shadows
 */
import * as THREE from 'three';

function pbr(colorHex, { metalness = 0.08, roughness = 0.45, emissive = 0x000000, emissiveIntensity = 0, clearcoat = 0.0, clearcoatRoughness = 0.2, side = THREE.FrontSide } = {}) {
  if (clearcoat > 0) {
    return new THREE.MeshPhysicalMaterial({
      color: colorHex, metalness, roughness, emissive, emissiveIntensity,
      clearcoat, clearcoatRoughness, side,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: colorHex, metalness, roughness, emissive, emissiveIntensity, side,
  });
}

function makeMesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.userData.baseColor = mat.color ? mat.color.clone() : new THREE.Color(0xffffff);
  m.userData.baseEmissiveInt = mat.emissiveIntensity || 0;
  return m;
}

function glowMesh(geo, colorHex, opacity = 1.0, additive = false) {
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: opacity < 1.0 || additive,
    opacity,
    side: additive ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: !additive && opacity >= 0.99,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
}

/** Build a smooth LatheGeometry from an array of [radius, y] control points. */
function latheFrom(points, segs = 28) {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(vecs, segs);
  geo.computeVertexNormals();
  return geo;
}

/** Build a curved tapered tube strand (for hair spikes, horns, plumes). */
function curvedStrand(pts, radius = 0.08, mat) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, 14, radius, 8, false);
  // Taper tip smoothly toward end
  const pos = geo.attributes.position;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const center = curve.getPointAt(t);
    const scale = 1.0 - t * 0.86;
    for (let j = 0; j <= 8; j++) {
      const idx = i * 9 + j;
      if (idx < pos.count) {
        pos.setXYZ(
          idx,
          center.x + (pos.getX(idx) - center.x) * scale,
          center.y + (pos.getY(idx) - center.y) * scale,
          center.z + (pos.getZ(idx) - center.z) * scale,
        );
      }
    }
  }
  geo.computeVertexNormals();
  return makeMesh(geo, mat);
}

/** Recursively blend every material inside a character group toward stone statue grey. */
export function setCharacterStone(group, amount) {
  const s = Math.max(0, Math.min(1, amount));
  const stoneCol = new THREE.Color(0x88869a);
  group.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.userData.baseColor && (obj.material.isMeshStandardMaterial || obj.material.isMeshPhysicalMaterial)) {
      obj.material.color.copy(obj.userData.baseColor).lerp(stoneCol, s);
      obj.material.emissiveIntensity = (obj.userData.baseEmissiveInt || 0) * (1 - s);
      obj.material.roughness = THREE.MathUtils.lerp(0.35, 0.92, s);
    }
  });
}

// Soft radial-gradient grounded contact shadow texture
let _contactShadowTex = null;
function getContactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(5, 2, 14, 0.78)');
  g.addColorStop(0.55, 'rgba(5, 2, 14, 0.36)');
  g.addColorStop(1.0, 'rgba(5, 2, 14, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _contactShadowTex = new THREE.CanvasTexture(cv);
  return _contactShadowTex;
}

function addContactShadow(group, radius = 0.85) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI * 0.5);
  const shadow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.95,
  }));
  shadow.position.y = 0.025;
  group.add(shadow);
  group.userData.contactShadow = shadow;
}

// Continuous subdivided vertex-animated cloth ribbon (zero disconnected floating boxes!)
function buildFlowingCape(colorHex, segments = 6, segLen = 0.30, width = 0.44, trimColor = null) {
  const root = new THREE.Group();
  const totalLen = Math.max(1.25, segments * segLen);
  const geo = new THREE.PlaneGeometry(totalLen, width, 18, 6);
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(-totalLen * 0.5 + 0.12, 0, 0);

  const pos = geo.attributes.position;
  const rest = new Float32Array(pos.array.length);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = Math.max(0, Math.min(1, (0.12 - x) / totalLen));
    const z = pos.getZ(i) * (0.76 + u * 0.48);
    const y = -u * u * (totalLen * 0.46);
    pos.setY(i, y);
    pos.setZ(i, z);
    rest[i * 3] = x;
    rest[i * 3 + 1] = y;
    rest[i * 3 + 2] = z;
  }
  geo.computeVertexNormals();

  let map = null;
  if (trimColor !== null) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#' + new THREE.Color(colorHex).getHexString();
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#' + new THREE.Color(trimColor).getHexString();
    ctx.fillRect(0, 0, 28, 64);
    ctx.fillRect(0, 0, 256, 5);
    ctx.fillRect(0, 59, 256, 5);
    map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
  }

  const mat = pbr(map ? 0xffffff : colorHex, { metalness: 0.12, roughness: 0.62, side: THREE.DoubleSide });
  if (map) mat.map = map;
  const mesh = makeMesh(geo, mat);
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
  const amp = 0.22 * (1 - stone * 0.94);
  for (let i = 0; i < pos.count; i++) {
    const rx = rest[i * 3], ry = rest[i * 3 + 1], rz = rest[i * 3 + 2];
    const u = Math.max(0, Math.min(1, (0.12 - rx) / totalLen));
    const wave = Math.sin(t * 7.6 - u * 5.0 + rz * 2.2) * amp * (u * 1.15);
    const flutter = Math.cos(t * 11.2 - u * 7.2) * amp * 0.22 * u * u;
    pos.setY(i, ry + wave + flutter);
    pos.setZ(i, rz + Math.sin(t * 4.4 - u * 3.0) * 0.05 * u * (1 - stone * 0.9));
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

function addGlossyEyes(parent, { y = 1.72, z = 0.28, sep = 0.11, scale = 1.0, irisColor = 0xff6b22, browTilt = 0.0 } = {}) {
  const grp = new THREE.Group();
  for (const side of [-1, 1]) {
    const x = side * sep;
    const sclera = makeMesh(new THREE.SphereGeometry(0.062 * scale, 12, 10), pbr(0xfefaff, { roughness: 0.15, clearcoat: 1.0 }));
    sclera.scale.set(1.0, 1.18, 0.45);
    sclera.position.set(x, y, z);
    const iris = makeMesh(new THREE.SphereGeometry(0.044 * scale, 12, 10), pbr(irisColor, { roughness: 0.1, clearcoat: 1.0, emissive: irisColor, emissiveIntensity: 0.28 }));
    iris.scale.set(0.95, 1.18, 0.50);
    iris.position.set(x, y - 0.004 * scale, z + 0.020 * scale);
    const pupil = glowMesh(new THREE.SphereGeometry(0.022 * scale, 8, 8), 0x100818);
    pupil.position.set(x, y - 0.004 * scale, z + 0.035 * scale);
    const gl = glowMesh(new THREE.SphereGeometry(0.014 * scale, 6, 6), 0xffffff);
    gl.position.set(x + side * 0.014 * scale, y + 0.020 * scale, z + 0.044 * scale);
    const brow = makeMesh(new THREE.CapsuleGeometry(0.012 * scale, 0.09 * scale, 4, 6), pbr(0x28141c, { roughness: 0.6 }));
    brow.position.set(x, y + 0.095 * scale, z + 0.024 * scale);
    brow.rotation.z = Math.PI * 0.5 + side * browTilt;
    grp.add(sclera, iris, pupil, gl, brow);
  }
  parent.add(grp);
}

// ============================================================================
// 1. ヒノ (HINO) — Sculpted Athletic Martial Artist
// ============================================================================
export function createHino() {
  const g = new THREE.Group();
  const navy = pbr(0x1f2f60, { roughness: 0.55, metalness: 0.08 });
  const armor = pbr(0x2a1622, { roughness: 0.34, metalness: 0.65 });
  const flame = pbr(0xff5e14, { roughness: 0.32, emissive: 0xff3b00, emissiveIntensity: 0.28 });
  const gold = pbr(0xffc940, { roughness: 0.24, metalness: 0.85 });
  const skin = pbr(0xf5c8a8, { roughness: 0.52 });

  // Sculpted boots & athletic legs (LatheGeometry)
  const legGeo = latheFrom([[0.11, 0], [0.135, 0.14], [0.115, 0.36], [0.145, 0.68], [0.11, 0.78]], 18);
  for (const sx of [-0.17, 0.17]) {
    const leg = makeMesh(legGeo, navy);
    leg.position.set(sx, 0.04, 0);
    const boot = makeMesh(latheFrom([[0.13, 0], [0.145, 0.18], [0.128, 0.34]], 18), armor);
    boot.position.set(sx, 0.02, 0.02);
    const cuff = makeMesh(new THREE.TorusGeometry(0.13, 0.028, 8, 20), gold);
    cuff.rotation.x = Math.PI * 0.5;
    cuff.position.set(sx, 0.36, 0.02);
    g.add(leg, boot, cuff);
  }

  // Sculpted flared hakama skirt + athletic hourglass torso
  const skirt = makeMesh(latheFrom([[0.42, 0.48], [0.39, 0.64], [0.27, 0.82]], 24), navy);
  const torso = makeMesh(latheFrom([[0.26, 0.82], [0.31, 1.05], [0.36, 1.32], [0.24, 1.48], [0.12, 1.54]], 24), navy);
  const trim = makeMesh(new THREE.TorusGeometry(0.41, 0.028, 8, 32), flame);
  trim.rotation.x = Math.PI * 0.5;
  trim.position.y = 0.50;
  const belt = makeMesh(new THREE.TorusGeometry(0.285, 0.055, 10, 28), gold);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.y = 0.84;
  g.add(skirt, torso, trim, belt);

  // Curved shoulder guards & sculpted arms
  for (const sx of [-1, 1]) {
    const pad = makeMesh(new THREE.SphereGeometry(0.18, 16, 12), flame);
    pad.scale.set(1.15, 0.78, 1.05);
    pad.position.set(sx * 0.38, 1.38, 0);
    const arm = makeMesh(new THREE.CapsuleGeometry(0.10, 0.44, 8, 12), skin);
    arm.position.set(sx * 0.48, 1.14, 0.06);
    arm.rotation.z = sx < 0 ? 0.36 : -0.95;
    g.add(pad, arm);
  }

  // Smooth sculpted head + curved headband + organic swept flame hair (TubeGeometry!)
  const head = makeMesh(new THREE.SphereGeometry(0.30, 28, 22), skin);
  head.scale.set(0.95, 1.05, 0.98);
  head.position.y = 1.78;
  g.add(head);
  addGlossyEyes(g, { y: 1.77, z: 0.27, sep: 0.11, scale: 1.02, irisColor: 0xff5500, browTilt: 0.22 });

  const band = makeMesh(new THREE.TorusGeometry(0.295, 0.036, 10, 32), flame);
  band.rotation.x = Math.PI * 0.5;
  band.position.y = 1.94;
  g.add(band);

  // Swept curved flame hair strands (NO straight ice-cream cones!)
  [
    [[0, 2.02, 0.02], [0, 2.38, -0.06], [0, 2.66, -0.26]],
    [[-0.16, 1.98, 0.0], [-0.30, 2.32, -0.08], [-0.46, 2.52, -0.28]],
    [[0.16, 1.98, 0.0], [0.30, 2.32, -0.08], [0.46, 2.52, -0.28]],
    [[-0.24, 1.90, -0.08], [-0.44, 2.12, -0.22], [-0.54, 2.24, -0.44]],
    [[0.24, 1.90, -0.08], [0.44, 2.12, -0.22], [0.54, 2.24, -0.44]],
  ].forEach((pts) => g.add(curvedStrand(pts, 0.12, flame)));

  const scarf = buildFlowingCape(0xff5e14, 6, 0.30, 0.34, 0xffd044);
  scarf.position.set(-0.18, 1.48, -0.14);
  g.add(scarf);
  g.userData.cape = scarf;

  // Blazing multi-layer flame fist
  const fist = new THREE.Group();
  fist.position.set(0.76, 1.24, 0.22);
  fist.add(
    glowMesh(new THREE.SphereGeometry(0.20, 16, 14), 0xfff3a8),
    glowMesh(new THREE.SphereGeometry(0.34, 16, 14), 0xff5500, 0.44, true),
    glowMesh(new THREE.TorusGeometry(0.38, 0.038, 8, 28), 0xffb32b, 0.85, true),
  );
  g.add(fist);
  g.userData.weapon = fist;
  addContactShadow(g, 0.78);
  return g;
}

// ============================================================================
// 2. ポフ (POFU) — Glossy Plush Star Fairy (Kirby homage)
// ============================================================================
export function createPofu() {
  const g = new THREE.Group();
  const plush = pbr(0xc298ff, { roughness: 0.38, clearcoat: 0.45, emissive: 0x4b1d85, emissiveIntensity: 0.18 });
  const earMat = pbr(0xa876f5, { roughness: 0.42 });
  const gold = pbr(0xffe066, { metalness: 0.88, roughness: 0.20, emissive: 0xffa800, emissiveIntensity: 0.25 });

  // Soft glossy feet
  for (const sx of [-0.20, 0.20]) {
    const f = makeMesh(new THREE.SphereGeometry(0.15, 16, 14), earMat);
    f.scale.set(1.0, 0.68, 1.35);
    f.position.set(sx, 0.48, 0.08);
    g.add(f);
  }
  const body = makeMesh(new THREE.SphereGeometry(0.56, 32, 24), plush);
  body.position.y = 1.02;
  const belly = makeMesh(new THREE.SphereGeometry(0.39, 24, 18), pbr(0xf8f0ff, { roughness: 0.45 }));
  belly.scale.set(0.92, 0.88, 0.44);
  belly.position.set(0, 0.90, 0.38);
  g.add(body, belly);

  // Curved floppy fairy ears (LatheGeometry)
  const earGeo = latheFrom([[0.04, 0], [0.16, 0.12], [0.14, 0.32], [0.06, 0.52], [0.01, 0.58]], 18);
  for (const sx of [-1, 1]) {
    const e = makeMesh(earGeo, earMat);
    e.position.set(sx * 0.34, 1.36, -0.02);
    e.rotation.z = sx * -0.34;
    g.add(e);
  }

  // Glossy floating golden crown
  const crown = new THREE.Group();
  crown.position.set(0, 1.66, 0.05);
  crown.add(makeMesh(new THREE.TorusGeometry(0.15, 0.036, 10, 24), gold));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = makeMesh(new THREE.OctahedronGeometry(0.055, 0), gold);
    sp.scale.set(0.7, 1.8, 0.7);
    sp.position.set(Math.cos(a) * 0.14, 0.09, Math.sin(a) * 0.14);
    crown.add(sp);
  }
  g.add(crown);

  addGlossyEyes(g, { y: 1.12, z: 0.48, sep: 0.18, scale: 1.25, irisColor: 0x7c3aed, browTilt: -0.05 });

  // Translucent iridescent fairy wings
  const wings = new THREE.Group();
  wings.position.set(0, 1.10, -0.44);
  for (const sx of [-1, 1]) {
    const u = glowMesh(new THREE.SphereGeometry(0.38, 16, 12), 0x80ecff, 0.46, true);
    u.scale.set(1.3, 0.72, 0.10);
    u.position.set(sx * 0.48, 0.24, -0.05);
    u.rotation.z = sx * 0.42;
    const l = glowMesh(new THREE.SphereGeometry(0.25, 14, 10), 0xffaef2, 0.40, true);
    l.scale.set(1.08, 0.62, 0.10);
    l.position.set(sx * 0.35, -0.14, -0.08);
    l.rotation.z = sx * -0.28;
    wings.add(u, l);
  }
  g.add(wings);
  g.userData.wings = wings;

  const wand = new THREE.Group();
  wand.position.set(0.56, 0.94, 0.14);
  const shaft = makeMesh(new THREE.CylinderGeometry(0.032, 0.026, 1.0, 12), gold);
  shaft.position.y = 0.36;
  shaft.rotation.z = -0.5;
  const star = new THREE.Group();
  star.position.set(0.28, 0.78, 0);
  star.add(
    glowMesh(new THREE.OctahedronGeometry(0.22, 0), 0xfff580),
    glowMesh(new THREE.TorusGeometry(0.31, 0.028, 8, 26), 0x80f0ff, 0.85, true),
  );
  wand.add(shaft, star);
  g.add(wand);
  g.userData.weapon = star;
  addContactShadow(g, 0.62);
  return g;
}

// ============================================================================
// 3. ルナ (LUNA) — Graceful Satin Gown Priestess (Peach / Zelda homage)
// ============================================================================
export function createLuna() {
  const g = new THREE.Group();
  const royalBlue = pbr(0x283e98, { roughness: 0.42, metalness: 0.18 });
  const silverSilk = pbr(0xe4ecff, { roughness: 0.38, metalness: 0.25 });
  const gold = pbr(0xf6d575, { metalness: 0.88, roughness: 0.22 });
  const skin = pbr(0xfbe0d2, { roughness: 0.50 });

  // Graceful bell-curved satin gown (NOT a sharp traffic cone!)
  const gown = makeMesh(latheFrom([
    [0.62, 0.02], [0.56, 0.24], [0.44, 0.56], [0.28, 0.92], [0.22, 1.08], [0.29, 1.32], [0.24, 1.48], [0.10, 1.54],
  ], 32), royalBlue);
  const hem = makeMesh(new THREE.TorusGeometry(0.61, 0.032, 10, 36), gold);
  hem.rotation.x = Math.PI * 0.5;
  hem.position.y = 0.04;
  const bodice = makeMesh(latheFrom([[0.22, 1.06], [0.30, 1.28], [0.38, 1.44], [0.20, 1.52]], 24), silverSilk);
  const brooch = makeMesh(new THREE.OctahedronGeometry(0.085, 0), pbr(0x70e8ff, { clearcoat: 1.0, roughness: 0.08, emissive: 0x22aaff, emissiveIntensity: 0.45 }));
  brooch.position.set(0, 1.38, 0.31);
  g.add(gown, hem, bodice, brooch);

  // Flowing curved sleeves
  for (const sx of [-1, 1]) {
    const sl = makeMesh(latheFrom([[0.16, 0], [0.12, 0.28], [0.09, 0.48]], 16), silverSilk);
    sl.position.set(sx * 0.40, 1.08, 0.06);
    sl.rotation.z = sx * -0.45;
    g.add(sl);
  }

  // Head + curved silver hair locks + delicate crescent tiara (NO traffic-cone hat!)
  const head = makeMesh(new THREE.SphereGeometry(0.285, 28, 22), skin);
  head.scale.set(0.94, 1.04, 0.96);
  head.position.y = 1.72;
  g.add(head);
  addGlossyEyes(g, { y: 1.71, z: 0.255, sep: 0.105, scale: 0.98, irisColor: 0x2563eb, browTilt: -0.04 });

  // Flowing curved silver hair sweeping gracefully down shoulders
  for (const sx of [-1, 1]) {
    g.add(curvedStrand([[sx * 0.18, 1.92, 0.04], [sx * 0.28, 1.66, 0.10], [sx * 0.34, 1.32, 0.02]], 0.09, silverSilk));
    g.add(curvedStrand([[sx * 0.12, 1.98, -0.08], [sx * 0.24, 1.68, -0.22], [sx * 0.30, 1.24, -0.28]], 0.11, silverSilk));
  }
  const tiara = makeMesh(new THREE.TorusGeometry(0.22, 0.026, 8, 24, Math.PI * 1.15), gold);
  tiara.position.set(0, 1.96, 0.10);
  tiara.rotation.set(0.45, 0, Math.PI * -0.08);
  const halo = glowMesh(new THREE.TorusGeometry(0.56, 0.024, 8, 40), 0xa8d8ff, 0.78, true);
  halo.position.set(0, 1.88, -0.24);
  g.add(tiara, halo);

  const veil = buildFlowingCape(0x88bcff, 6, 0.30, 0.40, 0xf6d575);
  veil.position.set(-0.20, 1.54, -0.14);
  g.add(veil);
  g.userData.cape = veil;

  // Ornate crescent moon staff
  const staff = makeMesh(new THREE.CylinderGeometry(0.036, 0.030, 2.15, 14), gold);
  staff.position.set(0.56, 1.08, 0.10);
  const crescent = glowMesh(new THREE.TorusGeometry(0.27, 0.046, 12, 28, Math.PI * 1.45), 0xffe87d);
  crescent.position.set(0.56, 2.26, 0.10);
  crescent.rotation.z = 0.52;
  const orb = glowMesh(new THREE.SphereGeometry(0.11, 16, 14), 0x99f2ff, 0.95, true);
  orb.position.set(0.56, 2.26, 0.10);
  g.add(staff, crescent, orb);
  g.userData.weapon = crescent;
  addContactShadow(g, 0.78);
  return g;
}

// ============================================================================
// 4. ガルド (GALD) — Sculpted Brushed-Steel Knight (Ike / Meta Knight homage)
// ============================================================================
export function createGald() {
  const g = new THREE.Group();
  const steel = pbr(0x8e9bb8, { metalness: 0.82, roughness: 0.28 });
  const darkSteel = pbr(0x454f68, { metalness: 0.78, roughness: 0.34 });
  const gold = pbr(0xf6c959, { metalness: 0.90, roughness: 0.20 });
  const crimson = pbr(0xc92a3e, { roughness: 0.52, metalness: 0.15 });

  // Sculpted armored greaves & sabatons (LatheGeometry — NO boxy legs!)
  const legGeo = latheFrom([[0.16, 0], [0.19, 0.22], [0.15, 0.44], [0.19, 0.70], [0.16, 0.84]], 20);
  for (const sx of [-0.22, 0.22]) {
    const leg = makeMesh(legGeo, darkSteel);
    leg.position.set(sx, 0.04, 0);
    const knee = makeMesh(new THREE.SphereGeometry(0.125, 14, 10), steel);
    knee.position.set(sx, 0.56, 0.14);
    g.add(leg, knee);
  }

  // Sculpted hourglass curved breastplate (ZERO boxy rectangle!)
  const torso = makeMesh(latheFrom([
    [0.34, 0.68], [0.30, 0.90], [0.44, 1.24], [0.48, 1.44], [0.32, 1.56], [0.16, 1.62],
  ], 28), steel);
  const gorget = makeMesh(new THREE.TorusGeometry(0.28, 0.048, 10, 28), gold);
  gorget.rotation.x = Math.PI * 0.5;
  gorget.position.y = 1.56;
  const waistRing = makeMesh(new THREE.TorusGeometry(0.32, 0.052, 10, 28), darkSteel);
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = 0.86;
  const emblem = makeMesh(new THREE.OctahedronGeometry(0.13, 0), pbr(0xe83b4a, { clearcoat: 1.0, roughness: 0.1, emissive: 0xff2233, emissiveIntensity: 0.35 }));
  emblem.scale.set(0.75, 1.35, 0.40);
  emblem.position.set(0, 1.28, 0.42);
  g.add(torso, gorget, waistRing, emblem);

  // Layered spherical-curved articulated pauldrons
  for (const sx of [-1, 1]) {
    const p1 = makeMesh(new THREE.SphereGeometry(0.30, 20, 14), steel);
    p1.scale.set(1.18, 0.86, 1.05);
    p1.position.set(sx * 0.56, 1.48, 0);
    const trim = makeMesh(new THREE.TorusGeometry(0.28, 0.036, 8, 24), gold);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.set(sx * 0.56, 1.42, 0);
    const arm = makeMesh(new THREE.CapsuleGeometry(0.12, 0.42, 8, 12), darkSteel);
    arm.position.set(sx * 0.64, 1.12, 0.08);
    arm.rotation.z = sx < 0 ? 0.25 : -0.38;
    g.add(p1, trim, arm);
  }

  // Sculpted curved knight helm + glowing recessed visor + sweeping crimson plume
  const helm = makeMesh(latheFrom([
    [0.26, 1.62], [0.33, 1.84], [0.34, 2.02], [0.24, 2.22], [0.06, 2.30],
  ], 24), steel);
  const visorSlit = glowMesh(new THREE.BoxGeometry(0.30, 0.065, 0.08), 0xffe45e);
  visorSlit.position.set(0, 1.94, 0.31);
  g.add(helm, visorSlit);
  g.add(curvedStrand([[0, 2.28, -0.02], [0, 2.58, -0.26], [0, 2.36, -0.68]], 0.12, crimson));
  for (const sx of [-1, 1]) {
    g.add(curvedStrand([[sx * 0.22, 2.10, -0.04], [sx * 0.44, 2.34, -0.14], [sx * 0.54, 2.66, -0.26]], 0.085, gold));
  }

  const cape = buildFlowingCape(0xc92a3e, 6, 0.36, 0.62, 0xf6c959);
  cape.position.set(-0.26, 1.50, -0.24);
  g.add(cape);
  g.userData.cape = cape;

  // Sculpted beveled double-edged Greatsword (ExtrudeGeometry!)
  const sword = new THREE.Group();
  sword.position.set(0.84, 1.48, 0.22);
  sword.rotation.z = -0.24;
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.11, -0.35);
  bladeShape.lineTo(0.11, -0.35);
  bladeShape.lineTo(0.085, 1.75);
  bladeShape.lineTo(0, 2.25);
  bladeShape.lineTo(-0.085, 1.75);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  bladeGeo.center();
  const blade = makeMesh(bladeGeo, pbr(0xdce8ff, { metalness: 0.92, roughness: 0.16, emissive: 0x3b82f6, emissiveIntensity: 0.22 }));
  blade.position.y = 0.88;
  const guard = makeMesh(new THREE.BoxGeometry(0.68, 0.12, 0.16), gold);
  guard.position.y = -0.36;
  const hilt = makeMesh(new THREE.CylinderGeometry(0.048, 0.044, 0.44, 12), crimson);
  hilt.position.y = -0.62;
  const pommel = makeMesh(new THREE.OctahedronGeometry(0.095, 0), gold);
  pommel.position.y = -0.88;
  sword.add(blade, guard, hilt, pommel);
  g.add(sword);
  g.userData.weapon = sword;
  addContactShadow(g, 0.92);
  return g;
}

// ============================================================================
// 5. ライカ (RAIKA) — Sleek High-Speed Thunder Fighter
// ============================================================================
export function createRaika() {
  const g = new THREE.Group();
  const suit = pbr(0x1680c4, { metalness: 0.45, roughness: 0.34 });
  const dark = pbr(0x102844, { metalness: 0.35, roughness: 0.45 });
  const yellow = pbr(0xffe03c, { metalness: 0.65, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.22 });
  const skin = pbr(0xfadcb8, { roughness: 0.50 });

  const legGeo = latheFrom([[0.10, 0], [0.12, 0.20], [0.10, 0.42], [0.13, 0.72]], 16);
  for (const sx of [-0.16, 0.16]) {
    const leg = makeMesh(legGeo, dark);
    leg.position.set(sx, 0.04, 0);
    g.add(leg);
  }
  const torso = makeMesh(latheFrom([[0.22, 0.74], [0.26, 1.02], [0.32, 1.32], [0.20, 1.48], [0.11, 1.54]], 22), suit);
  g.add(torso);
  for (const sx of [-1, 1]) {
    const arm = makeMesh(new THREE.CapsuleGeometry(0.088, 0.40, 6, 10), suit);
    arm.position.set(sx * 0.40, 1.14, 0.06);
    arm.rotation.z = sx * -0.42;
    const spark = glowMesh(new THREE.OctahedronGeometry(0.14, 0), 0x70f8ff, 0.88, true);
    spark.position.set(sx * 0.54, 0.92, 0.14);
    g.add(arm, spark);
  }
  const head = makeMesh(new THREE.SphereGeometry(0.285, 24, 18), skin);
  head.position.y = 1.72;
  g.add(head);
  addGlossyEyes(g, { y: 1.70, z: 0.26, sep: 0.105, scale: 1.02, irisColor: 0x06b6d4, browTilt: 0.16 });
  for (const sx of [-1, 1]) {
    g.add(curvedStrand([[sx * 0.18, 1.94, 0], [sx * 0.30, 2.26, -0.06], [sx * 0.36, 2.50, -0.18]], 0.10, yellow));
  }
  const tail = buildFlowingCape(0xffe03c, 5, 0.28, 0.22, 0x45ebff);
  tail.position.set(-0.20, 0.78, -0.10);
  g.add(tail);
  g.userData.cape = tail;
  addContactShadow(g, 0.68);
  return g;
}

// ============================================================================
// 6. ガルム (GARM) — Heavy Obsidian Void General
// ============================================================================
export function createGarm() {
  const g = new THREE.Group();
  const obsidian = pbr(0x3a1454, { metalness: 0.72, roughness: 0.32, emissive: 0x240836, emissiveIntensity: 0.32 });
  const violetGlow = pbr(0xdc8fff, { metalness: 0.4, roughness: 0.2, emissive: 0xa838ff, emissiveIntensity: 0.45 });

  for (const sx of [-0.42, 0.42]) {
    const leg = makeMesh(latheFrom([[0.28, 0], [0.34, 0.38], [0.28, 0.72], [0.32, 0.98]], 20), obsidian);
    leg.position.set(sx, 0.04, 0);
    g.add(leg);
  }
  const torso = makeMesh(latheFrom([[0.58, 0.96], [0.54, 1.32], [0.84, 1.88], [0.92, 2.18], [0.56, 2.38]], 24), obsidian);
  const core = glowMesh(new THREE.OctahedronGeometry(0.32, 0), 0xe060ff, 0.92, true);
  core.position.set(0, 1.76, 0.68);
  g.add(torso, core);
  for (const sx of [-1, 1]) {
    const p = makeMesh(new THREE.SphereGeometry(0.50, 20, 14), obsidian);
    p.position.set(sx * 0.98, 2.22, 0);
    g.add(p, curvedStrand([[sx * 0.32, 2.98, 0], [sx * 0.68, 3.38, -0.10], [sx * 0.88, 3.74, -0.28]], 0.16, violetGlow));
  }
  const head = makeMesh(new THREE.SphereGeometry(0.50, 22, 18), obsidian);
  head.position.y = 2.82;
  const eye = glowMesh(new THREE.BoxGeometry(0.46, 0.10, 0.08), 0xffe8ff);
  eye.position.set(0, 2.84, 0.48);
  g.add(head, eye);
  const cape = buildFlowingCape(0x280d3d, 5, 0.42, 0.96, 0xaa44ff);
  cape.position.set(-0.48, 2.28, -0.52);
  g.add(cape);
  g.userData.cape = cape;
  addContactShadow(g, 1.25);
  return g;
}

// ============================================================================
// 7. ヌル (NULL) — Subspace Emissary Tabuu Homage!
// ============================================================================
export function createNull() {
  const g = new THREE.Group();
  const voidRobe = pbr(0x1b072b, { metalness: 0.62, roughness: 0.28, emissive: 0x4a1278, emissiveIntensity: 0.35 });
  const maskMat = pbr(0xf6e6ff, { clearcoat: 1.0, roughness: 0.12, metalness: 0.15, emissive: 0xd8a8ff, emissiveIntensity: 0.45 });

  // Ethereal sculpted imperial shroud (LatheGeometry)
  const robe = makeMesh(latheFrom([
    [1.12, 0.05], [0.84, 0.72], [0.58, 1.56], [0.68, 2.25], [0.82, 2.65], [0.36, 2.94],
  ], 28), voidRobe);
  const core = glowMesh(new THREE.SphereGeometry(0.28, 18, 14), 0x090212);
  core.position.set(0, 2.42, 0.56);
  const coreHalo = glowMesh(new THREE.TorusGeometry(0.40, 0.042, 8, 32), 0xff85ff, 0.95, true);
  coreHalo.position.set(0, 2.42, 0.56);
  const mask = makeMesh(new THREE.SphereGeometry(0.46, 26, 22), maskMat);
  mask.scale.set(0.80, 1.22, 0.85);
  mask.position.y = 3.38;
  g.add(robe, core, coreHalo, mask);
  for (const sx of [-0.14, 0.14]) {
    const slit = glowMesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), 0x62e8ff);
    slit.position.set(sx, 3.42, 0.38);
    slit.rotation.z = sx * -0.4;
    g.add(slit);
  }
  const halo1 = glowMesh(new THREE.TorusGeometry(0.95, 0.032, 8, 44), 0xffe0ff, 0.86, true);
  halo1.position.set(0, 3.42, -0.22);
  const halo2 = glowMesh(new THREE.TorusGeometry(1.28, 0.022, 8, 52), 0x62e8ff, 0.66, true);
  halo2.position.set(0, 3.42, -0.28);
  g.add(halo1, halo2);

  // Sweeping Tabuu-inspired 12-blade razor-light wings
  const wings = new THREE.Group();
  wings.position.y = 2.45;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const ang = -0.55 + k * 0.24;
      const len = 3.2 - k * 0.24;
      const blade = glowMesh(new THREE.ConeGeometry(0.11, len, 4), k % 2 === 0 ? 0xffe6ff : 0x7ef0ff, 0.90, true);
      blade.position.set(side * (1.28 + Math.cos(ang) * 0.78), Math.sin(ang) * 1.05, -0.40);
      blade.rotation.z = side * (-Math.PI * 0.5 + ang);
      wings.add(blade);
    }
  }
  g.add(wings);
  g.userData.wings = wings;
  addContactShadow(g, 1.32);
  return g;
}

// ============================================================================
// 8. 虚空の雑兵 (VOIDLING)
// ============================================================================
export function createVoidling() {
  const g = new THREE.Group();
  const body = makeMesh(new THREE.IcosahedronGeometry(0.38, 1), pbr(0x3b1154, { metalness: 0.6, roughness: 0.3, emissive: 0x7b1fa2, emissiveIntensity: 0.45 }));
  g.add(body);
  const eye = glowMesh(new THREE.SphereGeometry(0.13, 10, 10), 0xffffff);
  eye.position.set(0, 0, 0.32);
  const pupil = glowMesh(new THREE.SphereGeometry(0.065, 10, 10), 0xc028ff);
  pupil.position.set(0, 0, 0.41);
  g.add(eye, pupil);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = makeMesh(new THREE.ConeGeometry(0.08, 0.36, 4), pbr(0xd85cff, { emissive: 0xa828ff, emissiveIntensity: 0.5 }));
    sp.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0);
    sp.rotation.z = a - Math.PI * 0.5;
    g.add(sp);
  }
  g.add(glowMesh(new THREE.TorusGeometry(0.54, 0.024, 6, 22), 0xe664ff, 0.55, true));
  return g;
}
