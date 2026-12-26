/**
 * 3D VFX Library for Git_code_movie v5 (BLEACH-grade slashes, lightning, afterimages, beams)
 */
import * as THREE from 'three';

export function createVoidSeed() {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 28, 22),
    new THREE.MeshBasicMaterial({ color: 0x05000c }),
  );
  grp.add(core);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 24, 18),
    new THREE.MeshBasicMaterial({
      color: 0xa028ff, transparent: true, opacity: 0.24,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  grp.add(halo);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.09, 10, 64),
    new THREE.MeshBasicMaterial({
      color: 0xef6eff, transparent: true, opacity: 0.92,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  rim.rotation.x = Math.PI * 0.42;
  grp.add(rim);
  const rim2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.045, 8, 64),
    new THREE.MeshBasicMaterial({
      color: 0x62e8ff, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  rim2.rotation.x = -Math.PI * 0.35;
  grp.add(rim2);
  grp.userData.rim = rim;
  grp.userData.rim2 = rim2;
  return grp;
}

export function createShockwaveRing(colorHex = 0xffe48a) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.085, 10, 56),
    new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.92,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  mesh.visible = false;
  return mesh;
}

export function createEnergyBeam(colorHex = 0xffe066) {
  const grp = new THREE.Group();
  const outerGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.0, 18, 1, true);
  outerGeo.rotateZ(Math.PI * 0.5);
  const outer = new THREE.Mesh(
    outerGeo,
    new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.78,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  const coreGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.0, 14, 1, true);
  coreGeo.rotateZ(Math.PI * 0.5);
  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.96,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  grp.add(outer, core);
  grp.visible = false;
  return grp;
}

/** 3D Crescent Slash Ribbon (BLEACH Getsuga-style dual-layer glowing blade arc) */
export function createSlashRibbon(coreHex = 0xffffff, outerHex = 0xff4566) {
  const grp = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.19, 8, 42, Math.PI * 0.88),
    new THREE.MeshBasicMaterial({
      color: outerHex, transparent: true, opacity: 0.84,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  const core = new THREE.Mesh(
    new THREE.TorusGeometry(2.34, 0.075, 6, 42, Math.PI * 0.84),
    new THREE.MeshBasicMaterial({
      color: coreHex, transparent: true, opacity: 0.96,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  grp.add(outer, core);
  grp.visible = false;
  return grp;
}

/** 3D Jagged Lightning Arc rendered as real-time crackling line segments */
export function createLightningArc(colorHex = 0x5ce8ff, segments = 14) {
  const positions = new Float32Array((segments + 1) * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: colorHex, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const line = new THREE.Line(geo, mat);
  line.userData.segments = segments;
  line.visible = false;
  return line;
}

export function updateLightningArc(arc, start, end, t, jitter = 0.55) {
  const segs = arc.userData.segments || 14;
  const arr = arc.geometry.attributes.position.array;
  const seed = Math.floor(t * 28);
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const edge = Math.sin(f * Math.PI);
    const n1 = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const n2 = Math.sin(seed * 39.3468 + i * 11.135) * 24634.6345;
    const r1 = (n1 - Math.floor(n1) - 0.5) * 2;
    const r2 = (n2 - Math.floor(n2) - 0.5) * 2;
    arr[i * 3]     = start[0] + (end[0] - start[0]) * f + r1 * jitter * edge;
    arr[i * 3 + 1] = start[1] + (end[1] - start[1]) * f + r2 * jitter * edge;
    arr[i * 3 + 2] = start[2] + (end[2] - start[2]) * f + r1 * jitter * 0.6 * edge;
  }
  arc.geometry.attributes.position.needsUpdate = true;
}

/** High-Speed Shunpo (瞬歩) Character Afterimage Trail Pool */
export function createAfterimagePool(count = 6, colorHex = 0x5ce8ff) {
  const ghosts = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.35 * (1 - i / count),
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.95, 4, 8), mat);
    body.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.30, 10, 8), mat);
    head.position.y = 1.82;
    g.add(body, head);
    g.visible = false;
    ghosts.push(g);
  }
  return ghosts;
}

export function updateAfterimages(pool, actorPos, dirX, active, t, colorHex = null) {
  pool.forEach((g, i) => {
    g.visible = active;
    if (!active) return;
    const lag = (i + 1) * 0.42;
    g.position.set(
      actorPos.x - dirX * lag,
      actorPos.y + Math.sin(t * 9 - i * 0.6) * 0.08,
      actorPos.z - (i + 1) * 0.08,
    );
    const fade = 1 - i / pool.length;
    g.scale.setScalar(0.96 - i * 0.04);
    g.children.forEach((m) => {
      if (colorHex !== null) m.material.color.setHex(colorHex);
      m.material.opacity = 0.40 * fade * (0.65 + Math.sin(t * 18 + i) * 0.35);
    });
  });
}
