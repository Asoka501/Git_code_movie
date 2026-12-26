/**
 * High-Detail Procedural 3D Environments for all 10 scenes of Git_code_movie v3
 * Features:
 * - Multi-color hero starfield (cool blue, warm gold, soft violet vertex colors)
 * - Tiered Arena Colosseum with magic circle floor, fluted pillars, glowing braziers & banners
 * - Depth-layered Ruins forest with broken stone arches, glowing rubble crystals & swirling portal
 * - Gothic Sky Fortress with soaring spires, lancet windows, conduits & monolithic gate
 * - Monumental Void Throne dais with 7 halo rings, 18 levitating monoliths & rift pillars
 * - 100% compatible exports & userData keys (`portal`, `gate`, `rings`, `shards`) with scene.js
 */
import * as THREE from 'three';

function addGlow(geo, colorHex, opacity = 1.0, additive = false) {
  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: opacity < 1.0 || additive,
      opacity,
      side: additive ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: !additive && opacity >= 0.99,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }),
  );
}

export function buildStarfield(count = 1100, radius = 105) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xf6eeff),
    new THREE.Color(0x9ee0ff),
    new THREE.Color(0xffe6a8),
    new THREE.Color(0xe6a8ff),
  ];
  for (let i = 0; i < count; i++) {
    const r = radius * (0.40 + Math.random() * 0.60);
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.78 + 1.5;
    pos[i * 3 + 2] = -Math.abs(r * Math.sin(ph) * Math.sin(th));
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.48,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}

export function buildArenaEnv() {
  const grp = new THREE.Group();

  // Multi-tier sculpted colosseum floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(16.5, 17.5, 0.5, 48),
    new THREE.MeshStandardMaterial({ color: 0x3b3342, roughness: 0.68, metalness: 0.18 }),
  );
  floor.position.y = -0.25;
  grp.add(floor);

  // Outer raised step ring
  const outerStep = new THREE.Mesh(
    new THREE.TorusGeometry(15.2, 0.75, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x2a2138, roughness: 0.8 }),
  );
  outerStep.rotation.x = Math.PI * 0.5;
  outerStep.position.y = 0.25;
  grp.add(outerStep);

  // Glowing golden magic-circle floor inlays
  [4.8, 9.2, 12.6].forEach((r, idx) => {
    const ring = addGlow(
      new THREE.TorusGeometry(r, idx === 1 ? 0.13 : 0.06, 8, 64),
      idx === 1 ? 0xffd066 : 0xff9e3d,
      idx === 1 ? 0.95 : 0.55,
      true,
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.04;
    grp.add(ring);
  });
  // Radial arena rune spokes
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = addGlow(new THREE.BoxGeometry(0.08, 0.02, 7.6), 0xffc855, 0.35, true);
    spoke.position.set(Math.cos(a) * 8.6, 0.03, Math.sin(a) * 8.6);
    spoke.rotation.y = -a + Math.PI * 0.5;
    grp.add(spoke);
  }

  // 16 fluted colosseum pillars with bases, capitals, braziers & crimson banners
  const pilMat = new THREE.MeshStandardMaterial({ color: 0x322842, roughness: 0.82, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x5c4a72, roughness: 0.6 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const px = Math.cos(a) * 14.8;
    const pz = Math.sin(a) * 14.8 - 1.5;

    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 8.2, 12), pilMat);
    pil.position.set(px, 4.1, pz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.6, 8), trimMat);
    base.position.set(px, 0.3, pz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.48, 1.35), trimMat);
    cap.position.set(px, 8.2, pz);
    grp.add(pil, base, cap);

    if (i % 2 === 0) {
      // Glowing floating arena brazier flame
      const fire = addGlow(new THREE.OctahedronGeometry(0.45, 0), 0xff9d3b, 0.88, true);
      fire.position.set(px, 9.0, pz);
      grp.add(fire);
      // Hanging battle banner
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 3.2, 0.08),
        new THREE.MeshStandardMaterial({ color: i % 4 === 0 ? 0xc22b44 : 0x2f53a8, roughness: 0.7 }),
      );
      banner.position.set(px * 0.96, 5.4, pz * 0.96);
      banner.rotation.y = -a + Math.PI * 0.5;
      grp.add(banner);
    }
  }

  return grp;
}

export function buildRuinsEnv() {
  const grp = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 70),
    new THREE.MeshStandardMaterial({ color: 0x151930, roughness: 0.92 }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  grp.add(floor);

  // Shattered ancient stone arches / ruins pillars
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x262844, roughness: 0.9 });
  [
    [-9.5, -5.2, 4.2, 0.14],
    [-6.2, -6.5, 2.8, -0.22],
    [8.4, -5.8, 4.6, -0.10],
    [11.2, -4.4, 3.1, 0.25],
  ].forEach(([x, z, h, rz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.0, h, 1.0), stoneMat);
    col.position.set(x, h * 0.5 - 0.1, z);
    col.rotation.z = rz;
    grp.add(col);
  });

  // Glowing fallen crystal shards on the ground
  for (let i = 0; i < 8; i++) {
    const x = -10 + i * 2.9;
    const z = -2.5 - (i % 3) * 2.2;
    const cr = addGlow(new THREE.OctahedronGeometry(0.28 + (i % 2) * 0.16, 0), i % 2 === 0 ? 0xe070ff : 0x6ce0ff, 0.78, true);
    cr.position.set(x, 0.35, z);
    grp.add(cr);
  }

  // 3-tier layered pine forest silhouettes for deep parallax
  for (let tier = 0; tier < 3; tier++) {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const x = -22 + i * 3.4 + (tier % 2) * 1.4;
      const z = -8.5 - tier * 3.8;
      const h = 4.6 + ((i + tier) % 3) * 1.6;
      const col = tier === 0 ? 0x0d1226 : (tier === 1 ? 0x151c38 : 0x1f2648);
      const tMat = new THREE.MeshStandardMaterial({ color: col, roughness: 1.0 });

      const low = new THREE.Mesh(new THREE.ConeGeometry(1.35, h * 0.55, 7), tMat);
      low.position.set(x, h * 0.28, z);
      const mid = new THREE.Mesh(new THREE.ConeGeometry(1.0, h * 0.5, 7), tMat);
      mid.position.set(x, h * 0.55, z);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.62, h * 0.42, 7), tMat);
      top.position.set(x, h * 0.78, z);
      grp.add(low, mid, top);
    }
  }

  // Multi-ring swirling Magenta Horizon Void Portal
  const portal = new THREE.Group();
  portal.position.set(2.5, 4.8, -15.5);
  const outer = addGlow(new THREE.TorusGeometry(4.4, 0.26, 12, 64), 0xe664ff, 0.92, true);
  const inner = addGlow(new THREE.TorusGeometry(3.5, 0.16, 10, 48), 0x62e8ff, 0.78, true);
  const core = addGlow(new THREE.CircleGeometry(3.3, 36), 0x1b052e, 0.88);
  portal.add(core, outer, inner);
  grp.add(portal);
  grp.userData.portal = portal;

  return grp;
}

export function buildFortressEnv() {
  const grp = new THREE.Group();

  // Layered sky deck + glowing side conduit strips
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(38, 0.6, 24),
    new THREE.MeshStandardMaterial({ color: 0x2c1b2e, roughness: 0.72, metalness: 0.22 }),
  );
  deck.position.y = -0.3;
  grp.add(deck);
  for (const sz of [-11.5, 11.5]) {
    const strip = addGlow(new THREE.BoxGeometry(37, 0.12, 0.25), 0xe055ff, 0.8, true);
    strip.position.set(0, 0.05, sz);
    grp.add(strip);
  }

  // 6 soaring obsidian Gothic spires with lancet windows & glowing tips
  const spireMat = new THREE.MeshStandardMaterial({ color: 0x1c1129, roughness: 0.78, metalness: 0.2 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x12091d, roughness: 0.75 });
  const spireData = [
    [-13, -10.5, 11.5, 2.6],
    [-8, -9.2, 8.6, 2.2],
    [-2.5, -11.0, 13.0, 2.8],
    [3.5, -9.5, 9.2, 2.3],
    [9.5, -10.2, 12.0, 2.6],
    [14.5, -9.0, 8.2, 2.1],
  ];
  spireData.forEach(([x, z, h, w]) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), spireMat);
    body.position.set(x, h * 0.5, z);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.82, 3.6, 4), roofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(x, h + 1.8, z);
    // Glowing magenta lancet window
    const win = addGlow(new THREE.BoxGeometry(0.45, h * 0.34, 0.14), 0xff62f0, 0.78, true);
    win.position.set(x, h * 0.62, z + w * 0.51);
    // Floating crystal tip
    const tip = addGlow(new THREE.OctahedronGeometry(0.36, 0), 0x62e8ff, 0.9, true);
    tip.position.set(x, h + 4.3, z);
    grp.add(body, roof, win, tip);
  });

  // Grand Monolithic Gate + Twin Flanking Rune Pillars
  const gate = addGlow(new THREE.BoxGeometry(0.45, 5.8, 3.0), 0xffb3ff, 0.92, true);
  gate.position.set(7.4, 2.9, -1.5);
  grp.add(gate);
  for (const sz of [-3.4, 0.4]) {
    const gPil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.8, 0.85), spireMat);
    gPil.position.set(7.4, 3.4, sz);
    const gGlow = addGlow(new THREE.BoxGeometry(0.92, 4.8, 0.12), 0x70f0ff, 0.65, true);
    gGlow.position.set(7.4, 3.2, sz + (sz < -1.5 ? 0.44 : -0.44));
    grp.add(gPil, gGlow);
  }
  grp.userData.gate = gate;

  return grp;
}

export function buildThroneEnv() {
  const grp = new THREE.Group();

  // Perspective neon void grid floor
  const grid = new THREE.GridHelper(72, 48, 0xf270ff, 0x4b1c78);
  grp.add(grid);

  // Monumental raised octagonal dais & Void Throne at back center
  const dais1 = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 9.6, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e0b33, roughness: 0.6, metalness: 0.3 }),
  );
  dais1.position.set(3.2, 0.25, -8.5);
  const daisTrim = addGlow(new THREE.TorusGeometry(8.6, 0.09, 8, 8), 0xe86cff, 0.85, true);
  daisTrim.rotation.x = Math.PI * 0.5;
  daisTrim.position.set(3.2, 0.52, -8.5);
  grp.add(dais1, daisTrim);

  // Jagged Void Throne silhouette
  const throneBack = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 6.2, 4),
    new THREE.MeshStandardMaterial({ color: 0x140724, emissive: 0x4a1278, emissiveIntensity: 0.42 }),
  );
  throneBack.position.set(3.2, 3.4, -10.2);
  grp.add(throneBack);

  // 7 layered counter-rotating cosmic halo rings
  const rings = [];
  for (let i = 0; i < 7; i++) {
    const mesh = addGlow(
      new THREE.TorusGeometry(2.6 + i * 1.18, i % 2 === 0 ? 0.12 : 0.08, 12, 72),
      i % 2 === 0 ? 0xe67aff : 0x5ce1ff,
      0.86 - i * 0.085,
      true,
    );
    mesh.position.set(3.2, 4.0, -9.8);
    grp.add(mesh);
    rings.push(mesh);
  }
  grp.userData.rings = rings;

  // 18 faceted levitating obsidian monoliths / shards
  const shards = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42 + (i % 4) * 0.20, 0),
      new THREE.MeshStandardMaterial({
        color: 0x190b2a,
        emissive: i % 2 === 0 ? 0x6a1ba0 : 0x1a7fa0,
        emissiveIntensity: 0.55,
      }),
    );
    const angle = (i / 18) * Math.PI * 2;
    const dist = 7.5 + (i % 3) * 3.8;
    s.position.set(Math.cos(angle) * dist + 1.5, 1.6 + (i % 5) * 1.25, Math.sin(angle) * dist * 0.65 - 6.0);
    grp.add(s);
    shards.push(s);
  }
  grp.userData.shards = shards;

  // Framing dimensional rift pillars
  for (const sx of [-11.5, 16.5]) {
    const rift = addGlow(new THREE.BoxGeometry(0.28, 12.0, 0.28), 0x80e8ff, 0.65, true);
    rift.position.set(sx, 6.0, -8.5);
    grp.add(rift);
  }

  return grp;
}
