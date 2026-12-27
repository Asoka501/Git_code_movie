// =========================================================================
// BATCH 3 CINEMATIC 3D VFX SCENES (FINAL 5 CUTS — COMPLETING ALL 13 CUTS)
// - CUT 07: HOODED HERO & HOPE (Billowing Cloak + Hylian Shield + Dawn Valley)
// - CUT 08: GOLDEN BADLANDS & LUMINOUS MUSHROOM CAVERN (Bioluminescent Grotto + Mesas)
// - CUT 09: VOLCANIC LAVA CAVERN & DEMON KING THRONE (Molten Magma GLSL + Ganondorf)
// - CUT 11: TWILIGHT CRAG & BEAST ROAR (Storm Lightning + Colossal Horned Monster)
// - CUT 13: THE LEGEND OF ZELDA 3D FORGED METALLIC TITLE FINALE
// =========================================================================

import * as THREE from 'three';
import {
  getSharedPBR,
  cloneTiledPBR,
  worldFbm2,
  worldRidge2,
  createProceduralTerrainMaterial,
  createVolumetricSkyDome,
  bakeSkyEnvironment,
  createVolumetricGodRay,
  createWindGrassField,
  createBokehParticles,
} from './materials_vfx.js?v=5.0';
import { createMasterSwordMesh, createDisplacedBoulder, createMistPlane } from './cuts_overworld.js?v=7.0';
import {
  createNaturalCarvedRockMaterial,
  createFireFlames,
  createSmokePlume,
} from './cuts_drama_batch2.js?v=7.0';

function sHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// =========================================================================
// CUT 07: HOODED HERO ON DAWN PRECIPICE (Billowing Cloak, Hylian Shield & Hope)
// =========================================================================
export function buildCutHoodedHero(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0xcabca6);
  scene.fog = new THREE.FogExp2(fogColor, 0.0030);

  // Off-axis breaking dawn sun giving the Hero an iconic golden rim silhouette
  const sunDir = new THREE.Vector3(-0.56, 0.27, -0.78).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x143658),
    horizonCol: new THREE.Color(0xe6c294),
    sunCol: new THREE.Color(0xffe09c),
    cloudCol: new THREE.Color(0xfff1dc),
    cloudShadowCol: new THREE.Color(0x465a74),
    cloudCoverage: 0.48,
    cloudSpeed: 0.015,
    radius: 1000,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.78;

  const hemi = new THREE.HemisphereLight(0xaad2ec, 0x2a3622, 0.65);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe2a6, 3.6);
  sun.position.copy(sunDir).multiplyScalar(180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 300;
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Warm front-right fill bounce so the Hylian Shield crest & woven green cloak detail read vividly
  const heroFill = new THREE.PointLight(0xffdca2, 10.5, 16, 1.4);
  heroFill.position.set(2.4, 3.2, 2.2);
  scene.add(heroFill);

  // --- Vast Distant Sunlit Valley & Mountain Horizon Below the Precipice ---
  const evalValleyHeight = (x, z) => {
    // Foreground cliff plateau where Hero stands (z in [-5..22], x in [-16..14])
    const cliffDist = Math.hypot((x + 1.0) / 14.5, (z - 4.5) / 11.5);
    if (cliffDist < 1.35) {
      const plateau = THREE.MathUtils.lerp(0.5, -24.0, THREE.MathUtils.smoothstep(cliffDist, 0.72, 1.35));
      const micro = (worldFbm2(x * 0.22 + 2.1, z * 0.22, 3) - 0.5) * 0.55;
      return plateau + micro;
    }
    // Deep misty valley floor dropping below cliff, rising to sweeping distant alpine ranges
    const distMount = THREE.MathUtils.smoothstep(-z, 55, 220);
    const r1 = worldRidge2(x * 0.015 + 4.2, z * 0.016, 5);
    const r2 = worldFbm2(x * 0.04, z * 0.04, 3);
    const valleyNotch = 0.52 + 0.58 * THREE.MathUtils.smoothstep(Math.abs(x - 14), 10, 95);
    return -26.0 + distMount * (r1 * 96.0 * valleyNotch + r2 * 16.0);
  };

  const tGeo = new THREE.PlaneGeometry(420, 380, 200, 180);
  tGeo.rotateX(-Math.PI * 0.5);
  const tPos = tGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i), vz = tPos.getZ(i) - 125;
    tPos.setZ(i, vz);
    tPos.setY(i, evalValleyHeight(vx, vz));
  }
  tGeo.computeVertexNormals();

  const terrainMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x233c18),
    grassHigh: new THREE.Color(0x6d8432),
    rockDark: new THREE.Color(0x262e36),
    rockLight: new THREE.Color(0x5a646e),
    snowCol: new THREE.Color(0xf4f7fc),
    snowAlt: 34.0,
    waterAlt: -40.0,
    roughness: 0.88,
  });
  const valleyMesh = new THREE.Mesh(tGeo, terrainMat);
  valleyMesh.receiveShadow = true;
  valleyMesh.castShadow = true;
  scene.add(valleyMesh);

  // Sculpted Craggy Cliff Promontory Outcrop Jutting Over the Valley Abyss
  const cliffRockMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x5a605e),
    mossColor: new THREE.Color(0x3a5422),
    mossStrength: 0.52,
    tileX: 3,
    tileY: 3,
    roughness: 0.86,
    normalStrength: 1.4,
  });

  const precipice = createDisplacedBoulder(4.8, cliffRockMat, 41);
  precipice.scale.set(1.25, 0.72, 1.45);
  precipice.position.set(-0.9, -1.65, -2.2);
  scene.add(precipice);

  for (const [bx, by, bz, br, sd] of [
    [-4.8, -0.4, -0.8, 1.8, 42], [3.6, -0.8, -1.5, 1.5, 43], [-2.8, -0.2, 2.5, 1.3, 44],
  ]) {
    const b = createDisplacedBoulder(br, cliffRockMat, sd);
    b.position.set(bx, by, bz);
    scene.add(b);
  }

  // --- HERO CENTERPIECE: Sculpted 3D Hooded Hylian Traveler with Billowing Cloak & Hylian Shield ---
  const heroGrp = new THREE.Group();
  heroGrp.position.set(-1.15, 0.72, -1.85);
  heroGrp.rotation.y = -0.34; // Standing in dramatic 3/4 back profile overlooking sunlit valley

  const cloakGreenMat = new THREE.MeshStandardMaterial({ color: 0x1c3d28, roughness: 0.86, metalness: 0.04 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x1e3852, roughness: 0.78, metalness: 0.08 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.62, metalness: 0.16 });
  const hairGoldMat = new THREE.MeshStandardMaterial({ color: 0xc8a454, roughness: 0.60 });
  const shieldBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e3c82, roughness: 0.28, metalness: 0.82 });
  const shieldSilverMat = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.22, metalness: 0.92 });
  const goldCrestMat = new THREE.MeshStandardMaterial({ color: 0xf0c858, roughness: 0.22, metalness: 0.92, emissive: 0x422d06, emissiveIntensity: 0.25 });
  const crimsonBirdMat = new THREE.MeshStandardMaterial({ color: 0x9c2020, roughness: 0.34, metalness: 0.55 });

  // Grounded heroic boots & trouser legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.96, 14), leatherMat);
    leg.position.set(side * 0.16, 0.48, side > 0 ? -0.08 : 0.06);
    leg.rotation.x = side > 0 ? -0.10 : 0.06;
    leg.castShadow = true;
    heroGrp.add(leg);
  }

  // Belted tunic torso + sculpted shoulders + hooded mantle
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.78, 18), tunicMat);
  torso.position.y = 1.28;
  torso.castShadow = true;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.10, 18), leatherMat);
  belt.position.y = 0.98;
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.36, 18), cloakGreenMat);
  mantle.position.y = 1.56;
  mantle.castShadow = true;

  // Articulated Head + Heroic Front Face + Animated Hood-Lift Pivot (for 1:04-1:07 Link Face Reveal!)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe9c49e, roughness: 0.60 });
  const eyeBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b8ed6, emissive: 0x164470, emissiveIntensity: 0.45, roughness: 0.18 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x8a6d32, roughness: 0.72 });

  const faceGrp = new THREE.Group();
  faceGrp.position.set(0, 1.83, -0.02);
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), skinMat);
  headSphere.scale.set(0.88, 1.08, 0.94);
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.174, 16, 14), hairGoldMat);
  hairCrown.position.set(0, 0.04, 0.02);
  hairCrown.scale.set(0.95, 1.02, 1.02);
  // Swept golden bangs & Hylian pointed ears framing the face (-Z faces the dawn valley!)
  for (const s of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 8), hairGoldMat);
    bang.position.set(s * 0.068, 0.06, -0.14);
    bang.rotation.set(0.32, 0, s * 0.38);
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 8), hairGoldMat);
    sideLock.position.set(s * 0.135, -0.03, -0.08);
    sideLock.rotation.z = s * 0.16;
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.13, 6), skinMat);
    ear.position.set(s * 0.165, 0.00, 0.00);
    ear.rotation.z = -s * 1.18;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 10), eyeBlueMat);
    eye.position.set(s * 0.052, 0.015, -0.145);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.016), browMat);
    brow.position.set(s * 0.052, 0.052, -0.150);
    brow.rotation.z = -s * 0.12;
    faceGrp.add(bang, sideLock, ear, eye, brow);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.052, 6), skinMat);
  nose.position.set(0, -0.015, -0.158);
  nose.rotation.x = -Math.PI * 0.45;
  faceGrp.add(headSphere, hairCrown, nose);

  const hoodLiftPivot = new THREE.Group();
  hoodLiftPivot.position.set(0, 1.72, 0.12);
  const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.225, 16, 14), cloakGreenMat);
  hoodBack.scale.set(0.96, 1.15, 1.18);
  hoodBack.position.set(0, 0.12, -0.10);
  hoodBack.castShadow = true;
  const hoodTip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 14), cloakGreenMat);
  hoodTip.position.set(0, 0.16, 0.06);
  hoodTip.rotation.x = 1.05;
  hoodLiftPivot.add(hoodBack, hoodTip);

  const faceKeyLight = new THREE.PointLight(0xffe2a8, 0.0, 6.0, 1.4);
  faceKeyLight.position.set(-0.35, 2.02, -0.95);
  heroGrp.add(torso, belt, mantle, faceGrp, hoodLiftPivot, faceKeyLight);

  // Arms resting purposefully at sides (right arm raises gently during hood-lift reveal)
  const heroArms = [];
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.30, 1.54, -0.02);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.56, 8, 12), tunicMat);
    arm.position.y = -0.28;
    arm.castShadow = true;
    armPivot.rotation.z = side * 0.14;
    armPivot.add(arm);
    heroGrp.add(armPivot);
    heroArms.push(armPivot);
  }

  // Sculpted Metallic Hylian Kite Shield Strapped Cleanly Over Cloak
  const shieldGrp = new THREE.Group();
  shieldGrp.position.set(-0.08, 1.34, 0.36);
  shieldGrp.rotation.set(0.06, 0.10, -0.10);

  const shShape = new THREE.Shape();
  shShape.moveTo(0, 0.44);
  shShape.lineTo(0.28, 0.38);
  shShape.quadraticCurveTo(0.32, -0.02, 0.20, -0.28);
  shShape.lineTo(0, -0.46);
  shShape.lineTo(-0.20, -0.28);
  shShape.quadraticCurveTo(-0.32, -0.02, -0.28, 0.38);
  shShape.closePath();

  const shBody = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }),
    shieldBlueMat
  );
  shBody.castShadow = true;
  const shRim = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.032, bevelSegments: 2 }),
    shieldSilverMat
  );
  shRim.position.z = -0.01;
  shieldGrp.add(shBody, shRim);

  // Golden Triforce + Crimson Loftwing Emblem on Shield Face
  for (const [tx, ty] of [[0, 0.24], [-0.055, 0.14], [0.055, 0.14]]) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.082, 3), goldCrestMat);
    tri.position.set(tx, ty, 0.062);
    tri.scale.set(1, 1, 0.35);
    shieldGrp.add(tri);
  }
  const birdWing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.025), crimsonBirdMat);
  birdWing.position.set(0, -0.04, 0.055);
  const birdTail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 3), crimsonBirdMat);
  birdTail.rotation.z = Math.PI;
  birdTail.position.set(0, -0.18, 0.055);
  shieldGrp.add(birdWing, birdTail);
  heroGrp.add(shieldGrp);

  // Master Sword Scabbard & Winged Hilt Protruding Over Right Shoulder
  const swordScabbard = new THREE.Group();
  swordScabbard.position.set(0.16, 1.34, 0.31);
  swordScabbard.rotation.set(0.04, 0.06, -0.44);
  const scabTube = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.055), shieldBlueMat);
  scabTube.position.y = -0.18;
  const scabTrim = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.12, 0.065), goldCrestMat);
  scabTrim.position.y = 0.28;
  const swordHilt = createMasterSwordMesh(0.62);
  swordHilt.position.set(0, -0.60, 0);
  swordScabbard.add(scabTube, scabTrim, swordHilt);
  heroGrp.add(swordScabbard);

  // Custom GLSL Wind-Billowing Travel Cloak & Fluttering Scarf (sits neatly beneath shield at shoulders!)
  const cloakGeo = new THREE.PlaneGeometry(0.95, 1.55, 14, 22);
  cloakGeo.translate(0, -0.775, 0);
  const cloakShaderMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uBaseCol: { value: new THREE.Color(0x193824) },
      uRimCol: { value: new THREE.Color(0xffe09c) },
      uSunDir: { value: sunDir.clone() },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec3 p = position;
        float pin = 1.0 - uv.y;
        p.x *= (0.58 + 0.72 * pin);
        float wave1 = sin(uTime * 3.8 - pin * 5.4 + uv.x * 2.5);
        float wave2 = cos(uTime * 5.2 - pin * 8.2);
        p.x += (0.52 + wave1 * 0.22 + wave2 * 0.08) * pin * pin;
        p.z += (0.28 + wave1 * 0.14) * pin * pin;
        p.y += wave2 * 0.05 * pin;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      uniform vec3 uBaseCol;
      uniform vec3 uRimCol;
      uniform vec3 uSunDir;
      void main() {
        float weave = 0.88 + 0.12 * sin(vUv.y * 65.0) * cos(vUv.x * 45.0);
        float fold = 0.68 + 0.32 * sin(vUv.x * 16.0 + vUv.y * 4.0);
        float sunRim = pow(max(dot(abs(vNormalW), uSunDir), 0.0), 2.2) * 0.55;
        float edgeGlow = smoothstep(0.32, 0.50, abs(vUv.x - 0.5)) * 0.42;
        vec3 col = uBaseCol * weave * fold + uRimCol * (sunRim + edgeGlow * 0.45);
        float hemFray = smoothstep(0.0, 0.08 + 0.05 * sin(vUv.x * 28.0), vUv.y);
        if (hemFray < 0.05) discard;
        gl_FragColor = vec4(col, hemFray);
      }
    `,
  });
  const billowingCloak = new THREE.Mesh(cloakGeo, cloakShaderMat);
  billowingCloak.position.set(0.0, 1.64, 0.16);
  heroGrp.add(billowingCloak);

  scene.add(heroGrp);

  // --- 3 Sweeping Dawn God-Ray Shafts Piercing the Misty Valley Ahead ---
  const godRays = [];
  for (const [gx, gy, gz, tr, br, h, op] of [
    [6.5, 16.0, -34.0, 3.0, 13.0, 48, 0.24],
    [-8.5, 18.0, -52.0, 3.6, 15.0, 52, 0.19],
    [18.0, 19.0, -68.0, 4.2, 18.0, 56, 0.18],
  ]) {
    const ray = createVolumetricGodRay({
      topRadius: tr,
      bottomRadius: br,
      height: h,
      color: new THREE.Color(0xffe6a6),
      opacity: op,
    });
    ray.position.set(gx, gy, gz);
    ray.rotation.z = -0.36;
    ray.rotation.x = 0.18;
    scene.add(ray);
    godRays.push(ray);
  }

  // Valley mist ribbons rolling far beneath the cliff edge
  const mistLayers = [];
  for (let i = 0; i < 6; i++) {
    const m = createMistPlane(120 + i * 24, 24, 0xf2dfc4, 0.22);
    m.position.set(-25 + i * 16, -8.5 + (i % 3) * 3.5, -42 - i * 16);
    scene.add(m);
    mistLayers.push({ mesh: m, baseX: m.position.x, spd: 0.45 + (i % 3) * 0.22, ph: i });
  }

  // 16,000 Wind-Swept Golden-Emerald Cliff Grass Blades
  const cliffGrass = createWindGrassField({
    count: 16000,
    areaX: 26,
    areaZ: 20,
    centerX: -1,
    centerZ: 3.5,
    heightFn: evalValleyHeight,
    allowFn: (x, y, z) => y > -1.0 && Math.hypot(x + 1.15, z + 1.85) > 2.2,
    bladeWidth: 0.08,
    bladeHeight: 0.72,
    baseCol: new THREE.Color(0x203814),
    tipCol: new THREE.Color(0xc2b84a),
    sunDir,
    sunCol: new THREE.Color(0xffe8a8),
  });
  cliffGrass.material.uniforms.uFogColor.value.copy(fogColor);
  cliffGrass.material.uniforms.uFogDensity.value = 0.0030;
  scene.add(cliffGrass);

  const windMotes = createBokehParticles({
    count: 1400,
    bounds: [40, 18, 42],
    center: [2, 5, -6],
    color: new THREE.Color(0xfff0be),
    size: 0.21,
    opacity: 0.60,
  });
  scene.add(windMotes);

  return {
    id: 7,
    audioKey: 'hero',
    title: '希望を継ぐフードの旅人',
    label: '07 希望を継ぐフードの旅人',
    subtitle: '暁光差す断崖に立つ緑衣の旅人・風に靡くマントと背のハイリアの盾',
    scene,
    fov: 38,
    bloomStrength: 0.36,
    gradeTint: new THREE.Vector3(1.04, 1.01, 0.95),
    vignette: 0.34,
    update(t, p, camera, shotMode = 'precipice') {
      sky.material.uniforms.uTime.value = t;
      cloakShaderMat.uniforms.uTime.value = t;
      cliffGrass.material.uniforms.uTime.value = t;
      windMotes.material.uniforms.uTime.value = t;
      for (const ray of godRays) ray.material.uniforms.uTime.value = t;
      for (const ml of mistLayers) {
        ml.mesh.position.x = ml.baseX + Math.sin(t * 0.12 * ml.spd + ml.ph) * 9.0;
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'hood_reveal') {
        // 1:04-1:08 Dramatic Link Hood-Lift Face Close-Up illuminated by golden dawn
        const lift = THREE.MathUtils.smoothstep(p, 0.12, 0.72);
        hoodLiftPivot.rotation.x = lift * 1.42;
        hoodLiftPivot.position.y = 1.72 - lift * 0.14;
        hoodLiftPivot.position.z = 0.12 + lift * 0.10;
        // Right hand gently pulls hood back, then settles
        const handLift = Math.sin(Math.min(1, p * 1.15) * Math.PI);
        heroArms[0].rotation.x = -handLift * 1.65;
        heroArms[0].rotation.z = -0.14 - handLift * 0.25;
        faceKeyLight.intensity = 6.5 + lift * 5.0;

        // World-space front-3/4 close-up on Link's face
        const headWorld = new THREE.Vector3(0, 1.84, -0.05).applyMatrix4(heroGrp.matrixWorld);
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(heroGrp.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(heroGrp.quaternion);
        const camDist = THREE.MathUtils.lerp(1.58, 1.12, ease);
        camera.position.copy(headWorld)
          .addScaledVector(fwd, camDist)
          .addScaledVector(right, THREE.MathUtils.lerp(-0.42, 0.22, ease))
          .add(new THREE.Vector3(0, THREE.MathUtils.lerp(-0.08, 0.05, ease), 0));
        camera.lookAt(headWorld.x, headWorld.y + 0.02, headWorld.z);
        return;
      }

      // Reset hood & arms for wide back-profile precipice shot
      hoodLiftPivot.rotation.x = 0;
      hoodLiftPivot.position.set(0, 1.72, 0.12);
      heroArms[0].rotation.set(0, 0, -0.14);
      faceKeyLight.intensity = 0.0;

      // Heroic orbiting over-the-shoulder crane reveal framing Hero on left-center & dawn valley opening right
      const camX = THREE.MathUtils.lerp(-2.5, 1.35, ease);
      const camY = THREE.MathUtils.lerp(2.25, 2.75, ease);
      const camZ = THREE.MathUtils.lerp(4.6, 2.75, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-0.4, 1.2, ease),
        THREE.MathUtils.lerp(2.0, 2.35, ease),
        -12.0
      );
    },
  };
}

// =========================================================================
// CUT 08: GOLDEN BADLANDS & LUMINOUS MUSHROOM CAVERN
// =========================================================================
function createLuminousMushroom(scale, capColor, glowColor, seed = 0) {
  const grp = new THREE.Group();

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xb6ccd4,
    emissive: glowColor,
    emissiveIntensity: 0.35,
    roughness: 0.62,
  });

  const capMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCapCol: { value: new THREE.Color(capColor) },
      uGlowCol: { value: new THREE.Color(glowColor) },
      uSeed: { value: seed },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vLocal;
      varying vec3 vViewDir;
      void main() {
        vLocal = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vNormal;
      varying vec3 vLocal;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform vec3 uCapCol;
      uniform vec3 uGlowCol;
      uniform float uSeed;

      float hash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.2);
        return fract(p.x * p.y);
      }

      void main() {
        float pulse = 0.84 + 0.16 * sin(uTime * 2.2 + uSeed);
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float rim = pow(1.0 - ndv, 2.0);

        // Organic radial veins + smooth circular glowing bioluminescent spots (zero blocky grid!)
        float ang = atan(vLocal.z, vLocal.x);
        float rad = length(vLocal.xz);
        float veins = (0.5 + 0.5 * sin(ang * 18.0 + sin(rad * 8.0))) * smoothstep(0.08, 0.55, rad);
        vec2 p = vLocal.xz * 7.5 + vec2(uSeed * 1.7, uSeed * 0.9);
        vec2 cell = floor(p);
        vec2 f = fract(p) - 0.5;
        float rnd = hash(cell);
        vec2 jitter = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.35;
        float spotD = length(f - jitter);
        float spot = smoothstep(0.26, 0.05, spotD) * step(0.45, rnd) * smoothstep(0.05, 0.45, vLocal.y);
        float gillMask = smoothstep(0.20, -0.02, vLocal.y);

        vec3 col = uCapCol * (0.42 + 0.58 * ndv) * (0.86 + 0.22 * veins);
        col += uGlowCol * (rim * 1.10 + spot * 1.05 + veins * 0.28 + gillMask * 1.45) * pulse;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // Gently curving organic stem
  const bend = (sHash(seed + 1) - 0.5) * 0.35;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bend * 0.5, 0.55, 0),
    new THREE.Vector3(bend, 1.12, 0.04),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.11, 10, false), stemMat);
  grp.add(stem);

  // Sculpted organic domed mushroom cap with slight ruffled rim
  const capGeo = new THREE.SphereGeometry(0.62, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const cPos = capGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i), vy = cPos.getY(i), vz = cPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const ruffle = 1.0 + Math.sin(ang * 7.0 + seed) * 0.07;
    cPos.setXYZ(i, vx * ruffle, vy * 0.68, vz * ruffle);
  }
  capGeo.computeVertexNormals();
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.set(bend, 1.05, 0.04);
  grp.add(cap);

  // Glowing luminous gill disc under the cap
  const gill = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 20),
    new THREE.MeshBasicMaterial({ color: glowColor, side: THREE.DoubleSide })
  );
  gill.rotation.x = Math.PI * 0.5;
  gill.position.set(bend, 0.98, 0.04);
  grp.add(gill);

  grp.scale.setScalar(scale);
  grp.userData.capMat = capMat;
  return grp;
}

export function buildCutBadlandsMushroom(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0xcfa574);
  scene.fog = new THREE.FogExp2(fogColor, 0.0032);

  const sunDir = new THREE.Vector3(0.56, 0.30, -0.77).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x16446a),
    horizonCol: new THREE.Color(0xe6b67c),
    sunCol: new THREE.Color(0xffd68c),
    cloudCol: new THREE.Color(0xfff0d4),
    cloudShadowCol: new THREE.Color(0x5e5868),
    cloudCoverage: 0.36,
    cloudSpeed: 0.014,
    radius: 950,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.72;

  const hemi = new THREE.HemisphereLight(0xb8d4ea, 0x3b2618, 0.55);
  scene.add(hemi);

  const desertSun = new THREE.DirectionalLight(0xffd690, 3.6);
  desertSun.position.copy(sunDir).multiplyScalar(200);
  desertSun.castShadow = true;
  desertSun.shadow.mapSize.set(2048, 2048);
  desertSun.shadow.camera.near = 15;
  desertSun.shadow.camera.far = 360;
  desertSun.shadow.camera.left = -80;
  desertSun.shadow.camera.right = 80;
  desertSun.shadow.camera.top = 70;
  desertSun.shadow.camera.bottom = -50;
  desertSun.shadow.bias = -0.0005;
  scene.add(desertSun);

  // Vivid Cool Bioluminescent Lights Inside the Foreground Cavern (Cyan/Blue vs Golden Desert Contrast!)
  const bioL1 = new THREE.PointLight(0x38f8e0, 18.0, 18, 1.35);
  bioL1.position.set(-3.8, 2.2, 2.2);
  const bioL2 = new THREE.PointLight(0x5ea6ff, 16.0, 18, 1.35);
  bioL2.position.set(4.0, 2.4, 1.4);
  const bioL3 = new THREE.PointLight(0x6effc8, 12.0, 16, 1.4);
  bioL3.position.set(-2.5, 1.8, -3.5);
  scene.add(bioL1, bioL2, bioL3);

  // --- Sun-Baked Golden Badlands & Stratified Red-Ochre Mesas Outside the Cavern ---
  const evalBadlandsHeight = (x, z) => {
    // Smooth dark cavern floor around z > -10
    if (z > -12 && Math.abs(x) < 16) {
      const sideRise = THREE.MathUtils.smoothstep(Math.abs(x), 4.2, 13.5) * 4.5;
      const micro = (worldFbm2(x * 0.25, z * 0.25, 3) - 0.5) * 0.45;
      return sideRise + micro;
    }
    // Sweeping desert badlands valley & terraced flat-top sandstone mesas
    const dist = Math.max(0, -z - 12);
    const valley = -4.0 * Math.exp(-Math.pow((x - Math.sin(z * 0.025) * 14) / 28, 2.0));
    const ridge = worldRidge2(x * 0.016 + 2.2, z * 0.016, 5);
    // Stepped mesa terracing!
    const rawH = ridge * 46.0 * THREE.MathUtils.smoothstep(dist, 4, 90);
    const terraced = Math.floor(rawH / 7.5) * 7.5 + THREE.MathUtils.smoothstep(rawH % 7.5, 0, 2.2) * 7.5;
    const mesa = Math.min(rawH * 0.45 + terraced * 0.55, 58.0);
    return valley + mesa;
  };

  const bGeo = new THREE.PlaneGeometry(420, 360, 200, 180);
  bGeo.rotateX(-Math.PI * 0.5);
  const bPos = bGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i), vz = bPos.getZ(i) - 135;
    bPos.setZ(i, vz);
    bPos.setY(i, evalBadlandsHeight(vx, vz));
  }
  bGeo.computeVertexNormals();

  const badlandsMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x9c6e38),
    grassHigh: new THREE.Color(0xd29c52),
    rockDark: new THREE.Color(0x6a3520),
    rockLight: new THREE.Color(0xc46f3c),
    snowCol: new THREE.Color(0xe6b87c),
    snowAlt: 999,
    waterAlt: -50,
    roughness: 0.90,
  });
  const badlandsMesh = new THREE.Mesh(bGeo, badlandsMat);
  badlandsMesh.receiveShadow = true;
  badlandsMesh.castShadow = true;
  scene.add(badlandsMesh);

  // Monumental Natural Red-Sandstone Desert Arches & Monolith Spires in the Golden Distance
  const sandstoneMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0xb86a3a),
    mossColor: new THREE.Color(0x88522e),
    mossStrength: 0.25,
    tileX: 3,
    tileY: 3,
    roughness: 0.88,
    normalStrength: 1.5,
  });

  const desertArch = new THREE.Mesh(new THREE.TorusGeometry(14.5, 2.4, 12, 32, Math.PI), sandstoneMat);
  desertArch.position.set(10, -2.0, -72);
  desertArch.rotation.y = -0.28;
  desertArch.scale.set(1.25, 1.0, 0.85);
  desertArch.castShadow = true;
  scene.add(desertArch);

  const farButte = createDisplacedBoulder(14, sandstoneMat, 61);
  farButte.scale.set(1.1, 2.2, 0.9);
  farButte.position.set(-28, 12.0, -96);
  scene.add(farButte);

  // --- Foreground Organic Dark Stone Cavern Framing Arch & Stalactites (NO bricks!) ---
  const caveRockMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x363234),
    mossColor: new THREE.Color(0x1b3a32),
    mossStrength: 0.45,
    tileX: 3,
    tileY: 3,
    roughness: 0.82,
    normalStrength: 1.65,
  });

  // Ring of overlapping displaced cave crag boulders framing top, left & right edges of the shot
  const caveRing = [
    [-7.8, 1.5, 4.5, 4.2], [-8.4, 5.2, 2.5, 4.5], [-6.8, 8.6, 0.5, 4.4],
    [-2.5, 10.0, -0.5, 4.3], [2.8, 10.2, -0.2, 4.4], [7.2, 8.4, 1.0, 4.5],
    [8.4, 4.8, 3.0, 4.4], [7.8, 1.2, 5.0, 4.0],
    [-6.6, 1.0, -2.8, 3.6], [6.8, 1.0, -3.2, 3.8],
    [-4.8, 7.6, -4.5, 3.8], [5.2, 7.4, -4.5, 3.9], [0.2, 8.8, -5.2, 3.6],
  ];
  caveRing.forEach(([cx, cy, cz, cr], idx) => {
    const rock = createDisplacedBoulder(cr, caveRockMat, 70 + idx);
    rock.position.set(cx, cy, cz);
    scene.add(rock);
  });

  // Hanging ceiling stalactites catching turquoise bioluminescent rim glow
  for (let s = 0; s < 10; s++) {
    const sx = -5.6 + s * 1.25;
    const sz = -2.8 + (s % 3) * 2.2;
    const len = 1.6 + sHash(s * 3.1) * 2.1;
    const stal = new THREE.Mesh(new THREE.ConeGeometry(0.32 + (s % 3) * 0.12, len, 8), caveRockMat);
    stal.rotation.x = Math.PI;
    stal.position.set(sx, 7.2 - (Math.abs(sx) * 0.12), sz);
    scene.add(stal);
  }

  // --- 18 Sculpted Glowing Bioluminescent Mushrooms Inside the Cavern Mouth ---
  const mushrooms = [];
  const mushSpecs = [
    // Left glowing cluster
    [-3.6, 0.1, 3.4, 1.35, 0x165e68, 0x42ffe8, 1],
    [-4.5, 0.4, 2.1, 1.65, 0x1e4478, 0x62b4ff, 2],
    [-2.8, 0.0, 1.6, 0.82, 0x1c7260, 0x6effc4, 3],
    [-4.1, 0.3, 0.2, 1.15, 0x165e68, 0x42ffe8, 4],
    [-3.2, 0.1, -1.5, 1.45, 0x263e80, 0x76a8ff, 5],
    [-4.6, 0.5, -3.2, 1.25, 0x165e68, 0x42ffe8, 6],
    [-2.4, 0.0, 4.4, 0.65, 0x1c7260, 0x6effc4, 7],
    [-5.0, 0.7, 4.2, 0.92, 0x244888, 0x66c4ff, 8],
    [-2.2, 0.0, -3.8, 0.78, 0x165e68, 0x42ffe8, 9],
    // Right glowing cluster
    [3.5, 0.1, 3.8, 1.40, 0x1e4880, 0x60b8ff, 10],
    [4.6, 0.4, 2.3, 1.72, 0x146468, 0x46ffe4, 11],
    [2.7, 0.0, 2.0, 0.78, 0x1c7260, 0x72ffc8, 12],
    [4.0, 0.2, 0.4, 1.20, 0x146468, 0x46ffe4, 13],
    [3.1, 0.1, -1.6, 1.32, 0x2a4086, 0x7ea8ff, 14],
    [4.8, 0.5, -3.0, 1.18, 0x146468, 0x46ffe4, 15],
    [2.3, 0.0, 4.8, 0.62, 0x1e4880, 0x60b8ff, 16],
    [5.1, 0.6, 4.4, 0.95, 0x1c7260, 0x72ffc8, 17],
    [2.5, 0.0, -4.0, 0.75, 0x1e4880, 0x60b8ff, 18],
  ];
  for (const [mx, my, mz, sc, cc, gc, sd] of mushSpecs) {
    const m = createLuminousMushroom(sc, cc, gc, sd);
    m.position.set(mx, my, mz);
    m.rotation.y = sd * 1.1;
    scene.add(m);
    mushrooms.push(m);
  }

  // Drifting golden desert haze + bioluminescent cavern spores
  const desertHaze = createMistPlane(120, 24, 0xf2c68c, 0.24);
  desertHaze.position.set(4, 6, -58);
  scene.add(desertHaze);

  const bioSpores = createBokehParticles({
    count: 1600,
    bounds: [18, 10, 22],
    center: [0, 3.5, 0],
    color: new THREE.Color(0x5effe8),
    size: 0.19,
    opacity: 0.74,
  });
  scene.add(bioSpores);

  return {
    id: 8,
    audioKey: 'badlands',
    title: '黄金の荒野と発光茸の洞窟',
    label: '08 黄金の荒野と発光茸の洞窟',
    subtitle: '蒼く脈打つ発光茸の岩窟から望む・黄金の荒野と赤褐色の大石橋',
    scene,
    fov: 40,
    bloomStrength: 0.52,
    gradeTint: new THREE.Vector3(1.02, 1.01, 0.98),
    vignette: 0.38,
    update(t, p, camera) {
      sky.material.uniforms.uTime.value = t;
      bioSpores.material.uniforms.uTime.value = t;
      for (const m of mushrooms) m.userData.capMat.uniforms.uTime.value = t;

      bioL1.intensity = 16.5 + Math.sin(t * 2.1) * 2.5;
      bioL2.intensity = 15.0 + Math.cos(t * 1.8) * 2.5;

      // Smooth discovery glide through the glowing mushroom cave mouth out toward golden sandstone mesas
      const ease = p * p * (3 - 2 * p);
      const camX = THREE.MathUtils.lerp(0.45, -0.35, ease);
      const camY = THREE.MathUtils.lerp(2.2, 2.75, ease);
      const camZ = THREE.MathUtils.lerp(10.6, 2.2, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(0.0, 1.2, ease),
        THREE.MathUtils.lerp(2.8, 3.6, ease),
        -48.0
      );
    },
  };
}

// =========================================================================
// CUT 09: VOLCANIC LAVA CAVERN & DEMON KING ON OBSIDIAN THRONE
// =========================================================================
export function buildCutLavaThrone(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x190504);
  scene.fog = new THREE.FogExp2(fogColor, 0.0165);

  const glowDir = new THREE.Vector3(0.0, -0.18, -0.98).normalize();
  const sky = createVolumetricSkyDome({
    sunDir: glowDir,
    zenithCol: new THREE.Color(0x060102),
    horizonCol: new THREE.Color(0x420d06),
    sunCol: new THREE.Color(0xff3c0e),
    cloudCol: new THREE.Color(0x52120a),
    cloudShadowCol: new THREE.Color(0x090202),
    cloudCoverage: 0.62,
    cloudSpeed: 0.018,
    radius: 360,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.44;

  const hemi = new THREE.HemisphereLight(0x641e16, 0xff440a, 0.68);
  scene.add(hemi);

  // Fiery magma upward bounce & dramatic scarlet backlight behind the Demon King throne
  const throneBackLight = new THREE.PointLight(0xff3014, 42.0, 38, 1.25);
  throneBackLight.position.set(0, 7.5, -24.5);
  scene.add(throneBackLight);

  const magmaLightL = new THREE.PointLight(0xff5210, 28.0, 32, 1.3);
  magmaLightL.position.set(-8.5, 2.2, -5.0);
  const magmaLightR = new THREE.PointLight(0xff480c, 28.0, 32, 1.3);
  magmaLightR.position.set(8.5, 2.2, -7.0);
  const throneKey = new THREE.PointLight(0xff8432, 24.0, 24, 1.25);
  throneKey.position.set(2.4, 6.2, -12.5);
  scene.add(magmaLightL, magmaLightR, throneKey);

  // --- Custom Domain-Warped Molten Magma River Shader Floor ---
  const magmaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vWPos;
      uniform float uTime;

      float hash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.04 + vec2(3.1, 1.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = vWPos.xz * 0.14;
        vec2 flow = vec2(0.0, uTime * 0.18);
        float warp1 = fbm(p + flow);
        float warp2 = fbm(p * 1.6 - flow * 0.7 + vec2(warp1 * 1.4));
        float crust = fbm(p * 2.2 + vec2(warp2 * 1.8) + flow * 0.4);

        // Glowing incandescent lava fissures between dark cooled obsidian basalt plates
        float crack = 1.0 - smoothstep(0.32, 0.64, crust);
        float hotCore = pow(crack, 2.2);

        vec3 darkCrust = vec3(0.05, 0.03, 0.03);
        vec3 redLava = vec3(0.95, 0.14, 0.02);
        vec3 orangeLava = vec3(1.45, 0.58, 0.06);
        vec3 whiteCore = vec3(1.85, 1.35, 0.55);

        vec3 col = mix(darkCrust, redLava, smoothstep(0.08, 0.45, crack));
        col = mix(col, orangeLava, smoothstep(0.42, 0.78, crack));
        col = mix(col, whiteCore, smoothstep(0.75, 0.96, hotCore));

        float dist = length(vWPos.xz - cameraPosition.xz);
        float fogF = 1.0 - exp(-0.0165 * 0.0165 * dist * dist);
        col = mix(col, vec3(0.098, 0.02, 0.015), clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const magmaFloor = new THREE.Mesh(new THREE.PlaneGeometry(140, 160), magmaMat);
  magmaFloor.rotation.x = -Math.PI * 0.5;
  magmaFloor.position.set(0, 0.0, -18);
  scene.add(magmaFloor);

  // --- Jagged Obsidian Basalt Materials & Malice Rune Glow ---
  const basaltMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x221d20),
    mossColor: new THREE.Color(0x3a140e),
    mossStrength: 0.25,
    tileX: 3,
    tileY: 5,
    roughness: 0.72,
    normalStrength: 1.5,
  });
  const obsidianArmorMat = new THREE.MeshStandardMaterial({
    color: 0x16141a,
    roughness: 0.34,
    metalness: 0.78,
  });
  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd49a3a,
    roughness: 0.28,
    metalness: 0.90,
  });
  const maliceGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff5a28,
    emissive: 0xff2208,
    emissiveIntensity: 3.4,
    roughness: 0.2,
  });
  const capeCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x420b0d,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  // Raised Obsidian Causeway Crossing the Molten Magma River
  const causeway = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 34), basaltMat);
  causeway.position.set(0, 0.55, 1.0);
  causeway.receiveShadow = true;
  scene.add(causeway);

  // Glowing crimson malice rune inlays flanking causeway
  for (const side of [-1.95, 1.95]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 30), maliceGlowMat);
    seam.position.set(side, 1.18, 0.5);
    scene.add(seam);
  }

  // Towering Hexagonal Volcanic Basalt Spires & Overarching Cave Ribs
  const spireSpecs = [
    [-7.5, 8.0, 2.2, 18.0], [7.8, 7.5, 2.3, 19.0],
    [-9.2, -1.5, 2.6, 22.0], [9.5, -2.0, 2.5, 21.0],
    [-11.0, -11.5, 3.0, 25.0], [11.2, -12.0, 3.1, 26.0],
    [-14.5, -22.5, 3.8, 28.0], [14.8, -23.0, 3.7, 28.0],
    [-5.8, -26.5, 2.8, 24.0], [6.2, -26.5, 2.9, 25.0],
  ];
  spireSpecs.forEach(([sx, sz, sr, sh], idx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(sr * 0.65, sr, sh, 6), basaltMat);
    col.position.set(sx, sh * 0.46, sz);
    col.rotation.set((sHash(idx) - 0.5) * 0.14, idx * 0.7, (sHash(idx + 5) - 0.5) * 0.16);
    scene.add(col);
  });

  // Jagged overarching volcanic cave ceiling vault ribs
  for (const rz of [4, -8, -20]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.25, 7, 18, Math.PI), basaltMat);
    rib.position.set(0, 10.5, rz);
    scene.add(rib);
  }

  // --- HERO CENTERPIECE: Stepped Obsidian Throne Dais & Sculpted Demon King (Ganondorf) ---
  const daisGrp = new THREE.Group();
  daisGrp.position.set(0, 0.0, -18.0);

  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(7.2 - s * 1.15, 7.8 - s * 1.15, 0.65, 8), basaltMat);
    step.position.y = 0.35 + s * 0.62;
    daisGrp.add(step);
  }

  // Monolithic Spiked High-Backed Obsidian Throne
  const throneSeat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 2.2), obsidianArmorMat);
  throneSeat.position.set(0, 3.1, -0.6);
  const throneBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.8, 0.75), obsidianArmorMat);
  throneBack.position.set(0, 5.4, -1.65);
  daisGrp.add(throneSeat, throneBack);

  // Sweeping jagged obsidian wing spikes radiating behind throne crown
  for (const [ang, len] of [[-0.58, 4.6], [-0.28, 5.6], [0, 6.4], [0.28, 5.6], [0.58, 4.6]]) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.36, len, 6), obsidianArmorMat);
    spike.position.set(Math.sin(ang) * 2.2, 6.2 + Math.cos(ang) * 1.8, -1.85);
    spike.rotation.z = -ang;
    daisGrp.add(spike);
  }

  // Sculpted Imposing Demon King (Ganondorf) Enthroned Silhouette
  const king = new THREE.Group();
  king.position.set(0, 3.75, -0.35);

  const kTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.42, 1.48, 16), obsidianArmorMat);
  kTorso.position.y = 1.05;
  const kChestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.56), obsidianArmorMat);
  kChestPlate.position.set(0, 1.32, 0.08);
  const kGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 20), darkGoldMat);
  kGoldTrim.rotation.x = Math.PI * 0.5;
  kGoldTrim.position.y = 1.66;
  king.add(kTorso, kChestPlate, kGoldTrim);

  // Broad Armored Spiked Pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), obsidianArmorMat);
    pauldron.scale.set(1.25, 0.85, 0.95);
    pauldron.position.set(side * 0.72, 1.68, 0);
    const pHorn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 8), darkGoldMat);
    pHorn.position.set(side * 0.96, 1.92, 0);
    pHorn.rotation.z = -side * 0.68;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.82, 8, 12), obsidianArmorMat);
    arm.position.set(side * 0.76, 0.98, 0.24);
    arm.rotation.set(0.32, 0, side * 0.14);
    king.add(pauldron, pHorn, arm);
  }

  // Regal Horned Crown Head + Two Piercing Glowing Amber-Crimson Eyes!
  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), obsidianArmorMat);
  kHead.scale.set(0.92, 1.15, 0.96);
  kHead.position.set(0, 2.08, 0.06);
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), darkGoldMat);
  crownGem.position.set(0, 2.26, 0.30);
  king.add(kHead, crownGem);

  for (const side of [-1, 1]) {
    // Swept curved demonic crown horns
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.22, 2.24, 0.04),
      new THREE.Vector3(side * 0.56, 2.62, -0.08),
      new THREE.Vector3(side * 0.42, 3.08, 0.08),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 10, 0.065, 8, false), obsidianArmorMat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), maliceGlowMat);
    eye.position.set(side * 0.095, 2.10, 0.28);
    king.add(horn, eye);
  }

  // Flowing Crimson Mantle Draped Across Knees & Down the Throne Steps
  const kMantle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.35, 2.4, 16, 1, true, -Math.PI * 0.6, Math.PI * 1.2), capeCrimsonMat);
  kMantle.position.set(0, 0.45, 0.18);
  king.add(kMantle);

  // Colossal Obsidian & Crimson Gloom Greatsword Planted Upright Beside Right Arm
  const gsGrp = new THREE.Group();
  gsGrp.position.set(1.02, 0.15, 0.55);
  const gsBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.45, 0.05), obsidianArmorMat);
  gsBlade.position.y = 0.85;
  const gsEdge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.065), maliceGlowMat);
  gsEdge.position.y = 0.85;
  const gsGuard = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.14), darkGoldMat);
  gsGuard.position.y = 2.08;
  const gsGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.62, 10), obsidianArmorMat);
  gsGrip.position.y = 2.44;
  gsGrp.add(gsBlade, gsEdge, gsGuard, gsGrip);
  king.add(gsGrp);

  daisGrp.add(king);

  // Twin Blazing Throne Braziers Flanking the Dais
  const fires = [];
  for (const side of [-4.2, 4.2]) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 2.6, 8), basaltMat);
    stand.position.set(side, 2.1, 2.4);
    daisGrp.add(stand);

    const flame = createFireFlames(1.8, 3.2, side);
    flame.position.set(side, 3.3, 2.4);
    daisGrp.add(flame);
    fires.push(flame);
  }
  scene.add(daisGrp);

  // Volcanic Smoke Plumes & 2,600 Rising Magma Sparks
  const smokes = [];
  for (const [sx, sy, sz, sw, sh, sd] of [
    [-7.5, 0.5, -14.0, 9.0, 22.0, 1.4],
    [8.2, 0.5, -15.5, 9.5, 22.0, 2.8],
    [0.0, 1.2, -25.0, 14.0, 26.0, 4.2],
  ]) {
    const sm = createSmokePlume(sw, sh, sd);
    sm.position.set(sx, sy, sz);
    scene.add(sm);
    smokes.push(sm);
  }

  const lavaSparks = createBokehParticles({
    count: 2600,
    bounds: [38, 24, 48],
    center: [0, 9, -8],
    color: new THREE.Color(0xff6a1c),
    size: 0.22,
    opacity: 0.82,
  });
  scene.add(lavaSparks);

  return {
    id: 9,
    audioKey: 'lava',
    title: '灼熱の溶岩洞・魔王の玉座',
    label: '09 灼熱の溶岩洞・魔王の玉座',
    subtitle: '煮えたぎる溶岩の裂け目と黒曜石の玉座・闇の魔王の覚醒',
    scene,
    fov: 37,
    bloomStrength: 0.58,
    gradeTint: new THREE.Vector3(1.09, 0.92, 0.88),
    vignette: 0.48,
    update(t, p, camera, shotMode = 'throne') {
      sky.material.uniforms.uTime.value = t;
      magmaMat.uniforms.uTime.value = t;
      lavaSparks.material.uniforms.uTime.value = t;
      for (const f of fires) f.userData.mat.uniforms.uTime.value = t;
      for (const sm of smokes) sm.material.uniforms.uTime.value = t;

      throneBackLight.intensity = 34.0 + Math.sin(t * 4.2) * 5.5;
      magmaLightL.intensity = 26.0 + Math.sin(t * 7.5 + 1.0) * 4.0;
      magmaLightR.intensity = 26.0 + Math.cos(t * 6.8 + 2.3) * 4.0;
      maliceGlowMat.emissiveIntensity = 3.0 + Math.sin(t * 3.1) * 0.8;

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'power_close') {
        // 1:28-1:31 "Power" — Dramatic close low-angle surge with intense volcanic rim-backlight
        throneBackLight.intensity = 52.0 + Math.sin(t * 5.0) * 8.0;
        magmaLightL.intensity = 38.0 + Math.sin(t * 7.5 + 1.0) * 5.0;
        magmaLightR.intensity = 38.0 + Math.cos(t * 6.8 + 2.3) * 5.0;
        camera.position.set(
          THREE.MathUtils.lerp(-1.4, 0.8, ease),
          THREE.MathUtils.lerp(3.6, 4.7, ease),
          THREE.MathUtils.lerp(-6.5, -11.4, ease)
        );
        camera.lookAt(0, THREE.MathUtils.lerp(5.2, 5.75, ease), -18.2);
        return;
      }

      // Menacing low-angle slow push straight down the obsidian causeway toward the Demon King
      const camZ = THREE.MathUtils.lerp(14.5, 2.8, ease);
      const camY = THREE.MathUtils.lerp(2.15, 2.85, ease);
      const camX = Math.sin(ease * Math.PI) * 0.45;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, THREE.MathUtils.lerp(4.6, 5.4, ease), -18.0);
    },
  };
}

// =========================================================================
// CUT 11: TWILIGHT CRAG & COLOSSAL HORNED MONSTER SILHOUETTE
// =========================================================================
export function buildCutTwilightCrag(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x21142c);
  scene.fog = new THREE.FogExp2(fogColor, 0.0115);

  const stormDir = new THREE.Vector3(-0.32, 0.28, -0.90).normalize();
  const sky = createVolumetricSkyDome({
    sunDir: stormDir,
    zenithCol: new THREE.Color(0x09081a),
    horizonCol: new THREE.Color(0x522a5a),
    sunCol: new THREE.Color(0xe092ff),
    cloudCol: new THREE.Color(0x563868),
    cloudShadowCol: new THREE.Color(0x0c0918),
    cloudCoverage: 0.74,
    cloudSpeed: 0.026,
    radius: 720,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.52;

  const hemi = new THREE.HemisphereLight(0x9a6cd0, 0x160e1c, 0.62);
  scene.add(hemi);

  const stormRimLight = new THREE.DirectionalLight(0xdca8ff, 3.2);
  stormRimLight.position.copy(stormDir).multiplyScalar(150);
  stormRimLight.castShadow = true;
  stormRimLight.shadow.mapSize.set(2048, 2048);
  stormRimLight.shadow.camera.near = 10;
  stormRimLight.shadow.camera.far = 260;
  stormRimLight.shadow.camera.left = -45;
  stormRimLight.shadow.camera.right = 45;
  stormRimLight.shadow.camera.top = 50;
  stormRimLight.shadow.camera.bottom = -30;
  stormRimLight.shadow.bias = -0.0005;
  scene.add(stormRimLight);

  // Dynamic sheet-lightning flash light in distant storm clouds
  const lightningFlash = new THREE.PointLight(0xeef4ff, 0.0, 260, 1.0);
  lightningFlash.position.set(-14, 34, -75);
  scene.add(lightningFlash);

  // Procedural forked jagged lightning bolt in left storm sky
  const boltGrp = new THREE.Group();
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xf4ecff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const boltCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-19, 40, -76),
    new THREE.Vector3(-16, 31, -75),
    new THREE.Vector3(-21, 22, -76),
    new THREE.Vector3(-15, 13, -74),
    new THREE.Vector3(-18, 5, -75),
  ]);
  const boltBranch = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-16, 31, -75),
    new THREE.Vector3(-11, 25, -75),
    new THREE.Vector3(-9, 18, -74),
  ]);
  boltGrp.add(
    new THREE.Mesh(new THREE.TubeGeometry(boltCurve1, 18, 0.24, 6, false), boltMat),
    new THREE.Mesh(new THREE.TubeGeometry(boltBranch, 10, 0.12, 6, false), boltMat)
  );
  scene.add(boltGrp);

  // --- Jagged Basalt Crag Pinnacles & Foreground Storm Precipice ---
  const cragRockMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x363448),
    mossColor: new THREE.Color(0x282438),
    mossStrength: 0.28,
    tileX: 3,
    tileY: 4,
    roughness: 0.84,
    normalStrength: 1.6,
  });

  const fgLedge = createDisplacedBoulder(6.2, cragRockMat, 81);
  fgLedge.scale.set(1.5, 0.65, 1.2);
  fgLedge.position.set(-4.5, -1.8, 7.5);
  scene.add(fgLedge);

  const heroCragBase = createDisplacedBoulder(7.8, cragRockMat, 82);
  heroCragBase.scale.set(1.15, 1.45, 1.05);
  heroCragBase.position.set(1.4, -2.5, -14.8);
  scene.add(heroCragBase);

  const heroCragTop = createDisplacedBoulder(4.2, cragRockMat, 83);
  heroCragTop.scale.set(1.25, 0.85, 1.15);
  heroCragTop.position.set(1.2, 2.8, -14.6);
  scene.add(heroCragTop);

  for (const [fx, fy, fz, scx, scy, sd] of [
    [-28, 2, -46, 1.4, 2.6, 84], [32, 4, -52, 1.5, 2.8, 85],
    [-44, 6, -82, 1.8, 3.2, 86], [42, 8, -86, 1.7, 3.4, 87],
  ]) {
    const fang = createDisplacedBoulder(8.5, cragRockMat, sd);
    fang.scale.set(scx, scy, 1.1);
    fang.position.set(fx, fy, fz);
    scene.add(fang);
  }

  // --- HERO CENTERPIECE: Sculpted Fierce Horned Predator Beast (Lean Athletic Silhouette!) ---
  const beastGrp = new THREE.Group();
  beastGrp.position.set(1.2, 4.95, -14.4);
  beastGrp.rotation.y = -0.22; // Crisp side-3/4 roaring predator silhouette against purple twilight!

  const beastHideMat = new THREE.MeshStandardMaterial({ color: 0x15111c, roughness: 0.68, metalness: 0.25 });
  const beastHornMat = new THREE.MeshStandardMaterial({ color: 0x382b44, roughness: 0.30, metalness: 0.55 });
  const beastManeMat = new THREE.MeshStandardMaterial({ color: 0x360f1c, roughness: 0.86 });
  const beastEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffd060,
    emissive: 0xff3b12,
    emissiveIntensity: 4.5,
  });

  const beastUpper = new THREE.Group();
  beastGrp.add(beastUpper);

  // Lean sculpted feline/wolf-demon anatomy: deep muscular chest + slender waist + strong hindquarters
  const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.64, 1.85, 16), beastHideMat);
  ribcage.rotation.z = 1.18;
  ribcage.position.set(-0.55, 2.35, 0);
  ribcage.castShadow = true;
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.56, 1.25, 14), beastHideMat);
  waist.rotation.z = 1.42;
  waist.position.set(0.62, 1.85, 0);
  const haunches = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 1.15, 14), beastHideMat);
  haunches.rotation.z = 1.22;
  haunches.position.set(1.45, 1.55, 0);
  beastUpper.add(ribcage, waist, haunches);

  // Muscular arched predator neck
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.78, 1.35, 14), beastHideMat);
  neckMesh.position.set(-1.38, 3.05, 0);
  neckMesh.rotation.z = 0.52;
  beastUpper.add(neckMesh);

  // Jagged layered mane & shoulder fur ruff (iconic Lynel/Beast silhouette!)
  for (let m = 0; m < 12; m++) {
    const a = (m / 12) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.28, 5), beastManeMat);
    tuft.position.set(-1.05 + Math.cos(a) * 0.42, 2.95 + Math.sin(a) * 0.52, Math.sin(a) * 0.55);
    tuft.rotation.set(Math.sin(a) * 0.5, 0, -0.78 - Math.cos(a) * 0.35);
    beastUpper.add(tuft);
  }
  for (let sp = 0; sp < 6; sp++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.98 - sp * 0.08, 5), beastManeMat);
    spike.position.set(-0.55 + sp * 0.44, 3.15 - sp * 0.24, 0);
    spike.rotation.z = -0.52 - sp * 0.08;
    beastUpper.add(spike);
  }

  // Sweeping S-curved barbed tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.95, 1.58, 0),
    new THREE.Vector3(2.85, 1.95, 0.18),
    new THREE.Vector3(3.45, 2.75, -0.10),
    new THREE.Vector3(3.15, 3.45, 0.05),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.14, 8, false), beastHideMat);
  const tailBarb = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.78, 5), beastManeMat);
  tailBarb.position.set(3.12, 3.65, 0.05);
  tailBarb.rotation.z = 0.45;
  beastUpper.add(tailMesh, tailBarb);

  // Articulated 2-Segment Predator Limbs (Thigh + Bent Knee + Tapered Shin + Claws gripping crag!)
  const addBeastLeg = (hx, hy, hz, uAng, lAng) => {
    const hip = new THREE.Group();
    hip.position.set(hx, hy, hz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.20, 1.35, 10), beastHideMat);
    upper.position.y = -0.62;
    upper.rotation.z = uAng;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 1.35, 10), beastHideMat);
    shin.position.set(Math.sin(uAng) * 1.15, -1.68, 0);
    shin.rotation.z = lAng;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.36), beastHideMat);
    paw.position.set(Math.sin(uAng) * 1.15 + Math.sin(lAng) * 0.55 - 0.12, -2.30, 0);
    hip.add(upper, shin, paw);
    beastGrp.add(hip);
  };
  addBeastLeg(-1.05, 2.30, 0.58, 0.32, -0.22);
  addBeastLeg(-0.85, 2.25, -0.58, 0.18, -0.35);
  addBeastLeg(1.55, 1.65, 0.54, -0.42, 0.38);
  addBeastLeg(1.70, 1.60, -0.54, -0.28, 0.24);

  // Fierce Roaring Wolf/Lynel-Demon Skull + Razor-Tapered Sweeping Crescent Horns!
  const headPivot = new THREE.Group();
  headPivot.position.set(-1.72, 3.65, 0);

  const cranium = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.95, 12), beastHideMat);
  cranium.rotation.z = Math.PI * 0.45;
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 8), beastHideMat);
  snout.rotation.z = Math.PI * 0.52;
  snout.position.set(-0.72, 0.08, 0);
  const jawLower = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.88, 6), beastHideMat);
  jawLower.rotation.z = Math.PI * 0.68;
  jawLower.position.set(-0.62, -0.34, 0);
  const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), beastEyeMat);
  throatGlow.position.set(-0.46, -0.12, 0);
  headPivot.add(cranium, snout, jawLower, throatGlow);

  // Tapered Sweeping Crescent Horns (segmented narrowing cones along a dramatic curve!)
  for (const side of [-1, 1]) {
    const hPts = [
      new THREE.Vector3(-0.08, 0.32, side * 0.30),
      new THREE.Vector3(0.45, 1.05, side * 0.78),
      new THREE.Vector3(0.35, 1.98, side * 0.98),
      new THREE.Vector3(-0.35, 2.75, side * 0.72),
      new THREE.Vector3(-0.98, 3.12, side * 0.48),
    ];
    for (let s = 0; s < hPts.length - 1; s++) {
      const p0 = hPts[s], p1 = hPts[s + 1];
      const segLen = p0.distanceTo(p1);
      const r0 = 0.20 * (1.0 - s * 0.22);
      const r1 = 0.20 * (1.0 - (s + 1) * 0.23);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.02, r1), r0, segLen * 1.08, 10), beastHornMat);
      seg.position.copy(p0).lerp(p1, 0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      headPivot.add(seg);
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), beastEyeMat);
    eye.position.set(-0.54, 0.22, side * 0.28);
    headPivot.add(eye);
  }
  beastUpper.add(headPivot);

  const maliceAura = new THREE.PointLight(0xff2c42, 20.0, 22, 1.4);
  maliceAura.position.set(-0.8, 3.2, 1.6);
  beastGrp.add(maliceAura);

  scene.add(beastGrp);

  const stormMists = [];
  for (let m = 0; m < 6; m++) {
    const sm = createMistPlane(75 + m * 16, 20, m % 2 === 0 ? 0x623a82 : 0x7a243a, 0.24);
    sm.position.set(-20 + m * 12, 1.5 + (m % 3) * 3.2, -16 - m * 10);
    scene.add(sm);
    stormMists.push({ mesh: sm, baseX: sm.position.x, spd: 0.7 + (m % 3) * 0.3, ph: m * 1.2 });
  }

  const stormEmbers = createBokehParticles({
    count: 1800,
    bounds: [44, 24, 48],
    center: [0, 8, -8],
    color: new THREE.Color(0xff6484),
    size: 0.21,
    opacity: 0.72,
  });
  scene.add(stormEmbers);

  return {
    id: 11,
    audioKey: 'crag',
    title: '黄昏の断崖と魔獣の咆哮',
    label: '11 黄昏の断崖と魔獣の咆哮',
    subtitle: '紫紺の稲妻走る黄昏の断崖・巨角の魔獣が放つ咆哮',
    scene,
    fov: 38,
    bloomStrength: 0.54,
    gradeTint: new THREE.Vector3(1.02, 0.92, 1.08),
    vignette: 0.44,
    update(t, p, camera, shotMode = 'beast') {
      sky.material.uniforms.uTime.value = t;
      stormEmbers.material.uniforms.uTime.value = t;

      for (const sm of stormMists) {
        sm.mesh.position.x = sm.baseX + Math.sin(t * 0.22 * sm.spd + sm.ph) * 10.0;
      }

      const roar = Math.sin(t * 2.2) * 0.5 + 0.5;
      beastUpper.position.y = roar * 0.14;
      headPivot.rotation.z = -0.14 - roar * 0.22;
      maliceAura.intensity = 16.0 + roar * 9.0;

      // Atmospheric forked lightning glow (flares dramatically + keeps subtle storm bolt visibility)
      const flashWave = Math.pow(Math.max(0, Math.sin(t * 1.45) * Math.sin(t * 4.35)), 8.0);
      boltMat.opacity = 0.28 + flashWave * 0.72;
      lightningFlash.intensity = 18.0 + flashWave * 110.0;

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'beast_flash') {
        camera.position.set(
          THREE.MathUtils.lerp(-2.6, -0.4, ease),
          THREE.MathUtils.lerp(4.4, 5.4, ease),
          THREE.MathUtils.lerp(-2.5, -6.2, ease)
        );
        camera.lookAt(0.6, THREE.MathUtils.lerp(7.6, 8.2, ease), -14.4);
        return;
      }

      const camX = THREE.MathUtils.lerp(-4.0, -0.8, ease);
      const camY = THREE.MathUtils.lerp(2.4, 3.1, ease);
      const camZ = THREE.MathUtils.lerp(11.6, 4.4, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(0.6, 1.1, ease),
        THREE.MathUtils.lerp(6.8, 7.5, ease),
        -14.4
      );
    },
  };
}

// =========================================================================
// CUT 13: THE LEGEND OF ZELDA — 3D FORGED GOLDEN METALLIC TITLE FINALE
// =========================================================================
function createEmbossedTitlePlate(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function buildCutTitleFinale(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x03080d);
  scene.fog = new THREE.FogExp2(fogColor, 0.011);

  const keyDir = new THREE.Vector3(0.32, 0.55, 0.77).normalize();
  const sky = createVolumetricSkyDome({
    sunDir: new THREE.Vector3(0.0, 0.16, -0.98).normalize(),
    zenithCol: new THREE.Color(0x02060c),
    horizonCol: new THREE.Color(0x0a1c1e),
    sunCol: new THREE.Color(0xffdf88),
    cloudCol: new THREE.Color(0x162d2c),
    cloudShadowCol: new THREE.Color(0x02060a),
    cloudCoverage: 0.28,
    cloudSpeed: 0.010,
    radius: 360,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 1.15;

  // Theatrical Studio Metallic Lighting: Sweeping Gold Key + Cool Emerald-Teal Back Rim
  const hemi = new THREE.HemisphereLight(0xffe8a8, 0x0b1c22, 0.55);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff0c2, 2.8);
  keyLight.position.copy(keyDir).multiplyScalar(30);
  scene.add(keyLight);

  const sweepLight = new THREE.PointLight(0xffeeb4, 15.5, 24, 1.3);
  sweepLight.position.set(-5.0, 2.4, 6.0);
  scene.add(sweepLight);

  const rimTeal = new THREE.PointLight(0x2ee8c8, 22.0, 28, 1.25);
  rimTeal.position.set(0, -2.6, -4.6);
  scene.add(rimTeal);

  // Theatrical emerald-cyan under-glow spotlight emerging from darkness (official 2:06-2:16 look)
  const bottomSpot = new THREE.PointLight(0x1fd4b8, 0.0, 22, 1.35);
  bottomSpot.position.set(0, -4.2, 2.2);
  scene.add(bottomSpot);

  const coreGoldGlow = new THREE.PointLight(0xffd464, 14.0, 20, 1.4);
  coreGoldGlow.position.set(0, 1.2, -2.5);
  scene.add(coreGoldGlow);

  // --- Forged Brushed Gold & Ancient Bronze PBR Materials ---
  const pbr = getSharedPBR();
  const forgedGoldMat = cloneTiledPBR(pbr.cliffRock, 3, 3, {
    color: new THREE.Color(0xf6cf68),
    metalness: 0.94,
    roughness: 0.24,
    normalScale: new THREE.Vector2(0.18, 0.18),
    emissive: new THREE.Color(0x4a3006),
    emissiveIntensity: 0.36,
  });
  const radiantTriforceMat = new THREE.MeshStandardMaterial({
    color: 0xffe688,
    metalness: 0.95,
    roughness: 0.16,
    emissive: 0xc88e1e,
    emissiveIntensity: 0.72,
  });

  const emblemGrp = new THREE.Group();
  emblemGrp.position.set(0, 0.85, 0);
  scene.add(emblemGrp);

  // --- 1. Monumental Sculpted 3D Beveled Golden Metallic "Z" Emblem ---
  const zShape = new THREE.Shape();
  zShape.moveTo(-1.38, 1.28);
  zShape.lineTo(1.32, 1.28);
  zShape.lineTo(1.32, 0.88);
  zShape.lineTo(-0.56, -0.84);
  zShape.lineTo(1.42, -0.84);
  zShape.lineTo(1.56, -0.52);
  zShape.lineTo(1.48, -1.28);
  zShape.lineTo(-1.42, -1.28);
  zShape.lineTo(-1.42, -0.88);
  zShape.lineTo(0.46, 0.84);
  zShape.lineTo(-1.32, 0.84);
  zShape.lineTo(-1.48, 0.54);
  zShape.closePath();

  const zGeo = new THREE.ExtrudeGeometry(zShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.085,
    bevelSegments: 4,
  });
  zGeo.center();
  const zMesh = new THREE.Mesh(zGeo, forgedGoldMat);
  zMesh.position.set(0, 0.22, 0.22);
  emblemGrp.add(zMesh);

  // --- 2. True 3D Forged Master Sword Piercing Vertically Through the Golden Z ---
  const finaleSword = createMasterSwordMesh(1.92);
  finaleSword.position.set(0.0, -1.72, -0.05);
  finaleSword.rotation.y = 0.08;
  emblemGrp.add(finaleSword);

  // --- 3. Sculpted 3D Beveled Golden Triforce & Twin Hylian Wing Crest Behind the Z ---
  const crestGrp = new THREE.Group();
  crestGrp.position.set(0, 0.62, -0.62);

  const makeTri = (ox, oy) => {
    const s = 0.52;
    const sh = new THREE.Shape();
    sh.moveTo(0, s);
    sh.lineTo(-s * 0.866, -s * 0.5);
    sh.lineTo(s * 0.866, -s * 0.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    g.center();
    const m = new THREE.Mesh(g, radiantTriforceMat);
    m.position.set(ox, oy, 0);
    return m;
  };
  const tu = 0.55;
  crestGrp.add(makeTri(0, tu * 0.78), makeTri(-tu * 0.88, -tu * 0.78), makeTri(tu * 0.88, -tu * 0.78));

  for (const side of [-1, 1]) {
    const wSh = new THREE.Shape();
    wSh.moveTo(0, 0.22);
    wSh.quadraticCurveTo(1.65 * side, 0.78, 3.45 * side, 0.95);
    wSh.quadraticCurveTo(2.95 * side, 0.32, 2.35 * side, -0.05);
    wSh.quadraticCurveTo(1.75 * side, -0.35, 0.95 * side, -0.42);
    wSh.lineTo(0, -0.18);
    wSh.closePath();
    const wGeo = new THREE.ExtrudeGeometry(wSh, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    });
    wGeo.translate(0, 0, -0.06);
    const wing = new THREE.Mesh(wGeo, forgedGoldMat);
    wing.position.set(0.75 * side, -0.25, -0.18);
    crestGrp.add(wing);
  }
  emblemGrp.add(crestGrp);

  // --- 4. Crisp High-Resolution Metallic Gold Cinema Typography Plates ---
  const titleTex = createEmbossedTitlePlate(2048, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const grad = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.78);
    grad.addColorStop(0.0, '#fff4cc');
    grad.addColorStop(0.28, '#f0c65c');
    grad.addColorStop(0.54, '#a87822');
    grad.addColorStop(0.78, '#f5d478');
    grad.addColorStop(1.0, '#805612');

    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;

    ctx.font = '600 54px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#ead08c';
    ctx.fillText('T H E   L E G E N D   O F', w * 0.5, h * 0.22);

    ctx.font = '700 176px Georgia, "Times New Roman", serif';
    ctx.fillStyle = grad;
    ctx.fillText('Z  E  L  D  A', w * 0.5, h * 0.58);

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.72)';
    ctx.strokeText('Z  E  L  D  A', w * 0.5, h * 0.58);

    ctx.shadowBlur = 12;
    ctx.textAlign = 'right';
    ctx.font = '600 44px "Noto Serif CJK JP", "Hiragino Mincho ProN", Georgia, serif';
    ctx.fillStyle = '#d4c398';
    ctx.fillText('ゼルダの伝説', w * 0.82, h * 0.88);
    ctx.textAlign = 'center';
  });

  const titleMat = new THREE.MeshBasicMaterial({
    map: titleTex,
    transparent: true,
    depthWrite: false,
  });
  const titlePlate = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.1), titleMat);
  titlePlate.position.set(0, -1.62, 0.78);
  titlePlate.renderOrder = 8;
  scene.add(titlePlate);

  // --- 5. Radiating Golden Volumetric God-Rays & Celestial Gold Bokeh Embers ---
  const godRays = [];
  for (const [rx, ry, rz, rotZ, op] of [
    [0, 1.8, -3.5, 0.0, 0.22],
    [-2.4, 2.4, -4.0, -0.34, 0.16],
    [2.4, 2.4, -4.0, 0.34, 0.16],
  ]) {
    const ray = createVolumetricGodRay({
      topRadius: 1.1,
      bottomRadius: 5.4,
      height: 18,
      color: new THREE.Color(0xffe084),
      opacity: op,
    });
    ray.position.set(rx, ry, rz);
    ray.rotation.z = rotZ;
    scene.add(ray);
    godRays.push(ray);
  }

  const goldEmbers = createBokehParticles({
    count: 2200,
    bounds: [26, 14, 18],
    center: [0, 0.8, -1],
    color: new THREE.Color(0xffe494),
    size: 0.18,
    opacity: 0.74,
  });
  scene.add(goldEmbers);

  return {
    id: 13,
    audioKey: 'title',
    title: 'THE LEGEND OF ZELDA タイトル',
    label: '13 THE LEGEND OF ZELDA タイトル',
    subtitle: '鍛造された黄金の3Dロゴ・退魔の剣と聖三角のフィナーレ',
    scene,
    fov: 35,
    bloomStrength: 0.40,
    gradeTint: new THREE.Vector3(1.04, 1.01, 0.94),
    vignette: 0.42,
    update(t, p, camera) {
      sky.material.uniforms.uTime.value = t;
      goldEmbers.material.uniforms.uTime.value = t;
      for (const ray of godRays) ray.material.uniforms.uTime.value = t;

      const ease = p * p * (3 - 2 * p);
      // Theatrical emergence from darkness (2:06 -> 2:09) with emerald-teal bottom spotlight
      const emerge = Math.min(1, p / 0.24);
      const emergeEase = emerge * emerge * (3 - 2 * emerge);
      keyLight.intensity = THREE.MathUtils.lerp(0.15, 2.9, emergeEase);
      sweepLight.intensity = THREE.MathUtils.lerp(1.2, 16.5, emergeEase);
      bottomSpot.intensity = THREE.MathUtils.lerp(2.0, 20.0, emergeEase) + Math.sin(t * 1.8) * 2.2;
      rimTeal.intensity = THREE.MathUtils.lerp(6.0, 24.0, emergeEase);
      titleMat.opacity = Math.min(1, Math.max(0, (p - 0.06) / 0.22));
      sweepLight.position.set(THREE.MathUtils.lerp(-7.0, 7.0, ease), 2.4 + Math.sin(t * 0.9) * 0.5, 6.2);
      coreGoldGlow.intensity = THREE.MathUtils.lerp(1.5, 14.0, emergeEase) + Math.sin(t * 2.4) * 3.0;

      crestGrp.position.y = 0.62 + Math.sin(t * 1.5) * 0.08;
      emblemGrp.rotation.y = THREE.MathUtils.lerp(-0.18, 0.0, ease);

      // Responsive aspect-ratio camera pullback so full 3D logo & ZELDA letters fit cleanly on BOTH desktop AND portrait mobile!
      const aspect = Math.max(0.42, camera.aspect || 1.77);
      const portraitPull = aspect < 1.35 ? Math.min(2.65, 1.38 / aspect) : 1.0;

      const camX = THREE.MathUtils.lerp(-2.2, 0.0, ease);
      const camY = THREE.MathUtils.lerp(0.65, -0.10, ease);
      const camZ = THREE.MathUtils.lerp(10.6, 14.2, ease) * portraitPull;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, aspect < 1.0 ? -0.75 : -0.32, 0);
    },
  };
}
