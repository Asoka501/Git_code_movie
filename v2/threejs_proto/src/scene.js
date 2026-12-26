/**
 * High-Density Full-Screen 3D Toon Cinema Director (v3)
 * - ZERO iframe: runs natively full-bleed 100vw x 100vh
 * - GLSL Procedural Sky Dome Shader with smooth per-scene gradient morphing
 * - 2,500 GPU Dynamic Particles (sparks, nebula dust, embers, petals, fireflies)
 * - Multi-angle automatic camera cuts synced to all 147 dialogue lines
 * - Convergence beams + spiraling Stardust Break supernova + shockwave rings
 * - Real-time Web Audio API BGM/SFX with automatic -6 dB ducking
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import {
  createHino, createPofu, createLuna, createGald,
  createRaika, createGarm, createNull, createVoidling,
  setCharacterStone, animateCape,
} from './characters3d.js';
import {
  buildArenaEnv, buildRuinsEnv, buildFortressEnv, buildThroneEnv,
} from './environments3d.js';
import { createVoidSeed, createShockwaveRing, createEnergyBeam, createSlashRibbon, createLightningArc, updateLightningArc, createAfterimagePool, updateAfterimages } from './vfx3d.js';
import { fovPunch, dutchAngle, applyHitStop, impactShake } from './easing.js';
import { MovieAudioEngine } from './audio_engine.js';

const dataUrl = window.__DATA_URL || '../dialogue_master.json';
const master = await fetch(dataUrl).then((r) => r.json());
const FPS = master.fps;
const IMPACTS = master.impacts_s;
const audioEngine = new MovieAudioEngine(master);

// Responsive viewport sizing
let W = window.innerWidth || 1280;
let H = window.innerHeight || 720;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x100720, 0.022);

const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 260);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
document.getElementById('stage').appendChild(renderer.domElement);

const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
hudCanvas.width = W;
hudCanvas.height = H;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.85, 0.62, 0.68);
composer.addPass(bloomPass);

window.addEventListener('resize', () => {
  W = window.innerWidth || 1280;
  H = window.innerHeight || 720;
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  renderer.setSize(W, H);
  composer.setSize(W, H);
  bloomPass.setSize(W, H);
  hudCanvas.width = W;
  hudCanvas.height = H;
});

// =========================================================================
// GLSL PROCEDURAL SKY DOME SHADER (smooth nebula / sunset / dawn morphing)
// =========================================================================
const skyUniforms = {
  uTime: { value: 0 },
  uTopColor: { value: new THREE.Color(0x05020f) },
  uMidColor: { value: new THREE.Color(0x210c42) },
  uBotColor: { value: new THREE.Color(0x0a0314) },
  uSwirl: { value: 0.65 },
};
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(140, 32, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBotColor;
      uniform float uSwirl;
      varying vec3 vPos;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      void main() {
        float h = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uBotColor, uMidColor, smoothstep(0.15, 0.52, h));
        col = mix(col, uTopColor, smoothstep(0.48, 0.92, h));
        vec2 uv = vec2(atan(vPos.z, vPos.x) * 2.0, vPos.y * 3.0);
        float n = noise(uv * 2.4 + vec2(uTime * 0.08, -uTime * 0.04));
        float n2 = noise(uv * 5.2 - vec2(uTime * 0.14, uTime * 0.05));
        float nebula = smoothstep(0.38, 0.92, n * 0.65 + n2 * 0.35);
        col += uMidColor * nebula * uSwirl * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }),
);
scene.add(skyDome);

const SKY_PALETTES = {
  1:  [0x05020f, 0x3b126b, 0x0a0418, 0.9],
  2:  [0x1e4078, 0xd8915c, 0x3b2a3c, 0.45],
  3:  [0x12031f, 0x6b1462, 0x1a0826, 0.85],
  4:  [0x1a0224, 0x9c1e8e, 0x0b0112, 1.0],
  5:  [0x080c24, 0x262e5e, 0x0a0f24, 0.55],
  6:  [0x0c102a, 0x1c4b75, 0x0b1024, 0.6],
  7:  [0x241030, 0xd45b38, 0x281422, 0.65],
  8:  [0x0a0214, 0x5c116b, 0x0a0214, 0.95],
  9:  [0x2a1448, 0xf2a84b, 0x33184a, 0.95],
  10: [0x2a457d, 0xf5a268, 0x452b3b, 0.55],
};

// =========================================================================
// 2,500 GPU DYNAMIC PARTICLE SYSTEM
// =========================================================================
const P_COUNT = 2500;
const pPos = new Float32Array(P_COUNT * 3);
const pVel = new Float32Array(P_COUNT);
for (let i = 0; i < P_COUNT; i++) {
  pPos[i * 3] = (Math.random() - 0.5) * 44;
  pPos[i * 3 + 1] = Math.random() * 18 - 1;
  pPos[i * 3 + 2] = (Math.random() - 0.5) * 34 - 4;
  pVel[i] = 0.6 + Math.random() * 1.8;
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
function makeBokehTexture() {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.22)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}
const bokehTex = makeBokehTexture();
const pMat = new THREE.PointsMaterial({
  color: 0xffd89c, size: 0.34, map: bokehTex, alphaTest: 0.01,
  transparent: true, opacity: 0.90,
  blending: THREE.AdditiveBlending, depthWrite: false,
});
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

const P_COLORS = {
  1: 0xdca0ff, 2: 0xffd670, 3: 0xf062ff, 4: 0xff94ff,
  5: 0x8cc8ff, 6: 0x45e8ff, 7: 0xff9040, 8: 0xd85cff,
  9: 0xffe46b, 10: 0xffd8a8,
};

// Lighting rig
const keyLight = new THREE.DirectionalLight(0xffe4b8, 2.5);
keyLight.position.set(10, 14, 12);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xb266ff, 2.1);
rimLight.position.set(-10, 6, -8);
scene.add(rimLight);
const ambLight = new THREE.AmbientLight(0x423568, 1.25);
scene.add(ambLight);

// Environments
const envArena = buildArenaEnv();
const envRuins = buildRuinsEnv();
const envFortress = buildFortressEnv();
const envThrone = buildThroneEnv();
scene.add(envArena, envRuins, envFortress, envThrone);

// Characters
const hino = createHino();
const pofu = createPofu();
const luna = createLuna();
const gald = createGald();
const raika = createRaika();
const garm = createGarm();
const nullKing = createNull();
const voidlings = Array.from({ length: 7 }, () => createVoidling());
scene.add(hino, pofu, luna, gald, raika, garm, nullKing, ...voidlings);

// BLEACH-style Reiatsu (霊圧) spiritual-pressure ground rings + vertical rim shroud
function attachReiatsu(char, colorHex, scale = 1.0) {
  const grp = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55 * scale, 0.92 * scale, 32),
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  baseRing.rotation.x = -Math.PI * 0.5;
  baseRing.position.y = 0.06;
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75 * scale, 0.42 * scale, 2.5 * scale, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  shroud.position.y = 1.25 * scale;
  grp.add(baseRing, shroud);
  char.add(grp);
  char.userData.reiatsu = grp;
}
attachReiatsu(hino, 0xff6b1e, 1.05);
attachReiatsu(pofu, 0xffe066, 0.85);
attachReiatsu(luna, 0x70c8ff, 1.0);
attachReiatsu(gald, 0xff4757, 1.18);
attachReiatsu(raika, 0x45ebff, 1.0);
attachReiatsu(garm, 0xb845ff, 1.55);
attachReiatsu(nullKing, 0xff85ff, 1.85);

// VFX
const voidSeed = createVoidSeed();
const shockRings = [
  createShockwaveRing(0xffe48a),
  createShockwaveRing(0xee66ff),
  createShockwaveRing(0x5ce8ff),
];
const breakBeam = createEnergyBeam(0xffe875);
const convBeams = [0x6bb8ff, 0x3ce8ff, 0xff5a66, 0xff8c33].map((c) => createEnergyBeam(c));
// 3D Slash Ribbons, Crackling Lightning Arcs & Shunpo Afterimage Pools
const slashRed = createSlashRibbon(0xffffff, 0xff3b5c);
const slashGold = createSlashRibbon(0xfffbe0, 0xffb833);
const slashCyan = createSlashRibbon(0xe8ffff, 0x3ce8ff);
const slashes = [slashRed, slashGold, slashCyan];
const lightningArcs = [
  createLightningArc(0x45ebff, 14),
  createLightningArc(0xffe866, 14),
  createLightningArc(0xe664ff, 14),
  createLightningArc(0xff80ff, 14),
];
const afterHino = createAfterimagePool(5, 0xff6b1e);
const afterRaika = createAfterimagePool(6, 0x45ebff);
const afterGald = createAfterimagePool(5, 0xff4757);
scene.add(voidSeed, ...shockRings, breakBeam, ...convBeams, ...slashes, ...lightningArcs, ...afterHino, ...afterRaika, ...afterGald);

function getSceneMeta(t) {
  for (const s of master.scenes) {
    if (t >= s.start_s && t < s.end_s) return s;
  }
  return master.scenes[master.scenes.length - 1];
}

function getActiveLine(t) {
  for (const ln of master.lines) {
    if (t >= ln.start_s && t <= ln.end_s) return ln;
  }
  return null;
}

function hideAll() {
  envArena.visible = envRuins.visible = envFortress.visible = envThrone.visible = false;
  hino.visible = pofu.visible = luna.visible = gald.visible = raika.visible = false;
  garm.visible = nullKing.visible = voidSeed.visible = false;
  breakBeam.visible = false;
  convBeams.forEach((b) => { b.visible = false; });
  shockRings.forEach((r) => { r.visible = false; });
  voidlings.forEach((v) => { v.visible = false; });
  slashes.forEach((s) => { s.visible = false; });
  lightningArcs.forEach((l) => { l.visible = false; });
  [...afterHino, ...afterRaika, ...afterGald].forEach((a) => { a.visible = false; });
}

function speakerFocusOffset(spk) {
  switch (spk) {
    case 'ヒノ': return [-1.2, 1.8];
    case 'ポフ': return [0.8, 1.5];
    case 'ルナ': return [-3.4, 1.9];
    case 'ガルド': return [-2.1, 2.0];
    case 'ライカ': return [-0.6, 1.8];
    case 'ガルム': return [3.5, 2.6];
    case 'ヌル': return [3.8, 2.9];
    default: return [0.0, 2.1];
  }
}

function drawHUD(t, s, activeLine) {
  hctx.clearRect(0, 0, W, H);

  // Subtle vignette
  const vg = hctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.34, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,2,10,0.48)');
  hctx.fillStyle = vg;
  hctx.fillRect(0, 0, W, H);

  // BLEACH-style monochrome impact frame + razor diagonal ink slash lines
  for (const ti of IMPACTS) {
    const dt = t - ti;
    if (dt >= 0 && dt < 0.30) {
      if (dt < 0.075) {
        hctx.save();
        hctx.fillStyle = dt < 0.038 ? 'rgba(255,255,255,0.82)' : 'rgba(8,4,18,0.78)';
        hctx.fillRect(0, 0, W, H);
        // Razor diagonal slash arcs across viewport
        hctx.strokeStyle = dt < 0.038 ? '#0b0518' : '#ffffff';
        for (let k = 0; k < 5; k++) {
          hctx.lineWidth = 10 - k * 1.6;
          hctx.beginPath();
          const yo = H * (0.15 + k * 0.16);
          hctx.moveTo(-40, yo + 180);
          hctx.lineTo(W + 40, yo - 190);
          hctx.stroke();
        }
        hctx.restore();
      } else {
        hctx.fillStyle = `rgba(255,246,255,${(0.48 * Math.exp(-dt * 11)).toFixed(3)})`;
        hctx.fillRect(0, 0, W, H);
      }
      break;
    }
  }

  // Open-gate Cinemascope letterbox (expands cleanly on Scene 9 climax!)
  const barRatio = s.id === 9 ? Math.max(0, 0.072 * (1 - Math.min(1, (t - s.start_s) * 0.35))) : 0.072;
  const barH = Math.round(H * barRatio);
  if (barH > 0) {
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, W, barH);
    hctx.fillRect(0, H - barH, W, barH);
  }

  // Radial anime speed lines during high action / impacts
  const isAction = s.id === 4 || s.id === 7 || (s.id === 9 && t >= 306 && t <= 318);
  if (isAction) {
    hctx.save();
    hctx.translate(W * 0.5, H * 0.5);
    const seed = Math.floor(t * 24);
    for (let i = 0; i < 36; i++) {
      const ang = ((i * 2.39996) + seed * 0.37) % (Math.PI * 2);
      const r0 = Math.min(W, H) * (0.28 + (i % 4) * 0.04);
      const r1 = Math.max(W, H) * 0.72;
      hctx.strokeStyle = s.id === 9 ? 'rgba(255,235,145,0.28)' : 'rgba(240,175,255,0.22)';
      hctx.lineWidth = 1.5 + (i % 3);
      hctx.beginPath();
      hctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      hctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      hctx.stroke();
    }
    hctx.restore();
  }

  // Title card (Scene 1: 14.5s - 22.8s)
  if (t >= 14.5 && t <= 22.8) {
    const a = Math.min(1, (t - 14.5) / 0.8) * Math.min(1, (22.8 - t) / 0.8);
    hctx.save();
    hctx.globalAlpha = a;
    hctx.textAlign = 'center';
    hctx.shadowColor = 'rgba(216,117,255,0.85)';
    hctx.shadowBlur = 24;
    hctx.fillStyle = '#ffe89e';
    hctx.font = `bold ${Math.round(H * 0.11)}px "Noto Serif CJK JP", serif`;
    hctx.fillText('星屑ブロウル', W / 2, H * 0.46);
    hctx.fillStyle = '#f2e4ff';
    hctx.font = `bold ${Math.round(H * 0.042)}px "Noto Serif CJK JP", serif`;
    hctx.fillText('〜 虚空の使者 〜', W / 2, H * 0.56);
    hctx.restore();
  }

  // Special-move diagonal anime cut-ins
  for (const c of master.cutins) {
    if (t >= c.start_s && t <= c.end_s) {
      const p = (t - c.start_s) / (c.end_s - c.start_s);
      const a = p < 0.16 ? p / 0.16 : (p > 0.82 ? (1 - p) / 0.18 : 1);
      hctx.save();
      hctx.globalAlpha = a * 0.94;
      hctx.fillStyle = `rgba(${c.color_rgb[0] * 0.65},${c.color_rgb[1] * 0.65},${c.color_rgb[2] * 0.65},0.92)`;
      hctx.beginPath();
      hctx.moveTo(0, H * 0.28);
      hctx.lineTo(W, H * 0.19);
      hctx.lineTo(W, H * 0.36);
      hctx.lineTo(0, H * 0.45);
      hctx.closePath();
      hctx.fill();
      hctx.strokeStyle = '#fff';
      hctx.lineWidth = 3;
      hctx.stroke();
      hctx.textAlign = 'center';
      hctx.shadowColor = 'rgba(0,0,0,0.8)';
      hctx.shadowBlur = 12;
      hctx.fillStyle = '#fff';
      hctx.font = `bold ${Math.round(H * 0.088)}px "Noto Serif CJK JP", serif`;
      hctx.fillText(c.title_jp, W * 0.5, H * 0.34);
      hctx.fillStyle = '#ffeaa8';
      hctx.font = `${Math.round(H * 0.025)}px "Noto Sans CJK JP", sans-serif`;
      hctx.fillText(c.subtitle_en, W * 0.5, H * 0.39);
      hctx.restore();
    }
  }

  // End card (340.5s - 347.0s)
  if (t >= 340.5) {
    const a = Math.min(1, (t - 340.5) / 1.0);
    hctx.save();
    hctx.globalAlpha = a;
    hctx.textAlign = 'center';
    hctx.shadowColor = 'rgba(255,220,120,0.85)';
    hctx.shadowBlur = 22;
    hctx.fillStyle = '#fff0b8';
    hctx.font = `bold ${Math.round(H * 0.11)}px "Noto Serif CJK JP", serif`;
    hctx.fillText('THE END', W / 2, H * 0.39);
    hctx.fillStyle = '#fff';
    hctx.font = `bold ${Math.round(H * 0.036)}px "Noto Serif CJK JP", serif`;
    hctx.fillText('星屑ブロウル 〜 虚空の使者 〜', W / 2, H * 0.49);
    hctx.restore();
  }

  // High-contrast cinema subtitle capsule (floating neatly above controls)
  if (activeLine) {
    const a = Math.min(1, (t - activeLine.start_s) / 0.12) * Math.min(1, (activeLine.end_s - t) / 0.12);
    const col = `rgb(${activeLine.speaker_color_rgb.join(',')})`;
    hctx.save();
    hctx.globalAlpha = a;
    const fSize = Math.max(15, Math.round(H * 0.029));
    hctx.font = `600 ${fSize}px "Noto Sans CJK JP", sans-serif`;
    const spkText = activeLine.speaker;
    const bodyText = activeLine.text;
    const tw = hctx.measureText(bodyText).width;
    const sw = hctx.measureText(spkText).width;
    const bw = Math.min(W - 40, sw + tw + 64);
    const bh = fSize + 22;
    const bx = (W - bw) / 2;
    const by = H - barH - bh - 76;
    hctx.fillStyle = 'rgba(8,5,18,0.82)';
    hctx.beginPath();
    hctx.roundRect(bx, by, bw, bh, 10);
    hctx.fill();
    hctx.fillStyle = col;
    hctx.fillRect(bx + 7, by + 8, 5, bh - 16);
    hctx.fillStyle = col;
    hctx.fillText(spkText, bx + 20, by + bh * 0.66);
    hctx.fillStyle = '#f9f8ff';
    hctx.fillText(bodyText, bx + 34 + sw, by + bh * 0.66);
    hctx.restore();
  }
}

// Expressive per-character acting, combat motions, breathing, weapon arcs & impact recoil
const SPEAKER_MAP = {
  'ヒノ': 'hino', 'ポフ': 'pofu', 'ルナ': 'luna', 'ガルド': 'gald',
  'ライカ': 'raika', 'ガルム': 'garm', 'ヌル': 'null',
};

function animateActor(actor, role, t, { baseX = 0, baseY = 0, baseZ = 0, faceY = Math.PI * 0.35, combat = false, speaking = false, stone = 0, recoil = 0 } = {}) {
  if (!actor) return;
  const active = 1 - stone * 0.96;
  let dx = 0, dy = 0, dz = 0;
  let rx = 0, ry = faceY, rz = 0;
  let sx = 1, sy = 1, sz = 1;

  if (role === 'hino') {
    const bounce = Math.abs(Math.sin(t * (combat ? 9.5 : 4.2)));
    dy += bounce * (combat ? 0.24 : 0.08) * active;
    dx += (combat ? Math.sin(t * 5.2) * 0.42 : Math.sin(t * 1.9) * 0.06) * active;
    rz = (combat ? -0.18 + Math.sin(t * 6.5) * 0.14 : Math.sin(t * 2.4) * 0.04) * active;
    rx = (combat ? 0.16 : 0.04) * active;
    sy = 1 + (bounce - 0.5) * 0.07 * active;
    sx = 1 / Math.sqrt(sy);
    if (actor.userData.weapon) {
      const punch = Math.sin(t * (combat ? 12.0 : 4.5));
      actor.userData.weapon.position.x = 0.72 + Math.max(0, punch) * (combat ? 0.58 : 0.12) * active;
      actor.userData.weapon.position.y = 1.24 + (combat ? Math.cos(t * 12.0) * 0.22 : 0.05) * active;
      actor.userData.weapon.rotation.z = t * 5.0 * active;
    }
  } else if (role === 'pofu') {
    dx += Math.sin(t * 2.8) * (combat ? 0.35 : 0.18) * active;
    dy += (0.28 + Math.sin(t * 5.4) * 0.22) * active;
    dz += Math.cos(t * 2.8) * 0.14 * active;
    rz = Math.sin(t * 3.8) * 0.12 * active;
    if (actor.userData.wings) {
      const flap = Math.sin(t * 18.0) * 0.42 * active;
      actor.userData.wings.rotation.y = flap;
    }
    if (actor.userData.weapon) {
      actor.userData.weapon.rotation.z = Math.sin(t * 6.0) * 0.45 * active;
      actor.userData.weapon.rotation.y = t * 3.5 * active;
    }
  } else if (role === 'luna') {
    dy += Math.sin(t * 2.6) * 0.05 * active;
    rz = Math.sin(t * 1.8) * 0.035 * active;
    sy = 1 + Math.sin(t * 2.6) * 0.025 * active;
    if (actor.userData.weapon) {
      actor.userData.weapon.rotation.z = (0.48 + Math.sin(t * (combat ? 5.5 : 2.2)) * 0.26) * active;
    }
  } else if (role === 'gald') {
    const stride = Math.abs(Math.sin(t * (combat ? 6.5 : 2.4)));
    dy += stride * (combat ? 0.12 : 0.03) * active;
    dx += (combat ? Math.sin(t * 3.8) * 0.32 : 0) * active;
    rz = (combat ? -0.10 + Math.sin(t * 4.5) * 0.10 : Math.sin(t * 1.4) * 0.02) * active;
    if (actor.userData.weapon) {
      // Wide overhead / diagonal greatsword cleave!
      const swing = Math.sin(t * (combat ? 6.2 : 1.6));
      actor.userData.weapon.rotation.z = (combat ? -0.45 + swing * 0.95 : -0.22 + swing * 0.08) * active;
      actor.userData.weapon.rotation.x = (combat ? Math.cos(t * 6.2) * 0.35 : 0) * active;
    }
  } else if (role === 'raika') {
    const dash = Math.sin(t * (combat ? 13.5 : 5.2));
    dx += dash * (combat ? 0.65 : 0.14) * active;
    dy += Math.abs(Math.cos(t * (combat ? 13.5 : 5.2))) * (combat ? 0.22 : 0.07) * active;
    rz = -dash * (combat ? 0.22 : 0.06) * active;
    rx = (combat ? 0.14 : 0.04) * active;
  } else if (role === 'garm') {
    dy += Math.sin(t * 2.1) * 0.07 * active;
    rz = Math.sin(t * 1.6) * 0.045 * active;
    ry = faceY + Math.sin(t * 1.2) * 0.08 * active;
  } else if (role === 'null') {
    dy += (0.35 + Math.sin(t * 2.4) * 0.26) * active;
    rz = Math.sin(t * 1.5) * 0.05 * active;
    if (actor.userData.wings) {
      actor.userData.wings.rotation.y = Math.sin(t * 2.2) * 0.22;
      actor.userData.wings.scale.setScalar(1.0 + Math.sin(t * 3.0) * 0.05);
    }
  }

  // Active speaker acting boost (lean forward + cadence bounce)
  if (speaking && stone < 0.5) {
    dy += Math.abs(Math.sin(t * 11.0)) * 0.11;
    rx += 0.09;
    sx *= 1.03; sy *= 1.03; sz *= 1.03;
  }

  // Impact recoil snapback
  if (recoil > 0.01) {
    dx -= Math.sign(Math.cos(ry)) * recoil * 0.35;
    rz += recoil * 0.28;
    sy *= 1 - recoil * 0.12;
    sx *= 1 + recoil * 0.12;
  }

  actor.position.set(baseX + dx, baseY + dy, baseZ + dz);
  actor.rotation.set(rx, ry, rz);
  actor.scale.set(sx, sy, sz);
  if (actor.userData.reiatsu) {
    const rPulse = 1 + Math.sin(t * (combat || speaking ? 14.0 : 4.2)) * (combat || speaking ? 0.16 : 0.05);
    actor.userData.reiatsu.scale.set(rPulse, 1 + (combat ? 0.25 : 0), rPulse);
    actor.userData.reiatsu.rotation.y = t * (combat ? 2.4 : 0.6);
  }
}

function getImpactRecoil(tRaw) {
  let maxR = 0;
  for (const ti of IMPACTS) {
    const dt = tRaw - ti;
    if (dt >= 0 && dt < 0.32) {
      maxR = Math.max(maxR, (1 - dt / 0.32));
    }
  }
  return maxR;
}

function renderAtFrame(frameIdx) {
  const tRaw = frameIdx / FPS;
  const t = applyHitStop(tRaw, FPS, IMPACTS, 2);
  const s = getSceneMeta(tRaw);
  const activeLine = getActiveLine(tRaw);
  const prog = (tRaw - s.start_s) / Math.max(s.end_s - s.start_s, 1e-4);

  // Morph GLSL sky dome smoothly toward current scene palette
  const pal = SKY_PALETTES[s.id] || SKY_PALETTES[1];
  skyUniforms.uTime.value = t;
  skyUniforms.uTopColor.value.lerp(new THREE.Color(pal[0]), 0.08);
  skyUniforms.uMidColor.value.lerp(new THREE.Color(pal[1]), 0.08);
  skyUniforms.uBotColor.value.lerp(new THREE.Color(pal[2]), 0.08);
  skyUniforms.uSwirl.value += (pal[3] - skyUniforms.uSwirl.value) * 0.08;

  // Animate 2,500 GPU particles
  pMat.color.lerp(new THREE.Color(P_COLORS[s.id] || 0xffffff), 0.1);
  const arr = pGeo.attributes.position.array;
  const swirlSpd = s.id === 4 || s.id === 9 ? 2.4 : 0.7;
  for (let i = 0; i < P_COUNT; i++) {
    arr[i * 3 + 1] += 0.018 * pVel[i] * swirlSpd;
    if (arr[i * 3 + 1] > 16) arr[i * 3 + 1] = -0.5;
  }
  pGeo.attributes.position.needsUpdate = true;
  particles.rotation.y = t * (s.id === 8 || s.id === 9 ? 0.18 : 0.04);

  hideAll();
  [hino, luna, gald, raika].forEach((c) => setCharacterStone(c, 0));

  let baseCam = [0, 3.0, 12.2];
  let baseLook = [0, 1.8, -1.5];
  let dutch = 0;

  if (s.id === 1) {
    voidSeed.visible = true;
    voidSeed.position.set(0, 3.2, -5.2);
    voidSeed.scale.setScalar(1.4 + prog * 0.45);
    voidSeed.userData.rim.rotation.z = t * 0.9;
    baseCam = [Math.sin(t * 0.2) * 2.2, 3.4, 12.5 - prog * 3.0];
    baseLook = [0, 3.2, -5.2];
  } else if (s.id === 2) {
    envArena.visible = true;
    hino.visible = pofu.visible = true;
    const cp = Math.abs(Math.sin((t - 24) * 1.65));
    hino.position.set(-3.4 + cp * 2.2, cp > 0.8 ? 0.45 : 0, 0);
    pofu.position.set(3.4 - cp * 2.2, 0.35 + Math.sin(t * 5.2) * 0.28, 0);
    hino.rotation.y = Math.PI * 0.5;
    pofu.rotation.y = -Math.PI * 0.5;
    animateCape(hino.userData.cape, t, 0);
    if (cp > 0.72) {
      shockRings[0].visible = true;
      shockRings[0].position.set(0, 1.5, 0.2);
      shockRings[0].scale.setScalar(0.8 + (cp - 0.72) * 10);
    }
  } else if (s.id === 3) {
    envArena.visible = voidSeed.visible = true;
    voidSeed.position.set(0, 5.1, -3.5);
    voidSeed.userData.rim.rotation.z = t * 1.4;
    luna.visible = gald.visible = hino.visible = pofu.visible = true;
    luna.position.set(-5.2, 0, 0);
    gald.position.set(-3.5, 0, 0);
    hino.position.set(-1.8, 0, 0);
    pofu.position.set(-0.2, 0.25, 0);
    voidlings.forEach((v, idx) => {
      v.visible = true;
      v.position.set(2.2 + idx * 0.9, 1.7 + Math.sin(t * 3.4 + idx) * 0.55, -1.2 + (idx % 3) * 0.8);
    });
    if (t >= 87.0) {
      garm.visible = true;
      garm.position.set(4.5, 0, 0.4);
      garm.rotation.y = -Math.PI * 0.4;
    }
    dutch = dutchAngle(tRaw, 64.5, 100.0, 5.5);
  } else if (s.id === 4) {
    envArena.visible = voidSeed.visible = true;
    voidSeed.position.set(0, 2.8, -1.2);
    voidSeed.scale.setScalar(1.6 + prog * 9.0);
    shockRings[1].visible = true;
    shockRings[1].position.set(0, 2.8, -1.2);
    shockRings[1].scale.setScalar(1.2 + prog * 14.0);
    dutch = dutchAngle(tRaw, 100.0, 114.0, 8.5);
  } else if (s.id === 5) {
    envRuins.visible = true;
    envRuins.userData.portal.rotation.z = t * 0.45;
    hino.visible = pofu.visible = true;
    hino.position.set(-1.5, 0, 0);
    pofu.position.set(1.0, 0.2 + Math.sin(t * 3.2) * 0.16, 0);
    if (t >= 131.0) {
      luna.visible = gald.visible = true;
      luna.position.set(-3.7, 0, 0);
      gald.position.set(-5.5, 0, 0);
    }
  } else if (s.id === 6) {
    envRuins.visible = true;
    gald.visible = luna.visible = hino.visible = pofu.visible = true;
    gald.position.set(-5.4, 0, 0);
    luna.position.set(-3.8, 0, 0);
    hino.position.set(-2.2, 0, 0);
    pofu.position.set(-0.7, 0.25, 0);
    if (t >= 157.0) {
      raika.visible = true;
      raika.position.set(1.4, Math.abs(Math.sin(t * 8)) * 0.12, 0);
      animateCape(raika.userData.cape, t, 0);
    }
    if (t >= 169.5 && t <= 181.5) {
      garm.visible = true;
      garm.position.set(4.5, 0, 0);
    }
    if (t >= 157.0 && t <= 159.0) {
      shockRings[2].visible = true;
      shockRings[2].position.set(1.4, 1.4, 0);
      shockRings[2].scale.setScalar(0.8 + (t - 157.0) * 6.5);
    }
  } else if (s.id === 7) {
    envFortress.visible = true;
    envFortress.userData.gate.scale.z = 1.0 + Math.max(0, (t - 239.0) * 1.4);
    gald.visible = luna.visible = hino.visible = raika.visible = pofu.visible = true;
    gald.position.set(-6.0, 0, 0);
    luna.position.set(-4.3, 0, 0);
    hino.position.set(-2.6, 0, 0);
    raika.position.set(-1.0, 0, 0);
    pofu.position.set(0.6, 0.28, 0);
    [gald, luna, hino, raika].forEach((c) => animateCape(c.userData.cape, t, 0));
    voidlings.forEach((v, idx) => {
      v.visible = t < 239.0;
      v.position.set(3.2 + (idx % 3) * 1.1, 1.4 + Math.floor(idx / 3) * 1.0 + Math.sin(t * 4 + idx) * 0.25, 0);
    });
  } else if (s.id === 8 || s.id === 9) {
    envThrone.visible = true;
    envThrone.userData.rings.forEach((r, idx) => {
      r.rotation.z = t * (0.3 + idx * 0.16) * (idx % 2 === 0 ? 1 : -1);
    });
    envThrone.userData.shards.forEach((sh, idx) => {
      sh.rotation.y = t * 0.6 + idx;
      sh.position.y = 1.8 + (idx % 4) * 1.3 + Math.sin(t * 2.2 + idx) * 0.35;
    });
    luna.visible = raika.visible = gald.visible = hino.visible = pofu.visible = true;
    luna.position.set(-5.8, 0, 0);
    raika.position.set(-4.2, 0, 0);
    gald.position.set(-2.6, 0, 0);
    hino.position.set(-1.0, 0, 0);
    pofu.position.set(0.6, 0.32 + Math.sin(t * 4.2) * 0.2, 0);

    const stone = s.id === 8
      ? (t < 262.2 ? 0 : Math.min(1, (t - 262.2) / 0.6))
      : Math.max(0, 1 - Math.max(0, (t - 291.0) / 0.6));
    [luna, raika, gald, hino].forEach((c) => {
      setCharacterStone(c, stone);
      animateCape(c.userData.cape, t, stone);
    });

    if (t < 316.5) {
      nullKing.visible = true;
      nullKing.position.set(4.6, 0.3 + Math.sin(t * 2.2) * 0.25, -0.5);
    }
    // 4 hero convergence beams feeding into Pofu's wand!
    if (s.id === 9 && t >= 303.0 && t <= 316.5) {
      [-5.8, -4.2, -2.6, -1.0].forEach((hx, idx) => {
        convBeams[idx].visible = true;
        convBeams[idx].position.set((hx + 0.6) * 0.5, 1.5, 0);
        convBeams[idx].scale.set(Math.abs(0.6 - hx), 0.28, 0.28);
      });
    }
    // Colossal Stardust Break beam!
    if (s.id === 9 && t >= 309.5 && t <= 316.8) {
      breakBeam.visible = true;
      breakBeam.position.set(2.9, 1.55, 0);
      breakBeam.scale.set(5.8, 1.5 + Math.sin(t * 24) * 0.45, 1.5);
      shockRings[0].visible = true;
      shockRings[0].position.set(4.5, 1.55, 0);
      shockRings[0].scale.setScalar(1.2 + Math.sin(t * 14) * 0.8 + 1.5);
    }
    dutch = s.id === 8 ? dutchAngle(tRaw, 243.0, 287.0, 4.5) : 0;
  } else {
    envArena.visible = true;
    gald.visible = luna.visible = raika.visible = hino.visible = pofu.visible = true;
    gald.position.set(-4.6, Math.abs(Math.sin(t * 4.5)) * 0.16, 0);
    luna.position.set(-2.7, 0, 0);
    raika.position.set(-0.9, Math.abs(Math.sin(t * 5.2 + 1)) * 0.18, 0);
    hino.position.set(0.9, Math.abs(Math.sin(t * 4.8 + 2)) * 0.2, 0);
    pofu.position.set(2.6, 0.35 + Math.sin(t * 4.5) * 0.25, 0);
    [gald, luna, raika, hino].forEach((c) => animateCape(c.userData.cape, t, 0));
    baseCam = [0, 3.2, 12.2 + prog * 2.8];
  }

  // Expressive alive character acting & combat choreography across all scenes
  const spkRole = activeLine ? (SPEAKER_MAP[activeLine.speaker] || '') : '';
  const recoil = getImpactRecoil(tRaw);
  const isCombat = (s.id === 2 || s.id === 4 || s.id === 7 || s.id === 9);
  const curStone = s.id === 8 ? (t < 262.2 ? 0 : Math.min(1, (t - 262.2) / 0.6)) : (s.id === 9 ? Math.max(0, 1 - Math.max(0, (t - 291.0) / 0.6)) : 0);
  if (hino.visible) animateActor(hino, 'hino', t, { baseX: hino.position.x, baseY: hino.position.y, baseZ: hino.position.z, faceY: Math.PI * 0.45, combat: isCombat, speaking: spkRole === 'hino', stone: curStone, recoil });
  if (pofu.visible) animateActor(pofu, 'pofu', t, { baseX: pofu.position.x, baseY: pofu.position.y, baseZ: pofu.position.z, faceY: s.id === 2 ? -Math.PI * 0.45 : Math.PI * 0.35, combat: isCombat, speaking: spkRole === 'pofu', stone: 0, recoil: recoil * 0.6 });
  if (luna.visible) animateActor(luna, 'luna', t, { baseX: luna.position.x, baseY: luna.position.y, baseZ: luna.position.z, faceY: Math.PI * 0.38, combat: isCombat, speaking: spkRole === 'luna', stone: curStone, recoil: recoil * 0.5 });
  if (gald.visible) animateActor(gald, 'gald', t, { baseX: gald.position.x, baseY: gald.position.y, baseZ: gald.position.z, faceY: Math.PI * 0.42, combat: isCombat, speaking: spkRole === 'gald', stone: curStone, recoil: recoil * 0.7 });
  if (raika.visible) animateActor(raika, 'raika', t, { baseX: raika.position.x, baseY: raika.position.y, baseZ: raika.position.z, faceY: Math.PI * 0.40, combat: isCombat, speaking: spkRole === 'raika', stone: curStone, recoil: recoil * 0.8 });
  if (garm.visible) animateActor(garm, 'garm', t, { baseX: garm.position.x, baseY: garm.position.y, baseZ: garm.position.z, faceY: -Math.PI * 0.42, combat: isCombat, speaking: spkRole === 'garm', stone: 0, recoil: recoil * 0.5 });
  if (nullKing.visible) animateActor(nullKing, 'null', t, { baseX: nullKing.position.x, baseY: nullKing.position.y, baseZ: nullKing.position.z, faceY: -Math.PI * 0.35, combat: isCombat, speaking: spkRole === 'null', stone: 0, recoil: recoil * 0.4 });

  // Animate 3D Void Seed second ring
  if (voidSeed.visible && voidSeed.userData.rim2) {
    voidSeed.userData.rim2.rotation.z = -t * 1.6;
  }

  // Animate 3D Slash Ribbons on combat impacts & cut-ins!
  for (const ti of IMPACTS) {
    const dt = tRaw - ti;
    if (dt >= 0 && dt < 0.45) {
      const p = dt / 0.45;
      const sc = 0.65 + p * 1.85;
      slashRed.visible = true;
      slashRed.position.set(1.2, 1.8, 0.4);
      slashRed.rotation.set(0.25, 0.15, -0.7 + p * 2.4);
      slashRed.scale.setScalar(sc);

      slashCyan.visible = (s.id === 7 || s.id === 9 || ti >= 215);
      slashCyan.position.set(-0.6, 1.6, 0.5);
      slashCyan.rotation.set(-0.35, 0.25, 1.9 - p * 2.8);
      slashCyan.scale.setScalar(sc * 0.85);
      break;
    }
  }
  if (s.id === 2 || s.id === 7) {
    const pulse = (t * 2.4) % 1.0;
    if (pulse < 0.35) {
      slashGold.visible = true;
      slashGold.position.set(s.id === 2 ? 0.0 : 2.1, 1.6, 0.2);
      slashGold.rotation.set(0.2, 0, -1.2 + pulse * 6.0);
      slashGold.scale.setScalar(0.55 + pulse * 2.6);
    }
  }

  // Animate crackling 3D Lightning Arcs
  if (raika.visible && (s.id === 6 || s.id === 7 || s.id === 9)) {
    lightningArcs[0].visible = true;
    updateLightningArc(lightningArcs[0], [raika.position.x - 0.6, raika.position.y + 1.8, raika.position.z], [raika.position.x + 0.9, raika.position.y + 0.8, raika.position.z + 0.3], t, 0.65);
    if (s.id === 7) {
      lightningArcs[1].visible = true;
      updateLightningArc(lightningArcs[1], [raika.position.x, raika.position.y + 1.4, 0], [3.6, 1.8, 0], t + 0.4, 0.85);
    }
  }
  if (nullKing.visible && (s.id === 8 || s.id === 9)) {
    lightningArcs[2].visible = true;
    updateLightningArc(lightningArcs[2], [nullKing.position.x - 1.5, nullKing.position.y + 3.2, -0.4], [nullKing.position.x + 1.5, nullKing.position.y + 1.1, -0.2], t, 0.95);
    lightningArcs[3].visible = (s.id === 9 && t >= 303.0 && t <= 316.8);
    if (lightningArcs[3].visible) {
      updateLightningArc(lightningArcs[3], [0.6, 1.6, 0], [nullKing.position.x, 1.9, 0], t * 1.6, 1.15);
    }
  }

  // Animate Shunpo (瞬歩) Character Afterimage Trails during high-speed battle!
  updateAfterimages(afterHino, hino.position, 1, hino.visible && (s.id === 2 || s.id === 7), t);
  updateAfterimages(afterRaika, raika.position, 1, raika.visible && (s.id === 6 || s.id === 7 || s.id === 9), t);
  updateAfterimages(afterGald, gald.position, 1, gald.visible && (s.id === 7 || s.id === 9), t);

  // BLEACH-style 6-shot extreme cinematography director (2.8s snappy cut cadence!)
  let shotFov = 48;
  const cutSlot = Math.floor(tRaw / 2.8) % 6;
  const cutLocal = (tRaw % 2.8) / 2.8;
  const snapZoom = 1 - Math.exp(-cutLocal * 9.0);

  if (s.id === 9 && tRaw >= 303.0 && tRaw <= 317.0) {
    // 360° Orbiting Bullet-Time Climax Shot around heroes & Null!
    const ang = (tRaw - 303.0) * 0.42;
    const dist = 10.5 + Math.sin((tRaw - 303.0) * 0.8) * 1.8;
    baseCam = [Math.sin(ang) * dist, 2.4 + Math.cos(ang * 2) * 0.9, Math.cos(ang) * dist];
    baseLook = [1.4, 1.9, -0.2];
    shotFov = 62;
    dutch += Math.sin(ang * 2) * 0.18;
  } else if (activeLine && s.id !== 1 && s.id !== 4) {
    const [fx, fy] = speakerFocusOffset(activeLine.speaker);
    if (cutSlot === 0) {
      // Wide anamorphic establishing
      shotFov = 60;
      dutch += -0.06;
    } else if (cutSlot === 1) {
      // Iconic BLEACH worm's-eye low-angle hero shot looking UP against sky!
      baseCam = [fx * 0.72, 0.72, 6.2 - snapZoom * 0.6];
      baseLook = [fx * 0.78, fy + 0.55, 0];
      shotFov = 58;
      dutch += -0.20; // ~ -11.5° dramatic diagonal!
    } else if (cutSlot === 2) {
      // Compressed 85mm telephoto face/eye close-up
      baseCam = [fx * 0.88, fy + 0.18, 5.4 - snapZoom * 0.5];
      baseLook = [fx * 0.86, fy + 0.08, 0];
      shotFov = 31;
      dutch += 0.08;
    } else if (cutSlot === 3) {
      // Extreme diagonal over-the-shoulder duel framing
      baseCam = [fx * 0.35 + 3.2, 1.85, 7.6];
      baseLook = [fx * 0.5, fy - 0.15, -0.4];
      shotFov = 52;
      dutch += 0.25; // ~ +14.3° aggressive Dutch tilt!
    } else if (cutSlot === 4) {
      // Steep high-angle tactical crash shot
      baseCam = [fx * 0.45 - 2.4, 6.1, 8.8 - snapZoom * 1.1];
      baseLook = [fx * 0.3, 1.4, -0.6];
      shotFov = 68;
      dutch += -0.14;
    } else {
      // Dynamic lateral whip-orbit crash sweep
      const sweep = (cutLocal - 0.5) * 4.8;
      baseCam = [fx * 0.5 + sweep, 2.25, 8.2 - snapZoom * 0.7];
      baseLook = [fx * 0.5, fy, 0];
      shotFov = 56;
      dutch += sweep * 0.04;
    }
  }

  camera.fov = fovPunch(shotFov, tRaw, IMPACTS, 16, 8.2);
  camera.updateProjectionMatrix();
  const sh = impactShake(tRaw, IMPACTS, 0.36, 8.8);
  camera.position.set(baseCam[0] + sh.x, baseCam[1] + sh.y, baseCam[2]);
  camera.lookAt(baseLook[0], baseLook[1], baseLook[2]);
  camera.rotation.z += dutch;

  composer.render();
  drawHUD(tRaw, s, activeLine);
}

window.__renderFrame = renderAtFrame;

let playing = true;
let curTime = 0;
let lastTs = performance.now();

window.__seek = (sec) => {
  curTime = Math.max(0, Math.min(master.duration_s - 0.05, Number(sec) || 0));
  renderAtFrame(Math.floor(curTime * FPS));
};
window.__setPlaying = (flag) => {
  playing = Boolean(flag);
  lastTs = performance.now();
};
window.__toggleAudio = () => audioEngine.toggle();
window.__setVolume = (v) => audioEngine.setVolume(v);
window.__getState = () => ({ curTime, duration: master.duration_s, playing, audioEnabled: audioEngine.enabled, scene: getSceneMeta(curTime) });

function animate(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  if (playing) {
    curTime = (curTime + dt) % master.duration_s;
  }
  renderAtFrame(Math.floor(curTime * FPS));
  audioEngine.update(curTime, getSceneMeta(curTime), playing);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
