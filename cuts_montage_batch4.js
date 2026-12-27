// =========================================================================
// BATCH 4 MONTAGE 3D VFX WORLDS (V7 — 4 NEW WORLDS / 11 SIGNATURE SHOTS)
// 1. buildCutAncientTomeChamber — 0:38 Calamity Tome & Candles / 0:45 Peeking Man
// 2. buildCutRoyalSanctum       — 1:14 Zelda Palm Flame / 1:17 Triforce Book / 1:25 Throne Hall
// 3. buildCutHyruleTribes       — 1:36 Gorons / 1:40 Rito Flight / 1:43 Ocarina Link
// 4. buildCutBattleMontage      — 1:32 Courage Sword / 1:55 Zelda Bow / 1:57 Moblin Raid / 2:03 Duel
// =========================================================================

import * as THREE from 'three';
import {
  getSharedPBR,
  cloneTiledPBR,
  createWeatheredStoneMaterial,
  createVolumetricSkyDome,
  bakeSkyEnvironment,
  createVolumetricGodRay,
  createBokehParticles,
} from './materials_vfx.js?v=5.0';
import { createMasterSwordMesh, createDisplacedBoulder, createMistPlane } from './cuts_overworld.js?v=7.0';
import {
  createNaturalCarvedRockMaterial,
  createFireFlames,
  createSmokePlume,
} from './cuts_drama_batch2.js?v=7.0';

function makeCanvasTexture(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// =========================================================================
// NEW WORLD 1: ANCIENT CALAMITY TOME, CANDLE ALTAR & PEEPING MAN AT THE DOOR
// =========================================================================
export function buildCutAncientTomeChamber(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(0x090608), 0.042);

  const sky = createVolumetricSkyDome({
    sunDir: new THREE.Vector3(0.2, 0.3, -0.9).normalize(),
    zenithCol: new THREE.Color(0x050307),
    horizonCol: new THREE.Color(0x1a0b08),
    sunCol: new THREE.Color(0xff9244),
    cloudCol: new THREE.Color(0x180e10),
    cloudShadowCol: new THREE.Color(0x040204),
    cloudCoverage: 0.4,
    cloudSpeed: 0.006,
    radius: 140,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.35;

  const pbr = getSharedPBR();
  const stoneMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x423a38),
    mossColor: new THREE.Color(0x1b1d18),
    mossStrength: 0.18,
    aoHeight: 2.0,
    aoBaseY: 0,
    tileX: 4,
    tileY: 3,
    roughness: 0.88,
  });
  const woodMat = cloneTiledPBR(pbr.ancientBark, 2, 3, {
    color: new THREE.Color(0x3a2417),
    roughness: 0.82,
  });
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xe8d7b2, roughness: 0.62 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x202228, roughness: 0.42, metalness: 0.82 });

  scene.add(new THREE.HemisphereLight(0x4e3022, 0x0a0709, 0.45));

  // Vaulted stone chamber floor & back wall
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), stoneMat);
  floor.rotation.x = -Math.PI * 0.5;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 1.2), stoneMat);
  backWall.position.set(0, 6, -8.5);
  scene.add(backWall);

  // --- Zone A (Center): Stone Lectern, Open Calamity Tome & 12 Flickering Candles ---
  const altar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 2.2), stoneMat);
  altar.position.set(0, 0.675, 0);
  scene.add(altar);

  const calamityTex = makeCanvasTexture(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#c8a978');
    bg.addColorStop(0.5, '#b6925c');
    bg.addColorStop(1, '#9b7746');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Parchment center fold crease & aged border
    const crease = ctx.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
    crease.addColorStop(0, 'rgba(40,22,8,0)');
    crease.addColorStop(0.5, 'rgba(32,16,6,0.68)');
    crease.addColorStop(1, 'rgba(40,22,8,0)');
    ctx.fillStyle = crease;
    ctx.fillRect(w * 0.46, 0, w * 0.08, h);

    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, w * 0.45, h - 52);
    ctx.strokeRect(w * 0.525, 26, w * 0.45, h - 52);

    // Left page: Ancient Hylian script lines & crimson omen seal
    ctx.fillStyle = '#381e0e';
    for (let y = 74; y < h - 90; y += 28) {
      ctx.fillRect(60, y, 280 + ((y * 17) % 90), 7);
    }
    ctx.strokeStyle = '#8b1a14';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.25, h * 0.72, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Right page: Calamity Beast silhouette, Blood Moon & swirling Malice flames
    ctx.fillStyle = '#8f1812';
    ctx.beginPath();
    ctx.arc(w * 0.75, h * 0.28, 66, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1d0d0b';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.84);
    ctx.quadraticCurveTo(w * 0.65, h * 0.44, w * 0.75, h * 0.42);
    ctx.quadraticCurveTo(w * 0.85, h * 0.44, w * 0.92, h * 0.84);
    ctx.closePath();
    ctx.fill();

    // Beast horns & glowing eyes
    ctx.strokeStyle = '#1d0d0b';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.70, h * 0.46);
    ctx.quadraticCurveTo(w * 0.62, h * 0.28, w * 0.67, h * 0.16);
    ctx.moveTo(w * 0.80, h * 0.46);
    ctx.quadraticCurveTo(w * 0.88, h * 0.28, w * 0.83, h * 0.16);
    ctx.stroke();

    ctx.fillStyle = '#ff6a1c';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.52, 7, 0, Math.PI * 2);
    ctx.arc(w * 0.78, h * 0.52, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  const tomeGrp = new THREE.Group();
  tomeGrp.position.set(0, 1.44, 0.15);
  tomeGrp.rotation.x = 0.24;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.04), woodMat);
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.10, 0.96),
    new THREE.MeshStandardMaterial({ map: calamityTex, roughness: 0.78 })
  );
  pages.position.y = 0.05;
  tomeGrp.add(cover, pages);
  scene.add(tomeGrp);

  // 12 Wax Candles around altar with flickering flames
  const candleFlames = [];
  const candleSpecs = [
    [-1.25, -0.55, 0.55], [-0.92, -0.68, 0.78], [-1.42, -0.22, 0.42],
    [1.22, -0.52, 0.62], [0.95, -0.72, 0.85], [1.44, -0.18, 0.38],
    [-1.35, 0.38, 0.35], [1.35, 0.36, 0.40], [-0.55, -0.82, 0.92],
    [0.52, -0.84, 0.74], [-0.15, -0.88, 0.66], [0.22, -0.86, 0.82],
  ];
  candleSpecs.forEach(([cx, cz, ch], idx) => {
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, ch, 10), waxMat);
    candle.position.set(cx, 1.35 + ch * 0.5, cz);
    scene.add(candle);
    const fl = createFireFlames(0.16, 0.28, idx * 1.7);
    fl.position.set(cx, 1.35 + ch - 0.02, cz);
    scene.add(fl);
    candleFlames.push(fl);
  });

  const candleLight1 = new THREE.PointLight(0xff9a38, 9.5, 14, 1.6);
  candleLight1.position.set(-0.9, 2.55, -0.35);
  const candleLight2 = new THREE.PointLight(0xff8428, 9.0, 14, 1.6);
  candleLight2.position.set(0.9, 2.45, -0.25);
  scene.add(candleLight1, candleLight2);

  // --- Zone B (East Wing, x = 14): Heavy Timber Door Cracked Open & Peeking Man Close-Up ---
  const doorZone = new THREE.Group();
  doorZone.position.set(14.0, 0, 0);
  scene.add(doorZone);

  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 0.9), stoneMat);
  doorFrameL.position.set(-1.15, 2.2, 0);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.85, 4.1, 0.22), woodMat);
  doorLeaf.position.set(0.92, 2.05, 0.14);
  doorLeaf.rotation.y = -0.18; // Narrow tense crack revealing the watcher's eye!
  const ironBand = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.25), ironMat);
  ironBand.position.set(0.92, 2.6, 0.14);
  ironBand.rotation.y = -0.18;
  doorZone.add(doorFrameL, doorLeaf, ironBand);

  // Watcher's weathered face peering through the sliver of light
  const manGrp = new THREE.Group();
  manGrp.position.set(-0.08, 2.18, -0.58);
  const manSkin = new THREE.MeshStandardMaterial({ color: 0xc99c7a, roughness: 0.72 });
  const manCloak = new THREE.MeshStandardMaterial({ color: 0x1a1514, roughness: 0.90 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.15 });

  const mHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), manSkin);
  mHead.scale.set(0.86, 1.12, 0.95);
  const mHood = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), manCloak);
  mHood.position.set(0, 0.04, -0.07);
  const mEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), scleraMat);
  mEyeL.position.set(-0.075, 0.03, 0.205);
  const mIrisL = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), irisMat);
  mIrisL.position.set(-0.072, 0.03, 0.236);
  const mEyeR = mEyeL.clone();
  mEyeR.position.x = 0.075;
  const mIrisR = mIrisL.clone();
  mIrisR.position.x = 0.078;
  const mBrow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.020, 0.03), manCloak);
  mBrow.position.set(-0.075, 0.085, 0.215);
  mBrow.rotation.z = -0.12;
  const mBrowR = mBrow.clone();
  mBrowR.position.x = 0.075;
  mBrowR.rotation.z = 0.12;
  manGrp.add(mHead, mHood, mEyeL, mIrisL, mEyeR, mIrisR, mBrow, mBrowR);
  doorZone.add(manGrp);

  const crackKeyLight = new THREE.PointLight(0xffb868, 7.5, 6.5, 1.4);
  crackKeyLight.position.set(-0.22, 2.25, 0.72);
  const rimBlue = new THREE.PointLight(0x4668a8, 4.2, 6.5, 1.5);
  rimBlue.position.set(0.65, 2.55, -1.15);
  doorZone.add(crackKeyLight, rimBlue);

  const dustMotes = createBokehParticles({
    count: 900,
    bounds: [24, 8, 12],
    center: [7, 2.6, 0],
    color: new THREE.Color(0xffc878),
    size: 0.12,
    opacity: 0.55,
  });
  scene.add(dustMotes);

  return {
    id: 14,
    audioKey: 'bloodmoon',
    title: '古書の厄災とロウソク壇',
    label: '14 古書の厄災とロウソク壇',
    subtitle: '揺らめくロウソクの灯りに浮かぶ厄災の古書・扉の隙間から覗く瞳',
    scene,
    fov: 36,
    bloomStrength: 0.48,
    gradeTint: new THREE.Vector3(1.06, 0.94, 0.88),
    vignette: 0.50,
    update(t, p, camera, shotMode = 'calamity_tome') {
      sky.material.uniforms.uTime.value = t;
      dustMotes.material.uniforms.uTime.value = t;
      for (const fl of candleFlames) fl.userData.mat.uniforms.uTime.value = t;

      const flick = 0.88 + 0.12 * Math.sin(t * 13.5) + 0.06 * Math.cos(t * 23.1);
      candleLight1.intensity = 9.5 * flick;
      candleLight2.intensity = 9.0 * (1.8 - flick);

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'peeking_man') {
        // 0:45 Tense close-up on the watcher peering through the cracked timber door
        doorLeaf.rotation.y = -0.18 - ease * 0.10;
        camera.position.set(
          14.0 + THREE.MathUtils.lerp(-0.24, -0.04, ease),
          THREE.MathUtils.lerp(2.14, 2.22, ease),
          THREE.MathUtils.lerp(1.48, 0.96, ease)
        );
        camera.lookAt(13.94, 2.20, -0.58);
        return;
      }

      // 0:38 Slow brooding crane down onto the candlelit Calamity Tome illustration
      camera.position.set(
        THREE.MathUtils.lerp(-0.42, 0.34, ease),
        THREE.MathUtils.lerp(2.68, 2.24, ease),
        THREE.MathUtils.lerp(2.15, 1.32, ease)
      );
      camera.lookAt(0.12, 1.48, 0.08);
    },
  };
}

// =========================================================================
// NEW WORLD 2: HYRULE ROYAL THRONE HALL, ZELDA'S PALM FLAME & TRIFORCE TOME
// =========================================================================
export function buildCutRoyalSanctum(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(0x161210), 0.018);

  const sunDir = new THREE.Vector3(0.0, 0.42, -0.90).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x141b2c),
    horizonCol: new THREE.Color(0x6e4e2a),
    sunCol: new THREE.Color(0xffe08c),
    cloudCol: new THREE.Color(0x7c6244),
    cloudShadowCol: new THREE.Color(0x18141a),
    cloudCoverage: 0.35,
    cloudSpeed: 0.008,
    radius: 220,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.70;

  const marbleMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0xd2cfc8),
    mossColor: new THREE.Color(0x9a9486),
    mossStrength: 0.14,
    tileX: 3,
    tileY: 4,
    roughness: 0.46,
    normalStrength: 0.45,
  });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x6b141c, roughness: 0.86 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4cc64, metalness: 0.94, roughness: 0.20, emissive: 0x5c3e08, emissiveIntensity: 0.35,
  });
  const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x20488e, roughness: 0.58, metalness: 0.14 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0cba8, roughness: 0.56 });
  const hairGoldMat = new THREE.MeshStandardMaterial({ color: 0xf0cc6a, roughness: 0.48 });

  scene.add(new THREE.HemisphereLight(0xffe8b8, 0x221a16, 0.72));
  const hallSun = new THREE.DirectionalLight(0xffe4a0, 3.0);
  hallSun.position.set(0, 18, -26);
  scene.add(hallSun);

  // Marble Throne Hall floor, red royal carpet & soaring columns
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 48), marbleMat);
  floor.rotation.x = -Math.PI * 0.5;
  scene.add(floor);

  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 34), carpetMat);
  carpet.position.set(0, 0.025, -2);
  const carpetTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 34), goldMat);
  carpetTrimL.position.set(-1.76, 0.03, -2);
  const carpetTrimR = carpetTrimL.clone();
  carpetTrimR.position.x = 1.76;
  scene.add(carpet, carpetTrimL, carpetTrimR);

  for (let i = 0; i < 5; i++) {
    const pz = 8 - i * 6.0;
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.80, 14.5, 20), marbleMat);
      col.position.set(s * 7.2, 7.25, pz);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.72, 0.65, 20), goldMat);
      cap.position.set(s * 7.2, 14.3, pz);
      scene.add(col, cap);
    }
    const vault = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.36, 8, 28, Math.PI), marbleMat);
    vault.position.set(0, 14.2, pz);
    scene.add(vault);
  }

  // Radiant Triforce Stained-Glass Rose Window behind the Royal Throne
  const glassTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.48);
    g.addColorStop(0, '#fff7cf');
    g.addColorStop(0.45, '#f0ba42');
    g.addColorStop(0.75, '#1d5da8');
    g.addColorStop(1, '#121a2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Lead lattice & Golden Triforce silhouette
    ctx.strokeStyle = '#1b140c';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, w * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffea8e';
    const tri = (cx, cy, r) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx - r * 0.866, cy + r * 0.5);
      ctx.lineTo(cx + r * 0.866, cy + r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    tri(w * 0.5, h * 0.37, 68);
    tri(w * 0.5 - 60, h * 0.57, 68);
    tri(w * 0.5 + 60, h * 0.57, 68);
  });
  const windowWall = new THREE.Mesh(new THREE.BoxGeometry(22, 18, 1.0), marbleMat);
  windowWall.position.set(0, 9, -20.5);
  const roseWindow = new THREE.Mesh(
    new THREE.CircleGeometry(4.8, 32),
    new THREE.MeshBasicMaterial({ map: glassTex })
  );
  roseWindow.position.set(0, 8.8, -19.8);
  scene.add(windowWall, roseWindow);

  const windowRay = createVolumetricGodRay({
    topRadius: 2.2,
    bottomRadius: 6.4,
    height: 22,
    color: new THREE.Color(0xffe498),
    opacity: 0.24,
  });
  windowRay.position.set(0, 7.2, -11.5);
  windowRay.rotation.x = 0.58;
  scene.add(windowRay);

  // --- Zone A (Back Dais, z = -15): King of Hyrule Enthroned + Princess Zelda ---
  const dais = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.0, 5.2), marbleMat);
  dais.position.set(0, 0.5, -15.2);
  scene.add(dais);

  const throne = new THREE.Group();
  throne.position.set(0, 1.0, -15.8);
  throne.add(
    new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 1.6), goldMat),
    (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.4, 0.38), goldMat); b.position.set(0, 2.2, -0.72); return b; })()
  );
  scene.add(throne);

  // King of Hyrule (regal white beard, gold crown, crimson mantle)
  const king = new THREE.Group();
  king.position.set(0, 1.65, -15.6);
  const kBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.55, 16), carpetMat);
  kBody.position.y = 0.85;
  const kTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.52, 0.24, 16), goldMat);
  kTrim.position.y = 1.52;
  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  kHead.position.y = 1.88;
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 10), new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.75 }));
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.64, 0.14);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.26, 8), goldMat);
  crown.position.y = 2.14;
  king.add(kBody, kTrim, kHead, beard, crown);
  scene.add(king);

  // Princess Zelda standing gracefully beside the throne
  const zeldaStand = new THREE.Group();
  zeldaStand.position.set(2.35, 1.0, -14.1);
  zeldaStand.rotation.y = -0.25;
  const zGown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.56, 1.48, 18), royalBlueMat);
  zGown.position.y = 0.74;
  const zTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.24, 16), goldMat);
  zTrim.position.y = 1.40;
  const zHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skinMat);
  zHead.position.y = 1.72;
  const zHair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 12), hairGoldMat);
  zHair.position.set(0, 1.52, -0.06);
  const zCirclet = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 18), goldMat);
  zCirclet.rotation.x = Math.PI * 0.5;
  zCirclet.position.y = 1.80;
  zeldaStand.add(zGown, zTrim, zHead, zHair, zCirclet);
  scene.add(zeldaStand);

  // --- Zone B (Center-Left, x = -4.2, z = 4.5): Luminous Triforce Ancient Tome (1:17) ---
  const bookStand = new THREE.Group();
  bookStand.position.set(-4.2, 0, 4.5);
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.28, 12), marbleMat);
  standBase.position.y = 0.64;
  const triforcePageTex = makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e5cfa0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9c7228';
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, w * 0.45, h - 48);
    ctx.strokeRect(w * 0.52, 24, w * 0.45, h - 48);
    // Illuminated Triforce crest on right page
    const glow = ctx.createRadialGradient(w * 0.75, h * 0.5, 12, w * 0.75, h * 0.5, 180);
    glow.addColorStop(0, 'rgba(255, 242, 170, 0.95)');
    glow.addColorStop(1, 'rgba(229, 207, 160, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(w * 0.52, 24, w * 0.45, h - 48);
    ctx.fillStyle = '#e8b334';
    ctx.strokeStyle = '#6c490c';
    ctx.lineWidth = 5;
    const drawT = (cx, cy, r) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx - r * 0.866, cy + r * 0.5);
      ctx.lineTo(cx + r * 0.866, cy + r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawT(w * 0.75, h * 0.36, 62);
    drawT(w * 0.75 - 54, h * 0.56, 62);
    drawT(w * 0.75 + 54, h * 0.56, 62);
    ctx.fillStyle = '#4a3214';
    for (let y = 78; y < h - 78; y += 30) ctx.fillRect(62, y, 290 + ((y * 13) % 70), 7);
  });
  const holyBook = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.09, 0.90),
    new THREE.MeshStandardMaterial({ map: triforcePageTex, roughness: 0.65, emissive: 0x3e2a06, emissiveIntensity: 0.35 })
  );
  holyBook.position.set(0, 1.34, 0);
  holyBook.rotation.x = 0.26;
  // Floating miniature 3D Golden Triforce projection rising off the sacred page
  const bookTri = new THREE.Group();
  bookTri.position.set(0.24, 1.78, 0.02);
  for (const [tx, ty] of [[0, 0.22], [-0.21, -0.14], [0.21, -0.14]]) {
    const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 3), goldMat);
    tMesh.scale.set(1, 1, 0.28);
    tMesh.position.set(tx, ty, 0);
    bookTri.add(tMesh);
  }
  const bookLight = new THREE.PointLight(0xffdd78, 12.0, 9.0, 1.4);
  bookLight.position.set(0.2, 2.0, 0.4);
  bookStand.add(standBase, holyBook, bookTri, bookLight);
  scene.add(bookStand);

  // --- Zone C (Center-Right, x = 4.5, z = 5.0): Zelda's Outstretched Palm Holding Sacred Golden Flame (1:14) ---
  const palmZone = new THREE.Group();
  palmZone.position.set(4.5, 1.45, 5.0);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.65, 12), royalBlueMat);
  sleeve.rotation.z = Math.PI * 0.45;
  sleeve.position.set(-0.42, -0.05, 0);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 16), goldMat);
  cuff.rotation.y = Math.PI * 0.5;
  cuff.position.set(-0.12, -0.02, 0);
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.20), skinMat);
  palm.position.set(0.05, 0.0, 0);
  palmZone.add(sleeve, cuff, palm);
  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 6, 8), skinMat);
    finger.rotation.z = Math.PI * 0.42;
    finger.position.set(0.20, 0.025, -0.065 + f * 0.044);
    palmZone.add(finger);
  }
  const palmFlame = createFireFlames(0.42, 0.68, 9.3);
  palmFlame.position.set(0.06, 0.06, 0);
  const palmCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff8cf })
  );
  palmCore.position.set(0.06, 0.20, 0);
  const palmLight = new THREE.PointLight(0xffcb54, 15.0, 8.0, 1.4);
  palmLight.position.set(0.06, 0.42, 0.25);
  palmZone.add(palmFlame, palmCore, palmLight);
  scene.add(palmZone);

  const goldenMotes = createBokehParticles({
    count: 1300,
    bounds: [22, 14, 30],
    center: [0, 5.0, -4.0],
    color: new THREE.Color(0xffe490),
    size: 0.17,
    opacity: 0.68,
  });
  scene.add(goldenMotes);

  return {
    id: 15,
    audioKey: 'hero',
    title: 'ハイラル王宮と聖三角の古書',
    label: '15 ハイラル王宮と聖三角の古書',
    subtitle: 'ゼルダの手のひらの聖炎・光り輝くトライフォース古書・王宮玉座の間',
    scene,
    fov: 36,
    bloomStrength: 0.52,
    gradeTint: new THREE.Vector3(1.05, 1.00, 0.92),
    vignette: 0.38,
    update(t, p, camera, shotMode = 'wisdom_throne') {
      sky.material.uniforms.uTime.value = t;
      windowRay.material.uniforms.uTime.value = t;
      goldenMotes.material.uniforms.uTime.value = t;
      palmFlame.userData.mat.uniforms.uTime.value = t;

      bookTri.rotation.y = t * 1.1;
      bookTri.position.y = 1.78 + Math.sin(t * 2.4) * 0.07;
      palmLight.intensity = 13.5 + Math.sin(t * 10.5) * 2.4;
      palmCore.scale.setScalar(0.92 + Math.sin(t * 12.0) * 0.12);

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'zelda_flame') {
        // 1:14 Close-up on the sacred golden flame igniting in Zelda's outstretched palm
        camera.position.set(
          4.5 + THREE.MathUtils.lerp(0.55, 0.18, ease),
          1.45 + THREE.MathUtils.lerp(0.32, 0.24, ease),
          5.0 + THREE.MathUtils.lerp(1.22, 0.88, ease)
        );
        camera.lookAt(4.55, 1.66, 5.0);
        return;
      }
      if (shotMode === 'triforce_book') {
        // 1:17 Reverent push onto the illuminated Triforce ancient tome
        camera.position.set(
          -4.2 + THREE.MathUtils.lerp(-0.45, 0.22, ease),
          THREE.MathUtils.lerp(2.55, 2.15, ease),
          4.5 + THREE.MathUtils.lerp(1.95, 1.25, ease)
        );
        camera.lookAt(-4.04, 1.60, 4.5);
        return;
      }

      // 1:25 "Wisdom" — Majestic push down the Royal Throne Hall toward King of Hyrule & Zelda
      camera.position.set(
        THREE.MathUtils.lerp(-1.2, 0.8, ease),
        THREE.MathUtils.lerp(2.4, 3.2, ease),
        THREE.MathUtils.lerp(-1.5, -7.8, ease)
      );
      camera.lookAt(0.5, THREE.MathUtils.lerp(3.2, 3.8, ease), -15.5);
    },
  };
}

// =========================================================================
// NEW WORLD 3: HYRULE TRIBES (GORONS, RITO FLIGHT) & 1:43 OCARINA LINK
// =========================================================================
export function buildCutHyruleTribes(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x56647a);
  scene.fog = new THREE.FogExp2(fogColor, 0.0085);

  const sunDir = new THREE.Vector3(-0.45, 0.42, -0.78).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x163864),
    horizonCol: new THREE.Color(0xdc9b64),
    sunCol: new THREE.Color(0xffe09c),
    cloudCol: new THREE.Color(0xffe4c4),
    cloudShadowCol: new THREE.Color(0x3a4864),
    cloudCoverage: 0.46,
    cloudSpeed: 0.016,
    radius: 620,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.76;

  scene.add(new THREE.HemisphereLight(0xcce2ff, 0x3b2618, 0.72));
  const sun = new THREE.DirectionalLight(0xffdfb0, 3.2);
  sun.position.copy(sunDir).multiplyScalar(140);
  scene.add(sun);

  const volcanicRockMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x5e3b2e),
    mossColor: new THREE.Color(0x3a241c),
    mossStrength: 0.25,
    tileX: 3,
    tileY: 3,
    roughness: 0.88,
  });

  // --- Area A (West, x = -28): Goron Tribe Warriors in Death Mountain Canyon (1:36) ---
  const goronZone = new THREE.Group();
  goronZone.position.set(-28, 0, 0);
  scene.add(goronZone);

  const canyonFloor = createDisplacedBoulder(14, volcanicRockMat, 61);
  canyonFloor.scale.set(1.3, 0.28, 1.3);
  canyonFloor.position.set(0, -2.5, -2);
  goronZone.add(canyonFloor);

  for (const [rx, ry, rz, r, sd] of [[-9, 3, -10, 5.2, 62], [10, 4, -12, 5.8, 63], [0, 6, -18, 7.2, 64]]) {
    const crag = createDisplacedBoulder(r, volcanicRockMat, sd);
    crag.scale.set(1.0, 1.6, 1.0);
    crag.position.set(rx, ry, rz);
    goronZone.add(crag);
  }

  const goronSkinMat = new THREE.MeshStandardMaterial({ color: 0xb67844, roughness: 0.78 });
  const goronShellMat = new THREE.MeshStandardMaterial({ color: 0x7a5c46, roughness: 0.92 });
  const goronLoinMat = new THREE.MeshStandardMaterial({ color: 0x8c241c, roughness: 0.85 });
  const goronHammerMat = new THREE.MeshStandardMaterial({ color: 0x32363e, roughness: 0.42, metalness: 0.78 });
  const gorons = [];

  for (const [gx, gz, sc, ry, ph] of [[0, -1.5, 1.15, 0.0, 0.0], [-3.8, -3.5, 0.96, 0.35, 1.6], [3.9, -3.2, 1.02, -0.4, 3.1]]) {
    const g = new THREE.Group();
    g.position.set(gx, 0.4, gz);
    g.rotation.y = ry;
    g.scale.setScalar(sc);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 14), goronSkinMat);
    belly.scale.set(1.08, 1.02, 0.95);
    belly.position.y = 1.45;
    const rockBack = createDisplacedBoulder(0.88, goronShellMat, 70 + ph * 3);
    rockBack.position.set(0, 1.68, -0.42);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), goronSkinMat);
    head.position.set(0, 2.38, 0.20);
    const loin = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.74, 0.46, 14), goronLoinMat);
    loin.position.y = 0.85;
    g.add(belly, rockBack, head, loin);

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.82, 10), goronSkinMat);
      leg.position.set(s * 0.44, 0.42, 0);
      const armPivot = new THREE.Group();
      armPivot.position.set(s * 0.96, 1.88, 0.1);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.86, 8, 10), goronSkinMat);
      arm.position.y = -0.46;
      arm.rotation.z = s * 0.16;
      armPivot.add(arm);
      if (s === 1 && gx === 0) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), goronShellMat);
        shaft.position.set(0.22, -0.78, 0.45);
        shaft.rotation.x = 0.92;
        const headH = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.88), goronHammerMat);
        headH.position.set(0.22, -0.25, 1.18);
        armPivot.add(shaft, headH);
      }
      g.add(leg, armPivot);
      if (s === 1) g.userData.rightArm = armPivot;
    }
    goronZone.add(g);
    gorons.push({ grp: g, ph });
  }
  const goronGlow = new THREE.PointLight(0xff5e18, 22.0, 24, 1.4);
  goronGlow.position.set(0, 2.5, 4.0);
  goronZone.add(goronGlow);

  // --- Area B (Center-High Sky, x = 0, y = 26): Soaring Rito Winged Warriors (1:40) ---
  const ritoZone = new THREE.Group();
  ritoZone.position.set(0, 26, 0);
  scene.add(ritoZone);

  const ritoFeatherMat = new THREE.MeshStandardMaterial({ color: 0x224b7c, roughness: 0.62, side: THREE.DoubleSide });
  const ritoWingTipMat = new THREE.MeshStandardMaterial({ color: 0xe8eef6, roughness: 0.55, side: THREE.DoubleSide });
  const ritoBeakMat = new THREE.MeshStandardMaterial({ color: 0xebb038, roughness: 0.42 });
  const ritoScarfMat = new THREE.MeshStandardMaterial({ color: 0x9c2824, roughness: 0.80 });
  const ritos = [];

  for (const [rx, ry, rz, sc, ph] of [[0, 0, -4, 1.15, 0.0], [-4.5, 1.8, -8.5, 0.95, 1.4], [4.8, -1.2, -9.2, 1.0, 2.7]]) {
    const r = new THREE.Group();
    r.position.set(rx, ry, rz);
    r.scale.setScalar(sc);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.95, 8, 12), ritoFeatherMat);
    body.rotation.x = Math.PI * 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), ritoWingTipMat);
    head.position.set(0, 0.16, 0.68);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), ritoBeakMat);
    beak.rotation.x = Math.PI * 0.52;
    beak.position.set(0, 0.14, 0.92);
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.95), ritoScarfMat);
    scarf.position.set(0, 0.22, -0.35);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), ritoFeatherMat);
    tail.rotation.x = -Math.PI * 0.52;
    tail.position.set(0, -0.05, -0.82);
    r.add(body, head, beak, scarf, tail);

    const makeWing = (side) => {
      const piv = new THREE.Group();
      piv.position.set(side * 0.22, 0.10, 0.15);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.58), ritoFeatherMat);
      inner.position.set(side * 0.68, 0, -0.05);
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.42), ritoWingTipMat);
      outer.position.set(side * 1.82, 0.04, -0.18);
      outer.rotation.y = -side * 0.18;
      piv.add(inner, outer);
      return piv;
    };
    const lWing = makeWing(-1);
    const rWing = makeWing(1);
    r.add(lWing, rWing);
    ritoZone.add(r);
    ritos.push({ grp: r, lWing, rWing, baseX: rx, baseY: ry, baseZ: rz, ph });
  }
  const skyCloudMist = createMistPlane(65, 16, 0xffe6cc, 0.28);
  skyCloudMist.position.set(0, -4.5, -14);
  ritoZone.add(skyCloudMist);

  // --- Area C (East, x = 28): 1:43 Iconic Solo Ocarina Link Close-Up ---
  const ocaZone = new THREE.Group();
  ocaZone.position.set(28, 0, 0);
  scene.add(ocaZone);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xebc6a0, roughness: 0.58 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xdab258, roughness: 0.50 });
  const greenTunicMat = new THREE.MeshStandardMaterial({ color: 0x1e4c2e, roughness: 0.80 });
  const eyeBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b8ed6, emissive: 0x14406c, emissiveIntensity: 0.4 });
  const ocarinaBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1e5cd4, emissive: 0x103a96, emissiveIntensity: 0.65, roughness: 0.22, metalness: 0.45,
  });
  const silverBandMat = new THREE.MeshStandardMaterial({ color: 0xe6edf6, metalness: 0.92, roughness: 0.18 });

  const ocaLink = new THREE.Group();
  ocaLink.position.set(0, 0, 0);
  const oTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.05, 16), greenTunicMat);
  oTorso.position.y = 0.85;
  const oCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 12), greenTunicMat);
  oCap.position.set(0, 1.82, -0.24);
  oCap.rotation.x = -0.95;
  const oHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), skinMat);
  oHead.scale.set(0.88, 1.08, 0.94);
  oHead.position.set(0, 1.72, 0);
  const oHair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), hairMat);
  oHair.position.set(0, 1.76, -0.03);
  for (const s of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 8), hairMat);
    bang.position.set(s * 0.075, 1.79, 0.145);
    bang.rotation.set(-0.34, 0, -s * 0.32);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.14, 6), skinMat);
    ear.position.set(s * 0.175, 1.72, -0.01);
    ear.rotation.z = -s * 1.18;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), eyeBlueMat);
    eye.position.set(s * 0.055, 1.735, 0.158);
    // Arms cradling the Ocarina up to his lips
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.44, 6, 10), greenTunicMat);
    arm.position.set(s * 0.22, 1.38, 0.20);
    arm.rotation.set(0.88, 0, -s * 0.42);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
    hand.position.set(s * 0.095, 1.56, 0.34);
    ocaLink.add(bang, ear, eye, arm, hand);
  }
  // Iconic Blue Ceramic Ocarina of Time with silver band & mouthpiece
  const ocaBody = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), ocarinaBlueMat);
  ocaBody.scale.set(1.45, 0.72, 0.85);
  ocaBody.position.set(0.02, 1.60, 0.33);
  const ocaMouth = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.14, 10), ocarinaBlueMat);
  ocaMouth.rotation.x = Math.PI * 0.48;
  ocaMouth.position.set(0, 1.63, 0.23);
  const ocaBand = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 18), silverBandMat);
  ocaBand.rotation.y = Math.PI * 0.5;
  ocaBand.position.set(-0.02, 1.60, 0.33);
  ocaLink.add(oTorso, oCap, oHead, oHair, ocaBody, ocaMouth, ocaBand);
  ocaZone.add(ocaLink);

  const ocaAuraLight = new THREE.PointLight(0x7cc8ff, 11.5, 10, 1.4);
  ocaAuraLight.position.set(0.45, 1.75, 1.15);
  const ocaRimLight = new THREE.PointLight(0xffd888, 14.0, 14, 1.3);
  ocaRimLight.position.set(-1.6, 2.5, -1.8);
  ocaZone.add(ocaAuraLight, ocaRimLight);

  const ocaNotes = createBokehParticles({
    count: 900,
    bounds: [8, 6, 8],
    center: [28, 2.2, 0.4],
    color: new THREE.Color(0x9be6ff),
    size: 0.16,
    opacity: 0.82,
  });
  scene.add(ocaNotes);

  return {
    id: 16,
    audioKey: 'badlands',
    title: 'ハイラル諸種族とオカリナ',
    label: '16 ハイラル諸種族とオカリナ',
    subtitle: 'ゴロン族・天空を駆けるリト族・1:43 澄んだオカリナを吹くリンク',
    scene,
    fov: 38,
    bloomStrength: 0.46,
    gradeTint: new THREE.Vector3(1.04, 1.00, 0.96),
    vignette: 0.36,
    update(t, p, camera, shotMode = 'ocarina') {
      sky.material.uniforms.uTime.value = t;
      ocaNotes.material.uniforms.uTime.value = t;

      for (const g of gorons) {
        if (g.grp.userData.rightArm) {
          g.grp.userData.rightArm.rotation.x = -0.35 + Math.sin(t * 4.5 + g.ph) * 0.48;
        }
      }
      for (const rt of ritos) {
        const flap = Math.sin(t * 7.2 + rt.ph) * 0.52;
        rt.lWing.rotation.z = flap;
        rt.rWing.rotation.z = -flap;
        rt.grp.position.set(
          rt.baseX + Math.sin(t * 0.9 + rt.ph) * 1.2,
          rt.baseY + Math.cos(t * 1.4 + rt.ph) * 0.55,
          rt.baseZ + p * 5.0
        );
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'goron') {
        // 1:36 Goron warriors in glowing volcanic canyon
        camera.position.set(
          -28 + THREE.MathUtils.lerp(-2.4, 2.2, ease),
          THREE.MathUtils.lerp(1.85, 2.35, ease),
          THREE.MathUtils.lerp(6.8, 3.8, ease)
        );
        camera.lookAt(-28, 2.0, -2.2);
        return;
      }
      if (shotMode === 'rito') {
        // 1:40 Soaring Rito warriors gliding across sunlit clouds
        camera.position.set(
          THREE.MathUtils.lerp(-2.6, 2.8, ease),
          26 + THREE.MathUtils.lerp(-0.8, 1.2, ease),
          THREE.MathUtils.lerp(4.2, 1.8, ease)
        );
        camera.lookAt(0, 26.2, -5.5 + p * 4.5);
        return;
      }

      // 1:43 Intimate orbiting close-up on Link playing the blue Ocarina as luminous motes ascend
      ocaLink.rotation.y = Math.sin(t * 1.2) * 0.06;
      ocaAuraLight.intensity = 10.5 + Math.sin(t * 6.0) * 3.2;
      camera.position.set(
        28 + THREE.MathUtils.lerp(-0.95, 0.72, ease),
        THREE.MathUtils.lerp(1.64, 1.76, ease),
        THREE.MathUtils.lerp(1.52, 1.08, ease)
      );
      camera.lookAt(28, 1.66, 0.16);
    },
  };
}

// =========================================================================
// NEW WORLD 4: COURAGE SWORD, ZELDA LIGHT BOW, MOBLIN RAID & 2:03 SWORD DUEL
// =========================================================================
export function buildCutBattleMontage(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x131018);
  scene.fog = new THREE.FogExp2(fogColor, 0.022);

  const sky = createVolumetricSkyDome({
    sunDir: new THREE.Vector3(-0.35, 0.25, -0.90).normalize(),
    zenithCol: new THREE.Color(0x060814),
    horizonCol: new THREE.Color(0x3a1816),
    sunCol: new THREE.Color(0xff9248),
    cloudCol: new THREE.Color(0x382026),
    cloudShadowCol: new THREE.Color(0x090810),
    cloudCoverage: 0.68,
    cloudSpeed: 0.024,
    radius: 420,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.58;

  scene.add(new THREE.HemisphereLight(0x88a8e4, 0x24100a, 0.58));
  const moonKey = new THREE.DirectionalLight(0xaac8ff, 2.4);
  moonKey.position.set(-22, 34, 18);
  scene.add(moonKey);

  const ruinMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x52545c),
    mossColor: new THREE.Color(0x222c20),
    mossStrength: 0.30,
    aoHeight: 2.0,
    aoBaseY: 0,
    tileX: 5,
    tileY: 4,
    roughness: 0.88,
  });

  const arenaFloor = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), ruinMat);
  arenaFloor.rotation.x = -Math.PI * 0.5;
  scene.add(arenaFloor);

  // Shattered ruin pillars & background battle fires
  const battleFires = [];
  for (const [px, pz, ph] of [[-7, -6, 6.2], [7.5, -5.5, 5.4], [-14, -4, 7.2], [14, -6, 6.8], [26, -6, 6.5], [-26, -5, 5.8]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, ph, 14), ruinMat);
    col.position.set(px, ph * 0.5, pz);
    scene.add(col);
  }
  for (const [fx, fz, sd] of [[-5.5, -7.2, 1.1], [6.2, -6.8, 2.7], [22.5, -5.5, 4.3], [-24.0, -5.5, 5.9]]) {
    const fl = createFireFlames(2.2, 3.2, sd);
    fl.position.set(fx, 0.1, fz);
    scene.add(fl);
    battleFires.push(fl);
  }
  const battleSmoke = createSmokePlume(12, 18, 3.1);
  battleSmoke.position.set(0, 1.2, -10);
  scene.add(battleSmoke);

  // Shared hero materials
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeac49c, roughness: 0.60 });
  const hairGoldMat = new THREE.MeshStandardMaterial({ color: 0xe8c462, roughness: 0.48 });
  const greenTunicMat = new THREE.MeshStandardMaterial({ color: 0x1e4c2e, roughness: 0.80 });
  const blueDressMat = new THREE.MeshStandardMaterial({ color: 0x204b94, roughness: 0.60, metalness: 0.14 });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0a8, emissive: 0xffc83c, emissiveIntensity: 3.4, roughness: 0.14, metalness: 0.85,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({ color: 0x14151c, roughness: 0.28, metalness: 0.88 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xff2814, emissive: 0xff1e08, emissiveIntensity: 3.8 });

  // --- Zone 1 (Center, x = 0): 2:03-2:05 High-Speed Link vs Dark Knight Sword Duel & 1:32 Courage Stance ---
  const duelLink = new THREE.Group();
  duelLink.position.set(-1.35, 0, 0);
  duelLink.rotation.y = Math.PI * 0.46;
  const dlTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.82, 14), greenTunicMat);
  dlTorso.position.y = 1.25;
  const dlHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skinMat);
  dlHead.position.y = 1.82;
  const dlHair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), hairGoldMat);
  dlHair.position.set(0, 1.86, -0.02);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.92, 10), darkArmorMat);
    leg.position.set(s * 0.17, 0.46, s * 0.14);
    leg.rotation.x = s * 0.22;
    duelLink.add(leg);
  }
  const linkSwordArm = new THREE.Group();
  linkSwordArm.position.set(0.26, 1.50, 0.08);
  const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.52, 6, 10), greenTunicMat);
  lArmMesh.position.set(0, -0.18, 0.22);
  lArmMesh.rotation.x = Math.PI * 0.35;
  const linkBlade = createMasterSwordMesh(0.86);
  linkBlade.position.set(0, -0.22, 0.56);
  linkBlade.rotation.x = -Math.PI * 0.36;
  linkSwordArm.add(lArmMesh, linkBlade);
  duelLink.add(dlTorso, dlHead, dlHair, linkSwordArm);
  scene.add(duelLink);

  // Dark Knight Opponent (black plate armor, horned helm, crimson malice claymore)
  const darkKnight = new THREE.Group();
  darkKnight.position.set(1.45, 0, 0);
  darkKnight.rotation.y = -Math.PI * 0.46;
  const dkTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 1.02, 14), darkArmorMat);
  dkTorso.position.y = 1.42;
  const dkHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 10), darkArmorMat);
  dkHelm.position.y = 2.12;
  const dkVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.22), crimsonMat);
  dkVisor.position.set(0, 2.12, 0.06);
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.44, 6), darkArmorMat);
    horn.position.set(s * 0.20, 2.38, 0);
    horn.rotation.z = -s * 0.35;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 1.02, 10), darkArmorMat);
    leg.position.set(s * 0.20, 0.51, -s * 0.14);
    darkKnight.add(horn, leg);
  }
  const dkSwordArm = new THREE.Group();
  dkSwordArm.position.set(-0.36, 1.66, 0.10);
  const dkBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 0.045), darkArmorMat);
  dkBlade.position.set(0, 0.58, 0.65);
  dkBlade.rotation.x = Math.PI * 0.38;
  const dkEdge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.02, 0.06), crimsonMat);
  dkEdge.position.copy(dkBlade.position);
  dkEdge.rotation.copy(dkBlade.rotation);
  dkSwordArm.add(dkBlade, dkEdge);
  darkKnight.add(dkTorso, dkHelm, dkVisor, dkSwordArm);
  scene.add(darkKnight);

  // Additive Steel Clash Flash + Glowing Slash Arc + Spark Burst Light at Collision Center
  const clashArcMat = new THREE.MeshBasicMaterial({
    color: 0xffe89c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
  const clashArc = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 24, 1, -0.8, 1.9), clashArcMat);
  clashArc.position.set(0.05, 1.55, 0.15);
  const clashLight = new THREE.PointLight(0xffcf64, 24.0, 14, 1.4);
  clashLight.position.set(0.05, 1.62, 0.65);
  const courageLight = new THREE.PointLight(0x70c8ff, 14.0, 12, 1.4);
  courageLight.position.set(-1.1, 2.2, 1.2);
  scene.add(clashArc, clashLight, courageLight);

  // --- Zone 2 (West, x = -24): 1:55 Zelda Drawing the Bow of Light ---
  const bowZone = new THREE.Group();
  bowZone.position.set(-24, 0, 0);
  scene.add(bowZone);

  const zArcher = new THREE.Group();
  zArcher.position.set(0, 0, 0);
  const zaTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.34, 1.38, 16), blueDressMat);
  zaTorso.position.y = 0.88;
  const zaHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skinMat);
  zaHead.position.y = 1.74;
  const zaHair = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 10), hairGoldMat);
  zaHair.position.set(-0.08, 1.56, -0.10);
  zaHair.rotation.z = 0.28;
  // Extended bow arm (+X) & drawing arm
  const bowArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.56, 6, 8), blueDressMat);
  bowArmL.rotation.z = Math.PI * 0.5;
  bowArmL.position.set(0.36, 1.48, 0.08);
  const bowCurve = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 8, 28, Math.PI * 0.92), goldGlowMat);
  bowCurve.position.set(0.42, 1.48, 0.08);
  bowCurve.rotation.z = -Math.PI * 0.46;
  const lightArrow = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.25, 8), goldGlowMat);
  lightArrow.rotation.z = Math.PI * 0.5;
  lightArrow.position.set(0.62, 1.48, 0.08);
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 4), goldGlowMat);
  arrowHead.rotation.z = -Math.PI * 0.5;
  arrowHead.position.set(1.26, 1.48, 0.08);
  const arrowGrp = new THREE.Group();
  arrowGrp.add(lightArrow, arrowHead);
  zArcher.add(zaTorso, zaHead, zaHair, bowArmL, bowCurve, arrowGrp);
  bowZone.add(zArcher);

  const bowLight = new THREE.PointLight(0xffdc70, 22.0, 12, 1.4);
  bowLight.position.set(0.85, 1.65, 0.85);
  bowZone.add(bowLight);

  // --- Zone 3 (East, x = 24): 1:56-1:58 Moblin & Bokoblin Monster Raid ---
  const raidZone = new THREE.Group();
  raidZone.position.set(24, 0, 0);
  scene.add(raidZone);

  const moblinSkin = new THREE.MeshStandardMaterial({ color: 0x38201e, roughness: 0.84 });
  const moblinBone = new THREE.MeshStandardMaterial({ color: 0xc2b296, roughness: 0.72 });
  const moblins = [];
  for (const [mx, mz, sc, ph] of [[0, -2.5, 1.22, 0], [-2.6, -4.2, 1.05, 1.4], [2.8, -3.8, 1.08, 2.8], [-1.3, -6.2, 1.15, 4.1], [1.6, -6.6, 1.0, 5.2]]) {
    const m = new THREE.Group();
    m.position.set(mx, 0, mz);
    m.scale.setScalar(sc);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 1.25, 12), moblinSkin);
    body.position.y = 1.55;
    body.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 8), moblinSkin);
    head.rotation.x = Math.PI * 0.45;
    head.position.set(0, 2.25, 0.28);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.72, 6), moblinBone);
    horn.position.set(0, 2.66, 0.14);
    horn.rotation.x = -0.35;
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 1.85, 8), moblinBone);
    club.position.set(0.56, 2.15, 0.42);
    club.rotation.x = 0.65;
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), crimsonMat);
      eye.position.set(s * 0.11, 2.30, 0.42);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 1.08, 8), moblinSkin);
      leg.position.set(s * 0.22, 0.54, 0);
      m.add(eye, leg);
    }
    m.add(body, head, horn, club);
    raidZone.add(m);
    moblins.push({ grp: m, baseZ: mz, ph });
  }
  const raidFireLight = new THREE.PointLight(0xff4a18, 28.0, 24, 1.3);
  raidFireLight.position.set(0, 3.2, -7.0);
  raidZone.add(raidFireLight);

  const duelSparks = createBokehParticles({
    count: 2000,
    bounds: [60, 16, 26],
    center: [0, 4.5, -2],
    color: new THREE.Color(0xffaa3c),
    size: 0.20,
    opacity: 0.84,
  });
  scene.add(duelSparks);

  return {
    id: 17,
    audioKey: 'ruins',
    title: '勇気の剣・光の弓・高速剣戟',
    label: '17 勇気の剣・光の弓・高速剣戟',
    subtitle: '廃墟で剣を構えるリンク・光を射るゼルダ・魔物襲撃と黒騎士との高速剣戟',
    scene,
    fov: 38,
    bloomStrength: 0.62,
    gradeTint: new THREE.Vector3(1.06, 0.96, 0.94),
    vignette: 0.44,
    update(t, p, camera, shotMode = 'sword_duel_1') {
      sky.material.uniforms.uTime.value = t;
      duelSparks.material.uniforms.uTime.value = t;
      battleSmoke.material.uniforms.uTime.value = t;
      for (const fl of battleFires) fl.userData.mat.uniforms.uTime.value = t;

      const ease = p * p * (3 - 2 * p);

      if (shotMode === 'courage_link') {
        // 1:32 "and Courage" — Link raising the Master Sword heroically inside the moonlit ruins
        darkKnight.visible = false;
        clashArc.visible = false;
        clashLight.intensity = 0;
        courageLight.intensity = 18.0 + Math.sin(t * 4.0) * 3.0;
        duelLink.position.set(0, 0, 0);
        duelLink.rotation.y = 0.28;
        linkSwordArm.rotation.set(-0.55 + ease * 0.25, 0.15, -0.22);

        camera.position.set(
          THREE.MathUtils.lerp(-1.55, 0.95, ease),
          THREE.MathUtils.lerp(1.42, 1.88, ease),
          THREE.MathUtils.lerp(3.65, 2.25, ease)
        );
        camera.lookAt(0.12, 1.62, 0.15);
        return;
      }

      if (shotMode === 'zelda_bow') {
        // 1:55 Zelda drawing and loosing the glowing Arrow of Light (synced with 1:55 bow SFX!)
        const drawP = Math.min(1, p / 0.55);
        const looseP = Math.max(0, (p - 0.55) / 0.45);
        arrowGrp.position.x = -0.22 * drawP + looseP * 9.5;
        bowLight.intensity = 18.0 + drawP * 16.0;

        camera.position.set(
          -24 + THREE.MathUtils.lerp(1.65, 0.72, ease),
          THREE.MathUtils.lerp(1.56, 1.68, ease),
          THREE.MathUtils.lerp(2.45, 1.55, ease)
        );
        camera.lookAt(-23.65, 1.58, 0.08);
        return;
      }

      if (shotMode === 'monster_raid') {
        // 1:56-1:58 Moblin horde charging forward out of the blazing dark
        for (const mb of moblins) {
          mb.grp.position.z = mb.baseZ + p * 4.2;
          mb.grp.position.y = Math.abs(Math.sin(t * 9.5 + mb.ph)) * 0.22;
          mb.grp.rotation.z = Math.sin(t * 9.5 + mb.ph) * 0.08;
        }
        camera.position.set(
          24 + THREE.MathUtils.lerp(-1.2, 1.1, ease),
          THREE.MathUtils.lerp(1.35, 1.85, ease),
          THREE.MathUtils.lerp(4.4, 2.2, ease)
        );
        camera.lookAt(24, 1.85, -2.5 + p * 3.0);
        return;
      }

      // 2:02.5-2:05.8 High-speed Link vs Dark Knight Sword Duel with flashing blade clashes!
      darkKnight.visible = true;
      clashArc.visible = true;
      courageLight.intensity = 10.0;
      duelLink.position.set(-1.18 + Math.sin(t * 14.0) * 0.16, 0, 0);
      duelLink.rotation.y = Math.PI * 0.46;
      darkKnight.position.set(1.24 - Math.sin(t * 14.0) * 0.16, 0, 0);

      const swing = Math.sin(t * 18.5);
      linkSwordArm.rotation.set(-0.2 + swing * 0.92, 0.15, -0.35 + swing * 0.45);
      dkSwordArm.rotation.set(-0.2 - swing * 0.88, -0.15, 0.35 - swing * 0.42);

      const clashPeak = Math.pow(Math.abs(Math.cos(t * 18.5)), 6.0);
      clashLight.intensity = 12.0 + clashPeak * 48.0;
      clashArc.rotation.z = t * 11.0;
      clashArc.scale.setScalar(0.75 + clashPeak * 0.85);
      clashArcMat.opacity = 0.25 + clashPeak * 0.75;

      const shakeX = Math.sin(t * 42.0) * 0.06 * clashPeak;
      const shakeY = Math.cos(t * 37.0) * 0.05 * clashPeak;

      if (shotMode === 'sword_duel_2') {
        camera.position.set(
          THREE.MathUtils.lerp(2.4, -1.8, ease) + shakeX,
          THREE.MathUtils.lerp(1.45, 2.05, ease) + shakeY,
          THREE.MathUtils.lerp(3.1, 2.4, ease)
        );
        camera.lookAt(0.05, 1.55, 0.0);
        return;
      }

      camera.position.set(
        THREE.MathUtils.lerp(-2.8, 1.6, ease) + shakeX,
        THREE.MathUtils.lerp(1.25, 1.68, ease) + shakeY,
        THREE.MathUtils.lerp(4.6, 3.2, ease)
      );
      camera.lookAt(0.05, 1.52, 0.0);
    },
  };
}
