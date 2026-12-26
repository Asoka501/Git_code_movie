/**
 * Full 10-Scene 3D Toon Director for 星屑ブロウル ～虚空の使者～ v2
 * Driven 1:1 by ../dialogue_master.json (96.0s @ 24fps).
 * Exposes window.__renderFrame(frameIdx) for deterministic PNG capture.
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
  buildStarfield, buildArenaEnv, buildRuinsEnv, buildFortressEnv, buildThroneEnv,
} from './environments3d.js';
import { createVoidSeed, createShockwaveRing, createEnergyBeam } from './vfx3d.js';
import { fovPunch, dutchAngle, applyHitStop, impactShake } from './easing.js';
import { MovieAudioEngine } from './audio_engine.js';

const W = 1280;
const H = 720;

const master = await fetch('../dialogue_master.json').then((r) => r.json());
const FPS = master.fps;
const IMPACTS = master.impacts_s;
const audioEngine = new MovieAudioEngine(master);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090414);
scene.fog = new THREE.FogExp2(0x120722, 0.025);

const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.getElementById('stage').appendChild(renderer.domElement);

const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
hudCanvas.width = W;
hudCanvas.height = H;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.78, 0.55, 0.74);
composer.addPass(bloomPass);

// Lighting rig (warm key + cool violet rim)
const keyLight = new THREE.DirectionalLight(0xffe0b2, 2.3);
keyLight.position.set(10, 14, 12);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x9b5cff, 1.85);
rimLight.position.set(-10, 6, -8);
scene.add(rimLight);
const ambLight = new THREE.AmbientLight(0x3a2e5c, 1.15);
scene.add(ambLight);

// Environments
const stars = buildStarfield(720, 95);
scene.add(stars);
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
const voidlings = Array.from({ length: 5 }, () => createVoidling());
scene.add(hino, pofu, luna, gald, raika, garm, nullKing, ...voidlings);

// VFX
const voidSeed = createVoidSeed();
const shockRing = createShockwaveRing(0xffe48a);
const breakBeam = createEnergyBeam(0xffe875);
scene.add(voidSeed, shockRing, breakBeam);

function getSceneMeta(t) {
  for (const s of master.scenes) {
    if (t >= s.start_s && t < s.end_s) return s;
  }
  return master.scenes[master.scenes.length - 1];
}

function hideAll() {
  envArena.visible = envRuins.visible = envFortress.visible = envThrone.visible = false;
  hino.visible = pofu.visible = luna.visible = gald.visible = raika.visible = false;
  garm.visible = nullKing.visible = voidSeed.visible = false;
  shockRing.visible = breakBeam.visible = false;
  voidlings.forEach((v) => { v.visible = false; });
}

function drawHUD(t, s) {
  hctx.clearRect(0, 0, W, H);

  // Subtle Cinemascope bars (open gate during Scene 9 climax!)
  const barRatio = s.id === 9 ? Math.max(0, 0.08 * (1 - Math.min(1, (t - s.start_s) * 0.4))) : 0.08;
  const barH = Math.round(H * barRatio);
  if (barH > 0) {
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, W, barH);
    hctx.fillRect(0, H - barH, W, barH);
  }

  // Title card (4.5 - 7.8s)
  if (t >= 14.5 && t <= 22.8) {
    const a = Math.min(1, (t - 14.5) / 0.8) * Math.min(1, (22.8 - t) / 0.8);
    hctx.save();
    hctx.globalAlpha = a;
    hctx.textAlign = 'center';
    hctx.fillStyle = '#ffe89e';
    hctx.font = 'bold 78px "Noto Serif CJK JP", serif';
    hctx.fillText('星屑ブロウル', W / 2, H * 0.48);
    hctx.fillStyle = '#efe0ff';
    hctx.font = 'bold 30px "Noto Serif CJK JP", serif';
    hctx.fillText('〜 虚空の使者 〜', W / 2, H * 0.58);
    hctx.restore();
  }

  // Special-move diagonal cut-ins
  for (const c of master.cutins) {
    if (t >= c.start_s && t <= c.end_s) {
      const p = (t - c.start_s) / (c.end_s - c.start_s);
      const a = p < 0.2 ? p / 0.2 : (p > 0.8 ? (1 - p) / 0.2 : 1);
      hctx.save();
      hctx.globalAlpha = a * 0.92;
      hctx.fillStyle = `rgb(${c.color_rgb[0] * 0.65},${c.color_rgb[1] * 0.65},${c.color_rgb[2] * 0.65})`;
      hctx.beginPath();
      hctx.moveTo(0, H * 0.28);
      hctx.lineTo(W, H * 0.20);
      hctx.lineTo(W, H * 0.36);
      hctx.lineTo(0, H * 0.44);
      hctx.closePath();
      hctx.fill();
      hctx.fillStyle = '#fff';
      hctx.textAlign = 'center';
      hctx.font = 'bold 58px "Noto Serif CJK JP", serif';
      hctx.fillText(c.title_jp, W * 0.5, H * 0.34);
      hctx.fillStyle = '#ffeaa8';
      hctx.font = '18px "Noto Sans CJK JP", sans-serif';
      hctx.fillText(c.subtitle_en, W * 0.5, H * 0.39);
      hctx.restore();
    }
  }

  // End card
  if (t >= 340.5) {
    const a = Math.min(1, (t - 340.5) / 1.0);
    hctx.save();
    hctx.globalAlpha = a;
    hctx.textAlign = 'center';
    hctx.fillStyle = '#fff0b8';
    hctx.font = 'bold 80px "Noto Serif CJK JP", serif';
    hctx.fillText('THE END', W / 2, H * 0.39);
    hctx.fillStyle = '#ffffff';
    hctx.font = 'bold 26px "Noto Serif CJK JP", serif';
    hctx.fillText('星屑ブロウル 〜 虚空の使者 〜', W / 2, H * 0.49);
    hctx.restore();
  }

  // Master-clock subtitles
  for (const line of master.lines) {
    if (t >= line.start_s && t <= line.end_s) {
      const a = Math.min(1, (t - line.start_s) / 0.16) * Math.min(1, (line.end_s - t) / 0.16);
      const col = `rgb(${line.speaker_color_rgb.join(',')})`;
      hctx.save();
      hctx.globalAlpha = a;
      hctx.font = '22px "Noto Sans CJK JP", sans-serif';
      const tw = hctx.measureText(line.text).width;
      const sw = hctx.measureText(line.speaker).width;
      const bw = sw + tw + 60;
      const bx = (W - bw) / 2;
      const by = H * 0.86;
      hctx.fillStyle = 'rgba(8,6,18,0.82)';
      hctx.fillRect(bx, by, bw, 44);
      hctx.fillStyle = col;
      hctx.fillRect(bx + 6, by + 8, 5, 28);
      hctx.fillText(line.speaker, bx + 20, by + 29);
      hctx.fillStyle = '#f8f8ff';
      hctx.fillText(line.text, bx + 34 + sw, by + 29);
      hctx.restore();
      break;
    }
  }
}

function renderAtFrame(frameIdx) {
  const tRaw = frameIdx / FPS;
  const t = applyHitStop(tRaw, FPS, IMPACTS, 2);
  const s = getSceneMeta(tRaw);
  const prog = (tRaw - s.start_s) / Math.max(s.end_s - s.start_s, 1e-4);

  hideAll();
  stars.rotation.y = t * 0.02;

  // Reset stone state by default
  [hino, luna, gald, raika].forEach((c) => setCharacterStone(c, 0));

  let camPos = [0, 3.0, 12.2];
  let camLook = [0, 1.8, -1.5];
  let dutch = 0;

  if (s.id === 1) {
    scene.background.setHex(0x070312);
    voidSeed.visible = true;
    voidSeed.position.set(0, 3.4, -5.0);
    voidSeed.scale.setScalar(1.3 + prog * 0.35);
    voidSeed.userData.rim.rotation.z = t * 0.8;
    camPos = [0, 3.4, 11.5 - prog * 1.8];
    camLook = [0, 3.2, -5.0];
  } else if (s.id === 2) {
    scene.background.setHex(0x3a527a);
    envArena.visible = true;
    hino.visible = pofu.visible = true;
    const cp = Math.abs(Math.sin((t - 24) * 1.1));
    hino.position.set(-3.2 + cp * 1.9, 0, 0);
    pofu.position.set(3.2 - cp * 1.9, 0.25 + Math.sin(t * 5) * 0.22, 0);
    hino.rotation.y = Math.PI * 0.5;
    pofu.rotation.y = -Math.PI * 0.5;
    animateCape(hino.userData.cape, t, 0);
    if (cp > 0.72) {
      shockRing.visible = true;
      shockRing.position.set(0, 1.4, 0.2);
      shockRing.scale.setScalar(0.8 + (cp - 0.72) * 8.0);
    }
  } else if (s.id === 3) {
    scene.background.setHex(0x1f092c);
    envArena.visible = voidSeed.visible = true;
    voidSeed.position.set(0, 5.2, -3.5);
    voidSeed.userData.rim.rotation.z = t * 1.3;
    luna.visible = gald.visible = hino.visible = pofu.visible = true;
    luna.position.set(-5.2, 0, 0);
    gald.position.set(-3.5, 0, 0);
    hino.position.set(-1.8, 0, 0);
    pofu.position.set(-0.2, 0.2, 0);
    voidlings.forEach((v, idx) => {
      v.visible = true;
      v.position.set(2.4 + idx * 1.0, 1.8 + Math.sin(t * 3 + idx) * 0.45, -1 + (idx % 2));
    });
    if (t >= 87.5) {
      garm.visible = true;
      garm.position.set(4.5, 0, 0.5);
      garm.rotation.y = -Math.PI * 0.4;
    }
    dutch = dutchAngle(tRaw, 64.5, 100.0, 5.5);
  } else if (s.id === 4) {
    scene.background.setHex(0x160322);
    envArena.visible = voidSeed.visible = true;
    voidSeed.position.set(0, 2.8, -1.5);
    voidSeed.scale.setScalar(1.5 + prog * 7.5);
    dutch = dutchAngle(tRaw, 100.0, 114.0, 8.0);
  } else if (s.id === 5) {
    scene.background.setHex(0x0b1026);
    envRuins.visible = true;
    envRuins.userData.portal.rotation.z = t * 0.4;
    hino.visible = pofu.visible = true;
    hino.position.set(-1.4, 0, 0);
    pofu.position.set(1.0, 0.2 + Math.sin(t * 3) * 0.15, 0);
    if (t >= 134.0) {
      luna.visible = gald.visible = true;
      luna.position.set(-3.6, 0, 0);
      gald.position.set(-5.4, 0, 0);
    }
  } else if (s.id === 6) {
    scene.background.setHex(0x10142e);
    envRuins.visible = true;
    gald.visible = luna.visible = hino.visible = pofu.visible = true;
    gald.position.set(-5.4, 0, 0);
    luna.position.set(-3.8, 0, 0);
    hino.position.set(-2.2, 0, 0);
    pofu.position.set(-0.7, 0.25, 0);
    if (t >= 157.0) {
      raika.visible = true;
      raika.position.set(1.4, 0, 0);
      animateCape(raika.userData.cape, t, 0);
    }
    if (t >= 169.5 && t <= 181.5) {
      garm.visible = true;
      garm.position.set(4.5, 0, 0);
    }
  } else if (s.id === 7) {
    scene.background.setHex(0x4a2438);
    envFortress.visible = true;
    envFortress.userData.gate.scale.z = 1.0 + Math.max(0, (t - 239.0) * 1.2);
    gald.visible = luna.visible = hino.visible = raika.visible = pofu.visible = true;
    gald.position.set(-6.0, 0, 0);
    luna.position.set(-4.3, 0, 0);
    hino.position.set(-2.6, 0, 0);
    raika.position.set(-1.0, 0, 0);
    pofu.position.set(0.6, 0.25, 0);
    voidlings.forEach((v, idx) => {
      v.visible = t < 239.0;
      v.position.set(3.2 + (idx % 3) * 1.1, 1.5 + Math.floor(idx / 3) * 1.1, 0);
    });
  } else if (s.id === 8 || s.id === 9) {
    scene.background.setHex(s.id === 9 && t > 309 ? 0x3b2458 : 0x0b0318);
    envThrone.visible = true;
    envThrone.userData.rings.forEach((r, idx) => {
      r.rotation.z = t * (0.28 + idx * 0.14) * (idx % 2 === 0 ? 1 : -1);
    });
    envThrone.userData.shards.forEach((sh, idx) => {
      sh.rotation.y = t * 0.5 + idx;
      sh.position.y = 1.8 + (idx % 4) * 1.3 + Math.sin(t * 2 + idx) * 0.35;
    });

    luna.visible = raika.visible = gald.visible = hino.visible = pofu.visible = true;
    luna.position.set(-5.8, 0, 0);
    raika.position.set(-4.2, 0, 0);
    gald.position.set(-2.6, 0, 0);
    hino.position.set(-1.0, 0, 0);
    pofu.position.set(0.6, 0.3 + Math.sin(t * 4) * 0.2, 0);

    const stone = s.id === 8
      ? (t < 262.2 ? 0 : Math.min(1, (t - 262.2) / 0.6))
      : Math.max(0, 1 - Math.max(0, (t - 291.0) / 0.6));
    [luna, raika, gald, hino].forEach((c) => {
      setCharacterStone(c, stone);
      animateCape(c.userData.cape, t, stone);
    });

    if (t < 316.5) {
      nullKing.visible = true;
      nullKing.position.set(4.5, 0.3 + Math.sin(t * 2.2) * 0.25, -0.5);
    }
    if (s.id === 9 && t >= 309.5 && t <= 316.8) {
      breakBeam.visible = true;
      breakBeam.position.set(2.9, 1.5, 0);
      breakBeam.scale.set(5.4, 1.2 + Math.sin(t * 20) * 0.35, 1.2);
    }
    dutch = s.id === 8 ? dutchAngle(tRaw, 243.0, 287.0, 4.5) : 0;
  } else {
    scene.background.setHex(0xc98256);
    envArena.visible = true;
    gald.visible = luna.visible = raika.visible = hino.visible = pofu.visible = true;
    gald.position.set(-4.6, 0, 0);
    luna.position.set(-2.7, 0, 0);
    raika.position.set(-0.9, 0, 0);
    hino.position.set(0.9, 0, 0);
    pofu.position.set(2.6, 0.3 + Math.sin(t * 4.5) * 0.22, 0);
    [gald, luna, raika, hino].forEach((c) => animateCape(c.userData.cape, t, 0));
    camPos = [0, 3.2, 12.2 + prog * 2.6];
  }

  // Camera language: FOV punch + damped impact shake + Dutch angle
  camera.fov = fovPunch(46, tRaw, IMPACTS, 12, 7.5);
  camera.updateProjectionMatrix();
  const sh = impactShake(tRaw, IMPACTS, 0.32, 8.8);
  camera.position.set(camPos[0] + sh.x, camPos[1] + sh.y, camPos[2]);
  camera.lookAt(camLook[0], camLook[1], camLook[2]);
  camera.rotation.z += dutch;

  composer.render();
  drawHUD(tRaw, s);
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
