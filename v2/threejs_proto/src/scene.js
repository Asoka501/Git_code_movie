/**
 * Deterministic Three.js WebGL prototype for 星屑ブロウル ～虚空の使者～ v2.
 * Exposes `window.__renderFrame(frameIdx)` for fixed-timestep headless Chromium PNG capture.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createToonGradientMap, createToonMaterial, attachInvertedHullOutline } from './toon_materials.js';
import { fovPunch, dutchAngle, impactShake } from './easing.js';

const FPS = 24;
const W = 1280;
const H = 720;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0618);
scene.fog = new THREE.FogExp2(0x140826, 0.032);

const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 200);
camera.position.set(0, 2.8, 12.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// Post-processing pipeline (UnrealBloom)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.72, 0.55, 0.78);
composer.addPass(bloomPass);

// Lighting (warm key + cool violet rim)
const keyLight = new THREE.DirectionalLight(0xffe0b2, 2.4);
keyLight.position.set(8, 12, 10);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x9b5cff, 1.8);
rimLight.position.set(-10, 6, -8);
scene.add(rimLight);
scene.add(new THREE.AmbientLight(0x3a2e5c, 1.1));

const gradMap = createToonGradientMap(3);

// Perspective neon grid floor (Throne Room motif)
const grid = new THREE.GridHelper(60, 40, 0xf270ff, 0x4b1c78);
grid.position.y = 0;
scene.add(grid);

// Rotating cosmic void portal rings
const rings = [];
for (let i = 0; i < 4; i++) {
  const geo = new THREE.TorusGeometry(3.2 + i * 1.15, 0.09, 12, 96);
  const mat = new THREE.MeshBasicMaterial({
    color: i % 2 === 0 ? 0xe078ff : 0x5ce1ff,
    transparent: true,
    opacity: 0.72 - i * 0.12,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(4.2, 4.0, -8.5);
  scene.add(mesh);
  rings.push(mesh);
}

// Placeholder 3D toon hero silhouette (Pofu + glowing star wand)
const pofuBody = new THREE.Mesh(
  new THREE.SphereGeometry(0.95, 28, 22),
  createToonMaterial(0xc098ff, gradMap, 0x3b1b6b, 0.35),
);
pofuBody.position.set(-1.6, 1.5, 0);
pofuBody.name = 'pofu_body';
attachInvertedHullOutline(pofuBody, 1.055);
scene.add(pofuBody);

const starTip = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.32, 0),
  new THREE.MeshBasicMaterial({ color: 0xffe46b }),
);
starTip.position.set(1.05, 0.85, 0.25);
pofuBody.add(starTip);

// Placeholder Void King Null silhouette
const nullCore = new THREE.Mesh(
  new THREE.ConeGeometry(1.4, 3.6, 8),
  createToonMaterial(0x28103c, gradMap, 0x6c24a8, 0.45),
);
nullCore.position.set(3.8, 2.2, -1.5);
attachInvertedHullOutline(nullCore, 1.04, 0xd875ff);
scene.add(nullCore);

const impacts = [4.6, 10.0, 73.6, 85.0];

function renderAtFrame(frameIdx) {
  const t = frameIdx / FPS;

  // Dynamic camera language
  camera.fov = fovPunch(48, t, impacts, 12, 7.0);
  camera.updateProjectionMatrix();
  const sh = impactShake(t, impacts, 0.28, 8.5);
  camera.position.set(Math.sin(t * 0.35) * 1.4 + sh.x, 2.8 + Math.sin(t * 0.5) * 0.18 + sh.y, 12.0);
  camera.lookAt(0.8, 2.1, -2.0);
  camera.rotation.z += dutchAngle(t, 0, 20, 4.5);

  // Motion
  pofuBody.position.y = 1.65 + Math.sin(t * 4.5) * 0.28;
  starTip.rotation.y = t * 2.4;
  starTip.rotation.x = t * 1.7;
  nullCore.position.y = 2.3 + Math.sin(t * 2.2) * 0.22;
  rings.forEach((r, idx) => {
    r.rotation.z = t * (0.28 + idx * 0.12) * (idx % 2 === 0 ? 1 : -1);
  });

  composer.render();
}

// Headless capture hook
window.__renderFrame = renderAtFrame;

// Live browser preview loop
let frame = 0;
function loop() {
  renderAtFrame(frame++);
  requestAnimationFrame(loop);
}
loop();
