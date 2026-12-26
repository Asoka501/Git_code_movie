/**
 * 3D VFX Library for Git_code_movie v2 (beams, shockwaves, Void Seed sphere).
 */
import * as THREE from 'three';

export function createVoidSeed() {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 24, 20),
    new THREE.MeshBasicMaterial({ color: 0x05000c }),
  );
  grp.add(core);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.08, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xef6eff }),
  );
  rim.rotation.x = Math.PI * 0.42;
  grp.add(rim);
  grp.userData.rim = rim;
  return grp;
}

export function createShockwaveRing(colorHex = 0xffe48a) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.07, 10, 48),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 }),
  );
  mesh.visible = false;
  return mesh;
}

export function createEnergyBeam(colorHex = 0xffe066) {
  const geo = new THREE.CylinderGeometry(0.45, 0.45, 1.0, 16, 1, true);
  geo.rotateZ(Math.PI * 0.5);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 }),
  );
  mesh.visible = false;
  return mesh;
}
