/**
 * Procedural 3D Environments for all 10 scenes of Git_code_movie v2.
 */
import * as THREE from 'three';

export function buildStarfield(count = 650, radius = 95) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = radius * (0.45 + Math.random() * 0.55);
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.7 + 2;
    pos[i * 3 + 2] = -Math.abs(r * Math.sin(ph) * Math.sin(th));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xf4eaff, size: 0.42, transparent: true, opacity: 0.88 }));
}

export function buildArenaEnv() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 0.4, 48),
    new THREE.MeshStandardMaterial({ color: 0x3b3342, roughness: 0.7, metalness: 0.15 }),
  );
  floor.position.y = -0.2;
  grp.add(floor);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(9.2, 0.12, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xffd066 }),
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.04;
  grp.add(ring);

  // Colosseum pillars
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 7.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x2c243a, roughness: 0.85 }),
    );
    pil.position.set(Math.cos(a) * 14.5, 3.6, Math.sin(a) * 14.5 - 2);
    grp.add(pil);
  }
  return grp;
}

export function buildRuinsEnv() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 60),
    new THREE.MeshStandardMaterial({ color: 0x151930, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  grp.add(floor);

  // Layered silhouette pine trees
  for (let i = 0; i < 24; i++) {
    const x = -18 + (i % 12) * 3.4 + (i > 11 ? 1.5 : 0);
    const z = i > 11 ? -11.5 : -7.5;
    const h = 4.2 + (i % 3) * 1.4;
    const tree = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, h, 7),
      new THREE.MeshStandardMaterial({ color: i > 11 ? 0x151a34 : 0x0e1226, roughness: 1.0 }),
    );
    tree.position.set(x, h * 0.5, z);
    grp.add(tree);
  }

  // Horizon magenta vortex portal
  const portal = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.25, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0xe664ff }),
  );
  portal.position.set(2.5, 4.6, -15);
  grp.add(portal);
  grp.userData.portal = portal;
  return grp;
}

export function buildFortressEnv() {
  const grp = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.5, 22),
    new THREE.MeshStandardMaterial({ color: 0x2c1b2e, roughness: 0.75 }),
  );
  deck.position.y = -0.25;
  grp.add(deck);

  // Obsidian gothic spires
  for (const x of [-11, -5, 1, 10]) {
    const t = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 8.5, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1c1129, roughness: 0.8 }),
    );
    t.position.set(x, 4.2, -9.5);
    grp.add(t);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 2.8, 4),
      new THREE.MeshStandardMaterial({ color: 0x140b20, roughness: 0.8 }),
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(x, 9.8, -9.5);
    grp.add(roof);
  }

  // Monolithic gate
  const gate = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 5.2, 2.6),
    new THREE.MeshBasicMaterial({ color: 0xffb3ff }),
  );
  gate.position.set(7.2, 2.6, -1.5);
  grp.add(gate);
  grp.userData.gate = gate;
  return grp;
}

export function buildThroneEnv() {
  const grp = new THREE.Group();
  const grid = new THREE.GridHelper(64, 42, 0xf270ff, 0x4b1c78);
  grp.add(grid);

  const rings = [];
  for (let i = 0; i < 5; i++) {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.8 + i * 1.25, 0.11, 12, 72),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xe67aff : 0x5ce1ff,
        transparent: true,
        opacity: 0.78 - i * 0.1,
      }),
    );
    mesh.position.set(3.2, 3.8, -9.5);
    grp.add(mesh);
    rings.push(mesh);
  }
  grp.userData.rings = rings;

  // Floating obsidian shards
  const shards = [];
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45 + (i % 3) * 0.22, 0),
      new THREE.MeshStandardMaterial({ color: 0x190b2a, emissive: 0x5a188a, emissiveIntensity: 0.45 }),
    );
    s.position.set(-7 + i * 1.9, 1.8 + (i % 4) * 1.3, -4 - (i % 3) * 2.5);
    grp.add(s);
    shards.push(s);
  }
  grp.userData.shards = shards;
  return grp;
}
