// =========================================================================
// OVERWORLD PROTOTYPE SCENES (CUT 1: HYRULE CASTLE / CUT 2: GREAT DEKU TREE)
// Full 3D PBR + Planar Reflective Water + 38k GPU Grass + Volumetric God-Rays
// =========================================================================

import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import {
  getSharedPBR,
  cloneTiledPBR,
  worldFbm2,
  worldRidge2,
  createProceduralTerrainMaterial,
  createWeatheredStoneMaterial,
  createVolumetricSkyDome,
  bakeSkyEnvironment,
  createVolumetricGodRay,
  createWindGrassField,
  createBokehParticles,
} from './materials_vfx.js?v=11.0';

function sHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// --- Shared Hero Prop: High-Detail Forged 3D Master Sword ---
export function createMasterSwordMesh(scale = 1.0) {
  const sword = new THREE.Group();

  const bladeSteel = new THREE.MeshStandardMaterial({
    color: 0xf2f7ff,
    metalness: 0.95,
    roughness: 0.13,
    emissive: 0x1d3a58,
    emissiveIntensity: 0.22,
  });
  const royalWingMat = new THREE.MeshStandardMaterial({
    color: 0x4256b4,
    metalness: 0.84,
    roughness: 0.22,
    emissive: 0x141e4d,
    emissiveIntensity: 0.28,
  });
  const goldInlayMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf68,
    metalness: 0.94,
    roughness: 0.18,
    emissive: 0x5c3e0a,
    emissiveIntensity: 0.32,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x203264,
    metalness: 0.35,
    roughness: 0.55,
  });

  // Tip at y = 0 (buried in pedestal), flared ricasso shoulder at y = 1.24..1.52 below crossguard!
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.0);
  bladeShape.lineTo(0.050, 0.26);
  bladeShape.lineTo(0.056, 1.18);
  bladeShape.lineTo(0.078, 1.28); // Iconic Master Sword ricasso flare
  bladeShape.lineTo(0.064, 1.38);
  bladeShape.lineTo(0.074, 1.52);
  bladeShape.lineTo(-0.074, 1.52);
  bladeShape.lineTo(-0.064, 1.38);
  bladeShape.lineTo(-0.078, 1.28);
  bladeShape.lineTo(-0.056, 1.18);
  bladeShape.lineTo(-0.050, 0.26);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.006);
  const blade = new THREE.Mesh(bladeGeo, bladeSteel);
  blade.castShadow = true;
  sword.add(blade);

  // Sharp diamond central spine ridge along both faces of the blade for crisp directional steel glints
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.005, 1.42, 4), bladeSteel);
  spine.rotation.y = Math.PI * 0.25;
  spine.scale.set(0.85, 1.0, 1.65);
  spine.position.y = 0.78;
  sword.add(spine);

  // Sacred golden Triforce crest etched onto the upper ricasso (y = 1.34)
  for (const [tx, ty] of [[0, 1.37], [-0.016, 1.34], [0.016, 1.34]]) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.024, 3), goldInlayMat);
    tri.scale.set(1.0, 1.0, 1.9);
    tri.position.set(tx, ty, 0);
    sword.add(tri);
  }

  // Sculpted Winged Hylian Crossguard (sweeping outward & curving gracefully framing the ricasso)
  for (const side of [-1, 1]) {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.05);
    wingShape.quadraticCurveTo(0.14 * side, 0.09, 0.27 * side, 0.01);
    wingShape.quadraticCurveTo(0.34 * side, -0.06, 0.30 * side, -0.14);
    wingShape.quadraticCurveTo(0.24 * side, -0.11, 0.19 * side, -0.04);
    wingShape.quadraticCurveTo(0.11 * side, 0.01, 0.05 * side, -0.03);
    wingShape.lineTo(0, -0.03);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.038,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.013,
      bevelSegments: 3,
    });
    wingGeo.translate(0, 0, -0.019);
    const wing = new THREE.Mesh(wingGeo, royalWingMat);
    wing.position.set(0, 1.54, 0);
    wing.castShadow = true;
    sword.add(wing);
  }

  // Central sculpted crossguard crest + golden amber gem on both faces
  const collar = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 1), royalWingMat);
  collar.scale.set(1.25, 0.95, 0.78);
  collar.position.y = 1.55;
  sword.add(collar);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), goldInlayMat);
  gem.position.set(0, 1.55, 0.044);
  const gemBack = gem.clone();
  gemBack.position.z = -0.044;
  sword.add(gem, gemBack);

  // Wrapped royal grip + golden braid rings + faceted pommel
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.025, 0.38, 16), gripMat);
  grip.position.y = 1.77;
  grip.castShadow = true;
  sword.add(grip);

  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0055, 8, 18), goldInlayMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 1.63 + i * 0.072;
    sword.add(ring);
  }

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 1), royalWingMat);
  pommel.scale.set(1.05, 1.30, 0.90);
  pommel.position.y = 2.00;
  const pommelCap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 8, 18), goldInlayMat);
  pommelCap.rotation.x = Math.PI * 0.5;
  pommelCap.position.y = 1.96;
  sword.add(pommel, pommelCap);

  sword.scale.setScalar(scale);
  return sword;
}

// --- Shared Sculpted Displaced Mossy Boulder ---
export function createDisplacedBoulder(radius, mat, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const n1 = worldRidge2(vx * 0.7 + seed * 7.1, vz * 0.7 + vy * 0.5, 4);
    const n2 = worldFbm2(vx * 1.9 - seed * 3.3, vy * 1.9 + vz * 1.3, 3);
    const disp = 0.68 + n1 * 0.42 + (n2 - 0.5) * 0.18;
    pos.setXYZ(i, vx * disp, vy * disp * 0.74, vz * disp);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// --- Soft Depth-Faded Valley Mist Ribbon ---
export function createMistPlane(width, height, color = 0xdbe9f4, opacity = 0.28) {
  const pbr = getSharedPBR();
  const mat = new THREE.MeshBasicMaterial({
    map: pbr.bokehTex,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  return mesh;
}

// =========================================================================
// CUT 1: HYRULE CASTLE, REFLECTIVE LAKE VIADUCT & 38,000 WIND-SWEPT GRASS
// =========================================================================
export function buildCutHyruleCastle(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0xb8d0e4);
  scene.fog = new THREE.FogExp2(fogColor, 0.0028);

  const sunDir = new THREE.Vector3(0.52, 0.34, -0.78).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x1f528c),
    horizonCol: new THREE.Color(0xc4d9ea),
    sunCol: new THREE.Color(0xfff2cf),
    cloudCol: new THREE.Color(0xffffff),
    cloudShadowCol: new THREE.Color(0x6c849e),
    cloudCoverage: 0.50,
    cloudSpeed: 0.012,
    radius: 950,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.78;

  // Lighting: Golden morning directional sun + atmospheric sky hemisphere
  const hemi = new THREE.HemisphereLight(0xb8cfe6, 0x26321b, 0.36);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe9be, 2.05);
  sun.position.copy(sunDir).multiplyScalar(220);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 420;
  sun.shadow.camera.left = -110;
  sun.shadow.camera.right = 110;
  sun.shadow.camera.top = 110;
  sun.shadow.camera.bottom = -110;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // --- Terrain Height Function (Foreground Ridge + Lake Moat + Castle Island + Distant Alps) ---
  const WATER_Y = -1.5;
  const evalHyruleHeight = (x, z) => {
    // Foreground grassy hill overlook (z in [5..55])
    if (z > -6) {
      const hill = 3.2 * Math.exp(-Math.pow((z - 22) / 22, 2)) + Math.sin(x * 0.06) * 0.9;
      const micro = (worldFbm2(x * 0.08 + 4.1, z * 0.08, 4) - 0.5) * 2.2;
      const bankDrop = THREE.MathUtils.smoothstep(z, -6, 9);
      return THREE.MathUtils.lerp(-4.2, hill + micro, bankDrop);
    }
    // Castle island rocky promontory centered at (x = -4, z = -88)
    const dxC = (x + 4) / 34;
    const dzC = (z + 88) / 28;
    const islandDist = Math.hypot(dxC, dzC);
    if (islandDist < 1.35) {
      const crag = worldRidge2(x * 0.09 + 1.7, z * 0.09, 4) * 5.5;
      const plateau = 9.5 * Math.exp(-Math.pow(islandDist * 1.12, 3.0));
      const base = THREE.MathUtils.lerp(plateau + crag * (1.0 - Math.exp(-islandDist * 2.0)), -4.2, THREE.MathUtils.smoothstep(islandDist, 0.85, 1.35));
      if (base > -3.8) return base;
    }
    // Distant Alpine Range behind castle (z < -135)
    if (z < -125) {
      const tMount = THREE.MathUtils.smoothstep(-z, 125, 290);
      const r1 = worldRidge2(x * 0.014 + 2.3, z * 0.016, 5);
      const r2 = worldFbm2(x * 0.045, z * 0.045, 3);
      // Frame the castle with a dramatic valley pass in center and soaring peaks flanking it
      const valleyNotch = 0.58 + 0.52 * THREE.MathUtils.smoothstep(Math.abs(x + 4), 12, 115);
      return -3.5 + tMount * (r1 * 112 * valleyNotch + r2 * 18);
    }
    // Lakebed & side valley hills
    const sideBank = THREE.MathUtils.smoothstep(Math.abs(x), 68, 165);
    const sideHill = sideBank * (worldRidge2(x * 0.025, z * 0.025, 4) * 34 + 6);
    return -4.2 + sideHill;
  };

  // Build High-Density 260x260 Terrain Mesh
  const tGeo = new THREE.PlaneGeometry(460, 420, 256, 240);
  tGeo.rotateX(-Math.PI * 0.5);
  const tPos = tGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vz = tPos.getZ(i) - 135;
    tPos.setZ(i, vz);
    tPos.setY(i, evalHyruleHeight(vx, vz));
  }
  tGeo.computeVertexNormals();

  const terrainMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x234214),
    grassHigh: new THREE.Color(0x6c8d2b),
    rockDark: new THREE.Color(0x2c353e),
    rockLight: new THREE.Color(0x636e78),
    snowCol: new THREE.Color(0xf4f8fd),
    snowAlt: 36.0,
    waterAlt: WATER_Y,
  });
  const terrain = new THREE.Mesh(tGeo, terrainMat);
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  scene.add(terrain);

  // --- Planar Mirror Lake Water (THREE.Water) ---
  const pbr = getSharedPBR();
  const waterGeo = new THREE.PlaneGeometry(420, 260);
  const lake = new Water(waterGeo, {
    textureWidth: 384,
    textureHeight: 384,
    waterNormals: pbr.waterNormals,
    sunDirection: sunDir,
    sunColor: 0xfff3d1,
    waterColor: 0x16394a,
    distortionScale: 2.1,
    fog: true,
  });
  lake.rotation.x = -Math.PI * 0.5;
  lake.position.set(0, WATER_Y, -70);
  lake.material.uniforms.size.value = 4.2;
  scene.add(lake);

  // --- Architectural Gothic Hyrule Castle Complex + 9-Arch Stone Viaduct ---
  const castleGroup = new THREE.Group();
  const CX = -4, CZ = -88, CY = 8.8;
  castleGroup.position.set(CX, CY, CZ);

  const whiteStoneMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0xe4e7eb),
    mossColor: new THREE.Color(0x3b5328),
    mossStrength: 0.25,
    aoHeight: 5.0,
    aoBaseY: 6.0,
    tileX: 5,
    tileY: 5,
    roughness: 0.78,
  });
  const darkBaseStoneMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x8e98a2),
    mossColor: new THREE.Color(0x2d4420),
    mossStrength: 0.42,
    aoHeight: 6.0,
    aoBaseY: -2.0,
    tileX: 6,
    tileY: 3,
    roughness: 0.86,
  });
  const slateRoofMat = cloneTiledPBR(pbr.ashlarStone, 4, 6, {
    color: new THREE.Color(0x223952),
    roughness: 0.52,
    metalness: 0.16,
  });
  const goldSpireMat = new THREE.MeshStandardMaterial({
    color: 0xe6c365,
    metalness: 0.90,
    roughness: 0.22,
  });
  const darkWindowMat = new THREE.MeshStandardMaterial({
    color: 0x111924,
    roughness: 0.25,
    metalness: 0.4,
  });

  // Helper to build a ribbed octagonal gothic spire tower with buttresses & finial
  const addGothicTower = (tx, ty, tz, radius, height, roofH, hasButtresses = false) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, ty, tz);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, height, 12), whiteStoneMat);
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    tGrp.add(shaft);

    // Cornice corbel ring
    const cornice = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.10, radius * 0.98, 0.75, 12), darkBaseStoneMat);
    cornice.position.y = height;
    cornice.castShadow = true;
    tGrp.add(cornice);

    // Steep octagonal slate spire roof
    const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.14, roofH, 12), slateRoofMat);
    spire.position.y = height + 0.35 + roofH * 0.5;
    spire.castShadow = true;
    tGrp.add(spire);

    // Golden finial needle + orb
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, roofH * 0.32, 8), goldSpireMat);
    finial.position.y = height + roofH + roofH * 0.14;
    tGrp.add(finial);

    // Recessed lancet windows around upper shaft
    for (let a = 0; a < 4; a++) {
      const ang = (a / 4) * Math.PI * 2 + 0.35;
      const win = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.32, height * 0.38, 0.35), darkWindowMat);
      win.position.set(Math.sin(ang) * radius * 0.93, height * 0.62, Math.cos(ang) * radius * 0.93);
      win.rotation.y = ang;
      tGrp.add(win);
    }

    if (hasButtresses) {
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, height * 0.68, radius * 0.95), whiteStoneMat);
        fin.position.set(Math.sin(ang) * radius * 1.18, height * 0.34, Math.cos(ang) * radius * 1.18);
        fin.rotation.y = ang;
        fin.castShadow = true;
        tGrp.add(fin);
      }
    }

    castleGroup.add(tGrp);
    return tGrp;
  };

  // Multi-tiered fortress foundations & curtain walls
  const lowerKeep = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 21.0, 8.5, 16), darkBaseStoneMat);
  lowerKeep.position.y = 3.2;
  lowerKeep.castShadow = true;
  lowerKeep.receiveShadow = true;
  castleGroup.add(lowerKeep);

  const midBailey = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 14.2, 10.5, 12), whiteStoneMat);
  midBailey.position.y = 11.2;
  midBailey.castShadow = true;
  midBailey.receiveShadow = true;
  castleGroup.add(midBailey);

  // Cathedral Nave Hall with pitched slate roof
  const nave = new THREE.Mesh(new THREE.BoxGeometry(9.5, 11.5, 16.5), whiteStoneMat);
  nave.position.set(0, 16.5, 0);
  nave.castShadow = true;
  castleGroup.add(nave);

  // Grand Central Sanctum Spire + Staggered Flanking Towers (BotW silhouette!)
  addGothicTower(0, 16.0, -1.0, 4.4, 21.0, 15.5, true);
  addGothicTower(-6.8, 12.0, 2.2, 2.7, 16.5, 11.0, true);
  addGothicTower(6.8, 12.0, 2.2, 2.7, 16.0, 10.5, true);
  addGothicTower(-5.2, 13.5, -5.8, 2.5, 17.5, 11.5, false);
  addGothicTower(5.4, 13.5, -5.8, 2.5, 17.0, 11.2, false);
  addGothicTower(-11.8, 6.2, 4.5, 2.3, 13.5, 8.8, false);
  addGothicTower(11.8, 6.2, 4.5, 2.3, 13.8, 9.0, false);
  addGothicTower(-14.5, 4.2, -3.5, 2.1, 11.5, 7.6, false);
  addGothicTower(14.5, 4.2, -3.5, 2.1, 11.5, 7.6, false);
  addGothicTower(0, 6.5, 11.5, 2.8, 12.5, 8.5, true); // Gatehouse keep

  // Outer Curtain Bastion Ring & Turrets
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0) continue; // Leave gate opening
    const bx = Math.sin(a) * 19.2, bz = Math.cos(a) * 19.2;
    addGothicTower(bx, -1.0, bz, 1.7, 9.5, 5.6, false);
  }

  scene.add(castleGroup);

  // --- 9-Arch Stone Viaduct Bridge Spanning Across Reflective Lake ---
  const bridgeGroup = new THREE.Group();
  const bridgeZStart = -66, bridgeZEnd = -4;
  const spanCount = 8;
  const spanLen = (bridgeZEnd - bridgeZStart) / spanCount;

  // Roadway deck + crenellated stone parapets
  const deckLen = bridgeZEnd - bridgeZStart + 6;
  const deckZ = (bridgeZStart + bridgeZEnd) * 0.5;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, deckLen), darkBaseStoneMat);
  deck.position.set(CX + 1.5, 4.2, deckZ);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  for (const side of [-2.35, 2.35]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, deckLen), whiteStoneMat);
    parapet.position.set(CX + 1.5 + side, 5.1, deckZ);
    parapet.castShadow = true;
    bridgeGroup.add(parapet);
  }

  // Arched piers plunging down into the reflective lakebed
  for (let i = 0; i <= spanCount; i++) {
    const pz = bridgeZStart + i * spanLen;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5.8, 9.2, 2.2), darkBaseStoneMat);
    pier.position.set(CX + 1.5, -0.4, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    bridgeGroup.add(pier);

    if (i < spanCount) {
      // Spandrel arch ring tucked cleanly underneath roadway deck
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(spanLen * 0.36, 0.62, 8, 18, Math.PI),
        darkBaseStoneMat
      );
      arch.rotation.y = Math.PI * 0.5;
      arch.position.set(CX + 1.5, 0.65, pz + spanLen * 0.5);
      arch.castShadow = true;
      bridgeGroup.add(arch);
    }
  }
  scene.add(bridgeGroup);

  // --- Foreground Framing Props: Mossy Boulders & Weathered Hylian Waymarker ---
  const rockMat = cloneTiledPBR(pbr.cliffRock, 3, 3, {
    color: new THREE.Color(0x6c726c),
    roughness: 0.9,
  });

  const boulderSpecs = [
    [6.5, 22.5, 1.7, 1], [9.2, 18.2, 1.1, 2], [20.8, 17.0, 2.1, 3],
    [22.4, 24.0, 1.5, 4], [2.0, 15.0, 2.2, 5], [17.4, 12.5, 0.9, 6],
  ];
  for (const [bx, bz, br, seed] of boulderSpecs) {
    const b = createDisplacedBoulder(br, rockMat, seed);
    b.position.set(bx, evalHyruleHeight(bx, bz) + br * 0.25, bz);
    b.rotation.y = seed * 1.4;
    scene.add(b);
  }

  // Ancient Carved Stone Waymarker Pillar on Foreground Ridge (Parallax Anchor!)
  const pillarMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x9ca29a),
    mossColor: new THREE.Color(0x415c26),
    mossStrength: 0.58,
    aoHeight: 1.5,
    aoBaseY: evalHyruleHeight(8.4, 20.5),
    tileX: 2,
    tileY: 3,
  });
  const markerY = evalHyruleHeight(8.4, 20.5);
  const markerGrp = new THREE.Group();
  markerGrp.position.set(8.4, markerY, 20.5);
  markerGrp.rotation.set(0.04, -0.28, -0.04);
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 1.35), pillarMat);
  mBase.position.y = 0.25;
  mBase.castShadow = true;
  const mShaft = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.65, 0.88), pillarMat);
  mShaft.position.y = 1.65;
  mShaft.castShadow = true;
  const mCap = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.72, 4), pillarMat);
  mCap.rotation.y = Math.PI * 0.25;
  mCap.position.y = 3.32;
  mCap.castShadow = true;
  markerGrp.add(mBase, mShaft, mCap);
  scene.add(markerGrp);

  // --- 38,000 GPU-Instanced Wind-Animated Grass Blades Across Foreground Overlook ---
  const grass = createWindGrassField({
    count: 38000,
    areaX: 68,
    areaZ: 46,
    centerX: 10,
    centerZ: 20,
    heightFn: evalHyruleHeight,
    allowFn: (x, y) => y > WATER_Y + 1.2,
    bladeWidth: 0.08,
    bladeHeight: 0.78,
    baseCol: new THREE.Color(0x1f3b11),
    tipCol: new THREE.Color(0x96b43c),
    sunDir,
    sunCol: new THREE.Color(0xfff1be),
  });
  grass.material.uniforms.uFogColor.value.copy(fogColor);
  grass.material.uniforms.uFogDensity.value = 0.0028;
  scene.add(grass);

  // --- Soft Drifting Valley Mist Layers & Floating Meadow Pollen ---
  const mistLayers = [];
  for (let i = 0; i < 7; i++) {
    const m = createMistPlane(95 + i * 18, 22, 0xd8e8f4, 0.16);
    m.position.set(-40 + i * 15, WATER_Y + 4.5 + (i % 3) * 2.2, -92 - i * 8);
    scene.add(m);
    mistLayers.push({ mesh: m, baseX: m.position.x, speed: 0.6 + (i % 3) * 0.35 });
  }

  const pollen = createBokehParticles({
    count: 900,
    bounds: [48, 12, 38],
    center: [10, 5, 18],
    color: new THREE.Color(0xfff6d2),
    size: 0.22,
    opacity: 0.55,
  });
  scene.add(pollen);

  // --- Link & Zelda Twin Mounted Riders Galloping Across Hyrule Meadow (0:10-0:16) ---
  const createMeadowRider = ({ horseCol, maneCol, cloakCol, tunicCol, hairCol, hasSword = false, hasHood = false }) => {
    const root = new THREE.Group();
    const hMat = new THREE.MeshStandardMaterial({ color: horseCol, roughness: 0.50, metalness: 0.08 });
    const mMat = new THREE.MeshStandardMaterial({ color: maneCol, roughness: 0.80 });
    const cMat = new THREE.MeshStandardMaterial({ color: cloakCol, roughness: 0.78, side: THREE.DoubleSide });
    const tMat = new THREE.MeshStandardMaterial({ color: tunicCol, roughness: 0.76 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.52 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8c4a0, roughness: 0.65 });
    const tackMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.55, metalness: 0.22 });

    const body = new THREE.Group();
    body.position.y = 1.24;
    root.add(body);

    const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 10, 16), hMat);
    barrel.rotation.z = Math.PI * 0.5;
    barrel.scale.set(1.0, 1.0, 0.82);
    barrel.castShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), hMat);
    chest.position.set(0.48, 0.05, 0);
    chest.scale.set(1.08, 1.05, 0.84);
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), hMat);
    haunch.position.set(-0.52, 0.04, 0);
    haunch.scale.set(1.15, 1.02, 0.84);
    body.add(barrel, chest, haunch);

    const neckGrp = new THREE.Group();
    neckGrp.position.set(0.60, 0.16, 0);
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.22, 0.34, 0),
      new THREE.Vector3(0.42, 0.68, 0),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.17, 10, false), hMat);
    neck.scale.set(1.0, 1.0, 0.78);
    const mane = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.14, 0),
        new THREE.Vector3(0.08, 0.48, 0),
        new THREE.Vector3(0.26, 0.76, 0),
      ]), 8, 0.065, 8, false),
      mMat
    );
    const headGrp = new THREE.Group();
    headGrp.position.set(0.42, 0.70, 0);
    headGrp.rotation.z = -1.12;
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.125, 0.44, 12), hMat);
    muzzle.position.set(0.02, 0.22, 0);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.15, 6), hMat);
    earL.position.set(-0.08, -0.02, 0.065);
    earL.rotation.z = 1.05;
    const earR = earL.clone();
    earR.position.z = -0.065;
    headGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hMat), muzzle, earL, earR);
    neckGrp.add(neck, mane, headGrp);
    body.add(neckGrp);

    const tail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.86, 0.12, 0),
        new THREE.Vector3(-1.10, -0.14, 0),
        new THREE.Vector3(-1.24, -0.58, 0),
      ]), 8, 0.062, 8, false),
      mMat
    );
    body.add(tail);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.60), tackMat);
    saddle.position.y = 0.30;
    body.add(saddle);

    const legs = [];
    for (const [lx, lz, lp] of [[0.50, 0.18, 0], [0.50, -0.18, Math.PI], [-0.52, 0.18, Math.PI * 0.65], [-0.52, -0.18, Math.PI * 1.65]]) {
      const hip = new THREE.Group();
      hip.position.set(lx, -0.18, lz);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.055, 0.55, 8), hMat);
      upper.position.y = -0.27;
      const knee = new THREE.Group();
      knee.position.y = -0.53;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.040, 0.53, 8), hMat);
      lower.position.y = -0.26;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.058, 0.10, 8), mMat);
      hoof.position.y = -0.53;
      knee.add(lower, hoof);
      hip.add(upper, knee);
      body.add(hip);
      legs.push({ hip, knee, phase: lp });
    }

    const rider = new THREE.Group();
    rider.position.set(-0.02, 0.36, 0);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.68, 12), tMat);
    torso.position.y = 0.36;
    torso.rotation.z = -0.16;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), skinMat);
    head.position.set(0.09, 0.84, 0);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), hairMat);
    hair.position.set(0.05, 0.87, 0);
    hair.scale.set(1.15, 1.05, 1.02);
    rider.add(torso, head, hair);

    if (hasHood) {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 10), cMat);
      hood.position.set(0.02, 0.90, 0);
      hood.rotation.z = 0.42;
      rider.add(hood);
    } else {
      // Flowing princess golden hair streaming behind in the gallop wind
      const longHair = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 10), hairMat);
      longHair.position.set(-0.20, 0.72, 0);
      longHair.rotation.z = -0.82;
      rider.add(longHair);
    }

    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.04, 12, 1, true, -Math.PI * 0.45, Math.PI * 0.9), cMat);
    cape.position.set(-0.30, 0.36, 0);
    cape.rotation.z = -0.68;
    cape.rotation.y = Math.PI * 0.5;
    rider.add(cape);

    if (hasSword) {
      const sword = createMasterSwordMesh(0.46);
      sword.position.set(-0.20, 0.32, 0.14);
      sword.rotation.set(0.28, 0.2, 0.55);
      rider.add(sword);
    }

    body.add(rider);
    root.userData = { body, neckGrp, tail, cape, legs };
    return root;
  };

  // Link on chestnut steed (Epona) + Zelda on royal white steed
  const linkRider = createMeadowRider({
    horseCol: 0x5c341d, maneCol: 0xdfd3be, cloakCol: 0x1d472c, tunicCol: 0x204d31, hairCol: 0xd8b158, hasSword: true, hasHood: true,
  });
  const zeldaRider = createMeadowRider({
    horseCol: 0xebeef2, maneCol: 0xd8dce2, cloakCol: 0x254b8c, tunicCol: 0x2d5ba4, hairCol: 0xf2cf72, hasSword: false, hasHood: false,
  });
  linkRider.scale.setScalar(1.08);
  zeldaRider.scale.setScalar(1.05);
  scene.add(linkRider, zeldaRider);

  // Exclude high-elevation foreground grass & pollen from lake mirror pass (cuts vertex cost ~50%)
  const origLakeBefore = lake.onBeforeRender;
  lake.onBeforeRender = function (r, s, c, g, m, grp) {
    grass.visible = false;
    pollen.visible = false;
    origLakeBefore.call(this, r, s, c, g, m, grp);
    grass.visible = true;
    pollen.visible = true;
  };

  return {
    id: 2,
    audioKey: 'hyrule',
    title: 'ハイラル城と大平原',
    label: '02 ハイラル城と大平原',
    subtitle: '白亜のハイラル城と湖上の大石橋・草原を駆けるリンクとゼルダ',
    scene,
    fov: 42,
    bloomStrength: 0.16,
    exposure: 0.88,
    gradeTint: new THREE.Vector3(0.98, 1.00, 0.97),
    vignette: 0.38,
    update(t, p, camera, shotMode = 'castle_wide') {
      sky.material.uniforms.uTime.value = t;
      grass.material.uniforms.uTime.value = t;
      pollen.material.uniforms.uTime.value = t;
      lake.material.uniforms.time.value = t * 0.58;

      for (const ml of mistLayers) {
        ml.mesh.position.x = ml.baseX + Math.sin(t * 0.12 * ml.speed) * 8.0;
      }

      // Animate twin galloping riders along the sunlit foreground meadow crest
      const gallopCycle = ((t - 10.0) * 0.11 + 10.0) % 1.0;
      const riderPairs = [
        { mesh: linkRider,  x0: 24.0, x1: -2.0, zOff: 22.8, ph: 0.0 },
        { mesh: zeldaRider, x0: 21.8, x1: -4.4, zOff: 20.6, ph: 1.55 },
      ];
      riderPairs.forEach(({ mesh, x0, x1, zOff, ph }) => {
        const prog = shotMode === 'riders_close' ? THREE.MathUtils.lerp(0.18, 0.68, p) : gallopCycle;
        const rx = THREE.MathUtils.lerp(x0, x1, prog);
        const rz = zOff + Math.sin(prog * Math.PI * 1.4) * 1.6;
        const ry = evalHyruleHeight(rx, rz);
        const stride = t * 7.8 + ph;
        mesh.position.set(rx, ry + Math.abs(Math.sin(stride)) * 0.12, rz);
        mesh.rotation.y = Math.PI + 0.08 * Math.cos(prog * Math.PI * 1.4);

        const ud = mesh.userData;
        ud.body.rotation.z = Math.sin(stride) * 0.055;
        ud.neckGrp.rotation.z = Math.sin(stride - 0.5) * 0.09;
        ud.tail.rotation.z = Math.sin(t * 6.5 + ph) * 0.16;
        ud.cape.rotation.z = -0.68 + Math.sin(t * 8.2 + ph) * 0.12;
        for (const leg of ud.legs) {
          const a = Math.sin(stride + leg.phase);
          leg.hip.rotation.z = a * 0.58;
          leg.knee.rotation.z = Math.max(0, -a) * 0.72;
        }
      });

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'riders_close') {
        // Low kinetic tracking camera racing alongside Link & Zelda across the windswept plains
        const midX = (linkRider.position.x + zeldaRider.position.x) * 0.5;
        const midZ = (linkRider.position.z + zeldaRider.position.z) * 0.5;
        const camX = midX - THREE.MathUtils.lerp(5.2, 7.0, ease);
        const camZ = midZ + THREE.MathUtils.lerp(6.8, 5.2, ease);
        const camY = evalHyruleHeight(camX, camZ) + THREE.MathUtils.lerp(1.55, 2.15, ease);
        camera.position.set(camX, camY, camZ);
        camera.lookAt(midX - 0.8, Math.max(linkRider.position.y, zeldaRider.position.y) + 1.55, midZ - 2.0);
        return;
      }

      // Sweeping 3/4 scenic overlook crane push revealing riders, 9 viaduct arches & full Hyrule Castle spire
      const camX = THREE.MathUtils.lerp(18.5, 11.5, ease);
      const camZ = THREE.MathUtils.lerp(34.0, 21.5, ease);
      const groundY = evalHyruleHeight(camX, camZ);
      const camY = groundY + THREE.MathUtils.lerp(1.85, 3.65, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-3.5, -4.0, ease),
        THREE.MathUtils.lerp(18.5, 20.5, ease),
        -88
      );
    },
  };
}

// =========================================================================
// CUT 2: GREAT DEKU TREE, MASTER SWORD PEDESTAL, VOLUMETRIC GOD RAYS & FAIRIES
// =========================================================================
export function buildCutDekuForest(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x0d1f14);
  scene.fog = new THREE.FogExp2(fogColor, 0.018);

  const sunDir = new THREE.Vector3(0.38, 0.78, -0.50).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x0b2216),
    horizonCol: new THREE.Color(0x1f4228),
    sunCol: new THREE.Color(0xdcf5a8),
    cloudCol: new THREE.Color(0x88b478),
    cloudShadowCol: new THREE.Color(0x152c1c),
    cloudCoverage: 0.35,
    cloudSpeed: 0.008,
    radius: 400,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.55;

  const pbr = getSharedPBR();

  // Deep Forest Lighting: Emerald canopy ambient + bright sunbeam key light
  const hemi = new THREE.HemisphereLight(0x4b7848, 0x050b06, 0.22);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xd2e8aa, 1.75);
  sun.position.copy(sunDir).multiplyScalar(85);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 180;
  sun.shadow.camera.left = -36;
  sun.shadow.camera.right = 36;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -32;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // --- Sculpted Forest Clearing + Reflective Stream Pool ---
  const POOL_Y = -0.48;
  const evalForestHeight = (x, z) => {
    // Sunken forest mirror stream/pool between camera and pedestal (z in [5..16])
    const poolDist = Math.hypot((x - 0.5) / 8.5, (z - 10.5) / 4.2);
    const poolDip = -1.15 * Math.exp(-Math.pow(poolDist, 2.2));
    // Gentle rise around pedestal (0, 0) and Deku Tree mound (0, -18)
    const pedestalMound = 0.48 * Math.exp(-Math.hypot(x / 5.2, z / 5.2));
    const treeMound = 3.2 * Math.exp(-Math.pow(Math.hypot(x / 14, (z + 19) / 12), 2));
    const rim = THREE.MathUtils.smoothstep(Math.hypot(x, z + 4), 16, 52) * 5.5;
    const micro = (worldFbm2(x * 0.16 + 9.2, z * 0.16, 4) - 0.5) * 0.85;
    return poolDip + pedestalMound + treeMound + rim + micro;
  };

  const fGeo = new THREE.PlaneGeometry(150, 150, 180, 180);
  fGeo.rotateX(-Math.PI * 0.5);
  const fPos = fGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const vx = fPos.getX(i), vz = fPos.getZ(i) - 10;
    fPos.setZ(i, vz);
    fPos.setY(i, evalForestHeight(vx, vz));
  }
  fGeo.computeVertexNormals();

  const floorMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x0f2310),
    grassHigh: new THREE.Color(0x365b20),
    rockDark: new THREE.Color(0x161d16),
    rockLight: new THREE.Color(0x2e3b2d),
    snowCol: new THREE.Color(0x45682a),
    snowAlt: 999,
    waterAlt: POOL_Y,
    roughness: 0.92,
  });
  const forestFloor = new THREE.Mesh(fGeo, floorMat);
  forestFloor.receiveShadow = true;
  scene.add(forestFloor);

  // Foreground Reflective Forest Pool
  const forestPool = new Water(new THREE.PlaneGeometry(26, 16), {
    textureWidth: 384,
    textureHeight: 384,
    waterNormals: pbr.waterNormals,
    sunDirection: sunDir,
    sunColor: 0xdff8b0,
    waterColor: 0x07150d,
    distortionScale: 0.85,
    fog: true,
  });
  forestPool.rotation.x = -Math.PI * 0.5;
  forestPool.position.set(0.5, POOL_Y, 10.5);
  forestPool.material.uniforms.size.value = 8.0;
  scene.add(forestPool);

  // --- Colossal Parametric 3D Sculpted Great Deku Tree (Gnarled Bark + Buttress Roots!) ---
  const barkMat = cloneTiledPBR(pbr.ancientBark, 6, 5, {
    roughness: 0.92,
    normalScale: new THREE.Vector2(2.2, 2.2),
  });

  const dekuGroup = new THREE.Group();
  dekuGroup.position.set(0, 1.8, -20.5);

  const radSeg = 72, hSeg = 48, trunkH = 32;
  const trunkGeo = new THREE.CylinderGeometry(5.8, 10.5, trunkH, radSeg, hSeg, true);
  trunkGeo.translate(0, trunkH * 0.5 - 2.0, 0);
  const trPos = trunkGeo.attributes.position;
  for (let i = 0; i < trPos.count; i++) {
    const vx = trPos.getX(i), vy = trPos.getY(i), vz = trPos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const r = Math.hypot(vx, vz);
    const hNorm = Math.max(0, (vy + 2.0) / trunkH);

    // 7 twisting buttress root fins flaring dramatically at the base
    const twistAngle = angle + hNorm * 1.15;
    const buttress = Math.pow(0.5 + 0.5 * Math.cos(twistAngle * 7.0), 2.2) * Math.exp(-hNorm * 3.4) * 5.2;
    // Deep bark furrows & organic gnarl
    const furrow = (worldRidge2(Math.cos(twistAngle) * 2.8 + vy * 0.12, Math.sin(twistAngle) * 2.8, 4) - 0.45) * 1.35;
    // Upper crown flare
    const crownFlare = Math.pow(Math.max(0, hNorm - 0.55) / 0.45, 2.0) * 4.6;
    // Subtle ancient hollow cavity facing +Z toward the pedestal
    const frontAlign = Math.max(0, Math.cos(angle - Math.PI * 0.5));
    const hollow = Math.exp(-Math.pow((vy - 5.2) / 2.6, 2.0)) * Math.pow(frontAlign, 4.0) * -2.6;
    const brow = Math.exp(-Math.pow((vy - 9.4) / 1.4, 2.0)) * Math.pow(frontAlign, 3.0) * 1.5;

    const newR = Math.max(1.8, r + buttress + furrow + crownFlare + hollow + brow);
    trPos.setXYZ(i, Math.cos(angle) * newR, vy, Math.sin(angle) * newR);
  }
  trunkGeo.computeVertexNormals();
  const dekuTrunk = new THREE.Mesh(trunkGeo, barkMat);
  dekuTrunk.castShadow = true;
  dekuTrunk.receiveShadow = true;
  dekuGroup.add(dekuTrunk);

  // Snaking 3D Surface Roots & Massive Overhead Spreading Boughs (TubeGeometry)
  const branchBarkMat = cloneTiledPBR(pbr.ancientBark, 4, 2, {
    roughness: 0.92,
    normalScale: new THREE.Vector2(1.8, 1.8),
  });

  for (let r = 0; r < 9; r++) {
    const a = (r / 9) * Math.PI * 2 + 0.2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 6.5, 2.5, Math.sin(a) * 6.5),
      new THREE.Vector3(Math.cos(a + 0.15) * 11.5, 0.4, Math.sin(a + 0.15) * 11.5),
      new THREE.Vector3(Math.cos(a - 0.1) * 16.5, -0.8, Math.sin(a - 0.1) * 16.5),
      new THREE.Vector3(Math.cos(a + 0.08) * 21.0, -1.8, Math.sin(a + 0.08) * 21.0),
    ]);
    const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.95 - (r % 3) * 0.18, 10, false), branchBarkMat);
    rootMesh.castShadow = true;
    rootMesh.receiveShadow = true;
    dekuGroup.add(rootMesh);
  }

  // Dense Canopy Foliage Clusters (Displaced mossy leaf clouds)
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x264c1c,
    roughness: 0.85,
    metalness: 0.02,
  });
  const blossomCanopyMat = new THREE.MeshStandardMaterial({
    color: 0x3b6826,
    roughness: 0.82,
  });

  for (let b = 0; b < 11; b++) {
    const a = (b / 11) * Math.PI * 2;
    const reach = 14 + (b % 3) * 4.5;
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 5.2, 18.5 + (b % 2) * 2.5, Math.sin(a) * 5.2),
      new THREE.Vector3(Math.cos(a + 0.2) * (reach * 0.6), 21.5 + (b % 3) * 1.5, Math.sin(a + 0.2) * (reach * 0.6)),
      new THREE.Vector3(Math.cos(a - 0.1) * reach, 19.5 + (b % 2) * 2.5, Math.sin(a - 0.1) * reach),
    ]);
    const bough = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 18, 1.15, 10, false), branchBarkMat);
    bough.castShadow = true;
    dekuGroup.add(bough);

    // Leaf clusters along boughs (leaving central sunbeam opening!)
    for (let c = 0; c < 4; c++) {
      const pt = bCurve.getPoint(0.45 + c * 0.18);
      const leafCluster = createDisplacedBoulder(3.8 + (c % 2) * 1.4, (b + c) % 2 === 0 ? canopyMat : blossomCanopyMat, b * 7 + c);
      leafCluster.position.copy(pt).add(new THREE.Vector3(0, 1.8, 0));
      dekuGroup.add(leafCluster);
    }
  }
  scene.add(dekuGroup);

  // --- Surrounding Ancient Forest Trees + Dark Foreground Framing Trunks ---
  const forestTreePositions = [
    // Close foreground framing trunks (left & right cinema occlusion!)
    [-5.6, 20.5, 1.35], [6.2, 19.2, 1.45],
    // Midground & perimeter grove
    [-11.5, 11.0, 1.15], [12.4, 9.5, 1.2], [-15.0, 1.5, 1.3], [15.5, 0.5, 1.25],
    [-18.5, -9.0, 1.4], [18.0, -10.5, 1.35], [-24.0, -20.0, 1.6], [23.5, -19.5, 1.55],
    [-13.0, -32.0, 1.5], [14.0, -33.0, 1.5], [-26.0, 6.0, 1.4], [26.0, 5.0, 1.4],
  ];
  forestTreePositions.forEach(([tx, tz, sc], idx) => {
    const ty = evalForestHeight(tx, tz);
    const tHeight = 24 * sc;
    const tr = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65 * sc, 1.35 * sc, tHeight, 14, 8),
      branchBarkMat
    );
    tr.position.set(tx, ty + tHeight * 0.45, tz);
    tr.rotation.set((sHash(idx) - 0.5) * 0.08, idx * 0.9, (sHash(idx + 9) - 0.5) * 0.08);
    tr.castShadow = true;
    tr.receiveShadow = true;
    scene.add(tr);

    const crown = createDisplacedBoulder(4.2 * sc, canopyMat, idx + 30);
    crown.position.set(tx, ty + tHeight * 0.78, tz);
    scene.add(crown);
  });

  // Mossy Boulders around clearing & stream bank
  const mossRockMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x525c52),
    mossColor: new THREE.Color(0x2d541c),
    mossStrength: 0.75,
    aoHeight: 1.4,
    aoBaseY: -0.5,
    tileX: 2,
    tileY: 2,
  });
  for (const [rx, rz, rr, sd] of [
    [-4.2, 6.5, 1.1, 11], [4.8, 7.2, 1.25, 12], [-6.8, -2.5, 1.6, 13],
    [7.2, -3.8, 1.45, 14], [-3.5, 13.8, 0.85, 15], [3.9, 14.2, 0.95, 16],
  ]) {
    const rock = createDisplacedBoulder(rr, mossRockMat, sd);
    rock.position.set(rx, evalForestHeight(rx, rz) + rr * 0.2, rz);
    scene.add(rock);
  }

  // --- Hero Centerpiece: Sacred Master Sword in Weathered Stone Pedestal ---
  const pedY = evalForestHeight(0, 0);
  const pedGroup = new THREE.Group();
  pedGroup.position.set(0, pedY, 0);

  const pedStoneMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x88928a),
    mossColor: new THREE.Color(0x3a6422),
    mossStrength: 0.52,
    aoHeight: 1.2,
    aoBaseY: pedY,
    tileX: 3,
    tileY: 2,
  });

  // Tri-stepped carved circular sanctuary dais (smooth 24-segment bevelled stonework)
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.34, 24), pedStoneMat);
  step1.position.y = 0.17;
  step1.receiveShadow = true;
  step1.castShadow = true;
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.32, 24), pedStoneMat);
  step2.position.y = 0.48;
  step2.receiveShadow = true;
  step2.castShadow = true;
  const altarBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.02, 0.84, 24), pedStoneMat);
  altarBlock.position.y = 1.03;
  altarBlock.castShadow = true;
  altarBlock.receiveShadow = true;
  const altarCollar = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.055, 10, 28), pedStoneMat);
  altarCollar.rotation.x = Math.PI * 0.5;
  altarCollar.position.y = 1.44;
  pedGroup.add(step1, step2, altarBlock, altarCollar);

  // Embedded Master Sword (tip sunk cleanly inside altar stone, ricasso & Triforce crest gleaming above)
  const masterSword = createMasterSwordMesh(1.32);
  masterSword.rotation.y = Math.PI;
  masterSword.rotation.z = 0.03;
  masterSword.position.y = 0.56;
  pedGroup.add(masterSword);

  // Dedicated hero key + Deku hollow rim lights so Master Sword steel & gnarled bark gleam vividly
  const swordKeyLight = new THREE.PointLight(0xe6f2c0, 5.2, 18, 1.35);
  swordKeyLight.position.set(1.8, 4.4, 2.6);
  scene.add(swordKeyLight);

  const dekuRimLight = new THREE.PointLight(0x6db86a, 6.2, 26, 1.35);
  dekuRimLight.position.set(0, 7.8, -10.5);
  scene.add(dekuRimLight);

  scene.add(pedGroup);

  // --- 24,000 GPU-Instanced Forest Ferns & Wild Moss Grass ---
  const ferns = createWindGrassField({
    count: 24000,
    areaX: 38,
    areaZ: 38,
    centerX: 0,
    centerZ: 3,
    heightFn: evalForestHeight,
    allowFn: (x, y, z) => y > POOL_Y + 0.42 && Math.hypot(x, z) > 3.2,
    bladeWidth: 0.095,
    bladeHeight: 0.65,
    baseCol: new THREE.Color(0x0d220d),
    tipCol: new THREE.Color(0x5d8f34),
    sunDir,
    sunCol: new THREE.Color(0xdcf8a8),
  });
  ferns.material.uniforms.uFogColor.value.copy(fogColor);
  ferns.material.uniforms.uFogDensity.value = 0.018;
  scene.add(ferns);

  // --- 5 Diagonal 3D Volumetric God-Ray Shafts Streaming Through Canopy ---
  const godRays = [];
  const raySpecs = [
    [0.0, 13.5, 0.0, 1.4, 5.6, 30, 0.24],     // Hero beam directly onto Master Sword!
    [-5.5, 14.5, -8.5, 2.2, 8.2, 32, 0.17],   // Beam bathing Deku Tree left roots
    [6.5, 15.0, -7.0, 2.0, 7.5, 32, 0.16],    // Beam bathing Deku Tree right roots
    [-2.5, 15.5, -13.5, 2.8, 9.5, 34, 0.15],  // Deep Deku trunk beam
    [3.5, 13.0, 7.5, 1.3, 4.8, 28, 0.14],     // Foreground pool reflection beam
  ];
  for (const [rx, ry, rz, tr, br, h, op] of raySpecs) {
    const ray = createVolumetricGodRay({
      topRadius: tr,
      bottomRadius: br,
      height: h,
      color: new THREE.Color(0xcaf49c),
      opacity: op,
    });
    ray.position.set(rx + sunDir.x * 5, ry, rz + sunDir.z * 5);
    ray.rotation.z = sunDir.x * 0.42;
    ray.rotation.x = -sunDir.z * 0.36;
    scene.add(ray);
    godRays.push(ray);
  }

  // --- 3 Luminous Winged Fairies with Soft Elliptical Petal Wings & PointLights ---
  const fairies = [];
  const fairyConfigs = [
    { col: 0x8ef4ff, radius: 2.3, yBase: 2.4, speed: 1.35, phase: 0.0 },
    { col: 0xfff0a8, radius: 4.8, yBase: 3.5, speed: 0.92, phase: 2.1 },
    { col: 0xa8ffd2, radius: 3.6, yBase: 1.9, speed: 1.12, phase: 4.2 },
  ];
  const wingMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; void main(){ float d = length((vUv - 0.5) * vec2(2.0, 2.2)); if(d > 1.0) discard; float a = pow(1.0 - d, 1.8) * 0.62; gl_FragColor = vec4(vec3(0.9, 0.99, 1.0) * a, a); }`,
  });
  for (const cfg of fairyConfigs) {
    const fGrp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: pbr.bokehTex,
        color: cfg.col,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(0.85, 0.85, 0.85);

    const lWing = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), wingMat);
    lWing.position.set(-0.09, 0.04, 0);
    const rWing = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), wingMat);
    rWing.position.set(0.09, 0.04, 0);

    const light = new THREE.PointLight(cfg.col, 2.2, 9.5, 1.8);
    fGrp.add(core, halo, lWing, rWing, light);
    scene.add(fGrp);
    fairies.push({ fGrp, lWing, rWing, ...cfg });
  }

  // --- 0:22 Deku Forest Korok Spirits (Leaf-Masked Forest Sprites) ---
  const korokWoodMat = new THREE.MeshStandardMaterial({ color: 0x7b5636, roughness: 0.88 });
  const korokLeafMat = new THREE.MeshStandardMaterial({ color: 0x7bc244, roughness: 0.72, side: THREE.DoubleSide });
  const korokGoldLeafMat = new THREE.MeshStandardMaterial({ color: 0xc2b83e, roughness: 0.72, side: THREE.DoubleSide });
  const korokEyeMat = new THREE.MeshBasicMaterial({ color: 0x16120c });
  const koroks = [];
  const korokSpecs = [
    { x: -3.2, z: 4.8,  yOff: 0.0, sc: 0.85, rotY:  0.45, float: false, ph: 0.0, gold: false },
    { x: -2.1, z: 5.5,  yOff: 0.0, sc: 0.72, rotY:  0.22, float: false, ph: 1.4, gold: true  },
    { x:  3.6, z: 5.2,  yOff: 0.0, sc: 0.80, rotY: -0.52, float: false, ph: 2.6, gold: false },
    { x: -1.4, z: 4.1,  yOff: 1.5, sc: 0.76, rotY:  0.15, float: true,  ph: 3.8, gold: true  },
    { x:  2.4, z: -2.6, yOff: 0.0, sc: 0.90, rotY: -0.35, float: false, ph: 5.0, gold: false },
  ];
  for (const ks of korokSpecs) {
    const kGrp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.34, 8, 12), korokWoodMat);
    body.position.y = 0.44;
    body.castShadow = true;
    const twigTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.24, 6), korokWoodMat);
    twigTop.position.set(0.04, 0.76, -0.02);
    twigTop.rotation.z = -0.25;
    // Iconic maple/oak leaf mask facing forward (+Z)
    const leafSh = new THREE.Shape();
    leafSh.moveTo(0, 0.24);
    leafSh.quadraticCurveTo(0.24, 0.14, 0.22, -0.08);
    leafSh.quadraticCurveTo(0.10, -0.22, 0, -0.26);
    leafSh.quadraticCurveTo(-0.10, -0.22, -0.22, -0.08);
    leafSh.quadraticCurveTo(-0.24, 0.14, 0, 0.24);
    const mask = new THREE.Mesh(
      new THREE.ExtrudeGeometry(leafSh, { depth: 0.03, bevelEnabled: false }),
      ks.gold ? korokGoldLeafMat : korokLeafMat
    );
    mask.position.set(0, 0.48, 0.18);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), korokEyeMat);
    eyeL.position.set(-0.07, 0.52, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), korokEyeMat);
    mouth.position.set(0, 0.43, 0.22);
    // Tiny twig arms
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.24, 6), korokWoodMat);
    armL.position.set(-0.24, 0.42, 0.04);
    armL.rotation.z = 1.05;
    const armR = armL.clone();
    armR.position.x = 0.24;
    armR.rotation.z = -1.05;
    kGrp.add(body, twigTop, mask, eyeL, eyeR, mouth, armL, armR);

    let prop = null;
    if (ks.float) {
      prop = new THREE.Group();
      prop.position.set(0, 0.88, 0);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.11), korokLeafMat);
        blade.rotation.x = Math.PI * 0.5;
        blade.rotation.z = (b / 3) * Math.PI * 2;
        blade.position.set(Math.cos(blade.rotation.z) * 0.16, 0, Math.sin(blade.rotation.z) * 0.16);
        prop.add(blade);
      }
      kGrp.add(prop);
    }

    const baseY = evalForestHeight(ks.x, ks.z) + ks.yOff;
    kGrp.position.set(ks.x, baseY, ks.z);
    kGrp.rotation.y = ks.rotY;
    kGrp.scale.setScalar(ks.sc);
    scene.add(kGrp);
    koroks.push({ grp: kGrp, prop, baseY, ...ks });
  }

  // --- 0:24-0:26 Mossy Cave Exit Arch & Warm-Lit Forest Village Huts ---
  const caveArchGrp = new THREE.Group();
  caveArchGrp.position.set(-8.5, evalForestHeight(-8.5, 11.5), 11.5);
  caveArchGrp.rotation.y = 0.48;
  const caveArchRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 1.35, 9, 18, Math.PI), mossRockMat);
  caveArchRing.position.y = 1.2;
  caveArchRing.castShadow = true;
  caveArchGrp.add(caveArchRing);
  scene.add(caveArchGrp);

  const villageTimberMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.88 });
  const villageRoofMat = new THREE.MeshStandardMaterial({ color: 0x263f1e, roughness: 0.90 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({ color: 0xffd688, emissive: 0xff9828, emissiveIntensity: 1.75 });
  for (const [hx, hz, sc] of [[-12.8, -4.5, 1.0], [-15.2, -9.2, 1.15], [13.2, -5.8, 0.95]]) {
    const hy = evalForestHeight(hx, hz);
    const hut = new THREE.Group();
    hut.position.set(hx, hy, hz);
    hut.scale.setScalar(sc);
    const walls = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 2.2, 8), villageTimberMat);
    walls.position.y = 1.1;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.9, 8), villageRoofMat);
    roof.position.y = 3.0;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.16), lanternGlowMat);
    win.position.set(hx < 0 ? 1.48 : -1.48, 1.25, 0.55);
    win.rotation.y = hx < 0 ? 1.2 : -1.2;
    const hutLight = new THREE.PointLight(0xffa43c, 2.2, 9, 1.7);
    hutLight.position.set(hx < 0 ? 2.1 : -2.1, 1.5, 0.8);
    hut.add(walls, roof, win, hutLight);
    scene.add(hut);
  }

  // --- 1,800 Floating Golden-Emerald Forest Pollen Spores ---
  const spores = createBokehParticles({
    count: 1800,
    bounds: [38, 20, 42],
    center: [0, 7, -4],
    color: new THREE.Color(0xd8f8a4),
    size: 0.20,
    opacity: 0.68,
  });
  scene.add(spores);

  const origPoolBefore = forestPool.onBeforeRender;
  forestPool.onBeforeRender = function (r, s, c, g, m, grp) {
    ferns.visible = false;
    spores.visible = false;
    origPoolBefore.call(this, r, s, c, g, m, grp);
    ferns.visible = true;
    spores.visible = true;
  };

  return {
    id: 3,
    audioKey: 'deku',
    title: '太古のデクの森と聖なる台座',
    label: '03 太古のデクの森と聖なる台座',
    subtitle: '木漏れ日のゴッドレイ・コログと妖精が舞う退魔の剣とデクの樹',
    scene,
    fov: 39,
    bloomStrength: 0.20,
    exposure: 0.80,
    gradeTint: new THREE.Vector3(0.93, 1.01, 0.94),
    vignette: 0.48,
    update(t, p, camera, shotMode = 'pedestal') {
      sky.material.uniforms.uTime.value = t;
      ferns.material.uniforms.uTime.value = t;
      spores.material.uniforms.uTime.value = t;
      forestPool.material.uniforms.time.value = t * 0.42;
      for (const ray of godRays) ray.material.uniforms.uTime.value = t;

      for (const k of koroks) {
        k.grp.rotation.z = Math.sin(t * 4.2 + k.ph) * 0.10;
        k.grp.position.y = k.baseY + (k.float ? Math.sin(t * 2.4 + k.ph) * 0.26 : Math.abs(Math.sin(t * 3.2 + k.ph)) * 0.08);
        if (k.prop) k.prop.rotation.y = t * 14.0;
      }

      for (const f of fairies) {
        const ang = t * f.speed + f.phase;
        f.fGrp.position.set(
          Math.cos(ang) * f.radius,
          f.yBase + Math.sin(t * 2.4 + f.phase) * 0.48,
          Math.sin(ang) * f.radius - 0.5
        );
        const flap = Math.sin(t * 32.0 + f.phase) * 0.65;
        f.lWing.rotation.y = flap;
        f.rWing.rotation.y = -flap;
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'korok') {
        // 0:20-0:23.5 Intimate sunbeam close-up on Korok spirits dancing in the sacred clearing
        camera.position.set(
          THREE.MathUtils.lerp(-4.6, -1.6, ease),
          THREE.MathUtils.lerp(1.45, 1.65, ease),
          THREE.MathUtils.lerp(9.6, 7.6, ease)
        );
        camera.lookAt(
          THREE.MathUtils.lerp(-2.4, -1.5, ease),
          THREE.MathUtils.lerp(1.1, 1.35, ease),
          3.2
        );
        return;
      }
      if (shotMode === 'cave_village') {
        // 0:23.5-0:27.0 Emerging through the mossy cave arch toward the glowing forest village & Deku Tree
        camera.position.set(
          THREE.MathUtils.lerp(-10.2, -6.2, ease),
          THREE.MathUtils.lerp(2.4, 2.9, ease),
          THREE.MathUtils.lerp(14.8, 7.2, ease)
        );
        camera.lookAt(
          THREE.MathUtils.lerp(-9.0, -5.5, ease),
          THREE.MathUtils.lerp(2.8, 3.8, ease),
          -9.5
        );
        return;
      }

      // Reverent dolly glide revealing the reflective forest stream pool, Master Sword, and Deku Tree crown
      const camX = THREE.MathUtils.lerp(-2.4, 1.1, ease);
      const camZ = THREE.MathUtils.lerp(20.2, 12.8, ease);
      const camY = THREE.MathUtils.lerp(2.05, 2.65, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-0.2, 0.0, ease),
        THREE.MathUtils.lerp(4.2, 4.9, ease),
        -9.5
      );
    },
  };
}
