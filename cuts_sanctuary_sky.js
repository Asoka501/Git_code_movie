// =========================================================================
// SANCTUARY & SKY PROTOTYPE SCENES
// CUT 3: FLOODED WATER SHRINE (Planar Mirror Water, Caustics, Cyan Runes)
// CUT 4: SKY ISLANDS ARCHIPELAGO (Volumetric Cloud Sea, Ruined Ring, Wind Grass)
// =========================================================================

import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import {
  getSharedPBR,
  cloneTiledPBR,
  worldFbm2,
  worldRidge2,
  createWeatheredStoneMaterial,
  createVolumetricSkyDome,
  bakeSkyEnvironment,
  createVolumetricCloudSeaDeck,
  createVolumetricGodRay,
  createWindGrassField,
  createBokehParticles,
} from './materials_vfx.js?v=12.0';
import { createMasterSwordMesh, createDisplacedBoulder } from './cuts_overworld.js?v=12.0';

// --- Helper: Translucent Scrolling GLSL Waterfall Curtain ---
export function createWaterfallCurtain(width, height, color = new THREE.Color(0x7ee8ff), opacity = 0.55) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: color },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
      }

      void main() {
        float s1 = noise(vec2(vUv.x * 18.0, vUv.y * 4.0 + uTime * 3.4));
        float s2 = noise(vec2(vUv.x * 38.0 + 3.1, vUv.y * 7.5 + uTime * 5.2));
        float streaks = smoothstep(0.25, 0.85, s1 * 0.6 + s2 * 0.4);
        float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float edgeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float foam = smoothstep(0.22, 0.0, vUv.y) * 0.55;
        float a = (streaks + foam) * edgeX * edgeY * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor * (0.8 + streaks * 0.5), a);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.renderOrder = 4;
  return mesh;
}

// --- Helper: Animated Water Caustics Material for Wet Sanctuary Causeway ---
function createCausticObsidianMaterial(tileX = 4, tileY = 12) {
  const pbr = getSharedPBR();
  const mat = cloneTiledPBR(pbr.wetObsidian, tileX, tileY, {
    color: new THREE.Color(0x162836),
    roughness: 0.18,
    metalness: 0.35,
    normalScale: new THREE.Vector2(1.1, 1.1),
  });
  const uTime = { value: 0 };
  mat.userData.uTime = uTime;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        uniform float uTime;
        float cHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float cNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(cHash(i), cHash(i + vec2(1,0)), u.x), mix(cHash(i + vec2(0,1)), cHash(i + vec2(1,1)), u.x), u.y);
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float n1 = cNoise(vWPos.xz * 0.85 + vec2(uTime * 0.45, -uTime * 0.32));
        float n2 = cNoise(vWPos.xz * 1.15 - vec2(uTime * 0.38, uTime * 0.51));
        float caustic = pow(1.0 - abs(n1 - n2) * 2.2, 4.0);
        float heightMask = 1.0 - smoothstep(0.0, 5.5, vWPos.y);
        totalEmissiveRadiance += vec3(0.10, 0.55, 0.78) * max(0.0, caustic) * heightMask * 0.65;`
      );
  };
  return mat;
}

// =========================================================================
// CUT 3: FLOODED WATER SHRINE & ZORA SANCTUARY (Planar Mirror + Runes + Triforce)
// =========================================================================
export function buildCutWaterShrine(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x030c14);
  scene.fog = new THREE.FogExp2(fogColor, 0.015);

  const oculusDir = new THREE.Vector3(0.0, 0.88, -0.46).normalize();
  const sky = createVolumetricSkyDome({
    sunDir: oculusDir,
    zenithCol: new THREE.Color(0x020912),
    horizonCol: new THREE.Color(0x072030),
    sunCol: new THREE.Color(0x6be4ff),
    cloudCol: new THREE.Color(0x14455e),
    cloudShadowCol: new THREE.Color(0x030d16),
    cloudCoverage: 0.25,
    cloudSpeed: 0.01,
    radius: 300,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.85;

  const pbr = getSharedPBR();

  // Subterranean Lighting
  const hemi = new THREE.HemisphereLight(0x2e8da8, 0x02060a, 0.22);
  scene.add(hemi);

  const moonKey = new THREE.DirectionalLight(0x7acde0, 1.45);
  moonKey.position.set(0, 38, -28);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 5;
  moonKey.shadow.camera.far = 110;
  moonKey.shadow.camera.left = -26;
  moonKey.shadow.camera.right = 26;
  moonKey.shadow.camera.top = 34;
  moonKey.shadow.camera.bottom = -26;
  moonKey.shadow.bias = -0.0005;
  scene.add(moonKey);

  // --- Full-Cathedral Planar Mirror Flooded Water Surface ---
  const waterFloor = new Water(new THREE.PlaneGeometry(110, 140), {
    textureWidth: 384,
    textureHeight: 384,
    waterNormals: pbr.waterNormals,
    sunDirection: oculusDir,
    sunColor: 0x7ef0ff,
    waterColor: 0x03111c,
    distortionScale: 0.95,
    fog: true,
  });
  waterFloor.rotation.x = -Math.PI * 0.5;
  waterFloor.position.set(0, 0.0, -18);
  waterFloor.material.uniforms.size.value = 6.5;
  scene.add(waterFloor);

  // --- Materials: Wet Caustic Obsidian, Silver Trim & Emissive Cyan Runes ---
  const obsidianMat = createCausticObsidianMaterial(3, 8);
  const pillarMat = createCausticObsidianMaterial(2, 5);
  pillarMat.roughness = 0.36;
  pillarMat.metalness = 0.24;
  const silverStoneMat = cloneTiledPBR(pbr.ashlarStone, 3, 3, {
    color: new THREE.Color(0x52788e),
    roughness: 0.34,
    metalness: 0.48,
  });
  const cyanRuneMat = new THREE.MeshStandardMaterial({
    color: 0x8ef8ff,
    emissive: 0x22d8ff,
    emissiveIntensity: 1.55,
    roughness: 0.15,
  });
  const goldRelicMat = new THREE.MeshStandardMaterial({
    color: 0xffe484,
    emissive: 0xd4961a,
    emissiveIntensity: 1.4,
    metalness: 0.95,
    roughness: 0.12,
  });

  // --- Wet Submerged Causeway Walkway Leading to the Sanctum ---
  const causeway = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 46), obsidianMat);
  causeway.position.set(0, -0.04, 2);
  causeway.receiveShadow = true;
  scene.add(causeway);

  // Glowing cyan rune strips flanking the causeway
  for (const side of [-1.72, 1.72]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 44), cyanRuneMat);
    strip.position.set(side, 0.15, 2);
    scene.add(strip);
  }

  // --- Double Colonnade of 12 Vaulted Zora / Sheikah Pillars + Ceiling Ribs ---
  const runeMeshes = [];
  const waterfallCurtains = [];

  for (let i = 0; i < 6; i++) {
    const pz = 18 - i * 8.2;

    // Overhead pointed aquatic vault rib spanning across nave
    const ribArch = new THREE.Mesh(
      new THREE.TorusGeometry(11.5, 0.42, 10, 36, Math.PI),
      silverStoneMat
    );
    ribArch.position.set(0, 11.0, pz);
    scene.add(ribArch);

    for (const side of [-1, 1]) {
      const px = side * 9.6;
      const pGrp = new THREE.Group();
      pGrp.position.set(px, 0, pz);

      // Smooth carved 24-segment circular plinth + molded silver collar emerging from water
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.72, 1.25, 24), pillarMat);
      plinth.position.y = 0.55;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      pGrp.add(plinth);

      const collarRing = new THREE.Mesh(new THREE.TorusGeometry(1.40, 0.11, 10, 28), silverStoneMat);
      collarRing.rotation.x = Math.PI * 0.5;
      collarRing.position.y = 1.18;
      pGrp.add(collarRing);

      // Tall smooth basalt column shaft (24 radial segments eliminates diagonal Phong bands)
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.14, 13.5, 24), pillarMat);
      shaft.position.y = 7.8;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pGrp.add(shaft);

      // Sweeping Zora-fin silver stone capital
      const fin = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.2, 6), silverStoneMat);
      fin.rotation.z = side * 0.42;
      fin.position.set(-side * 0.45, 12.2, 0);
      pGrp.add(fin);

      // Vertical inlaid glowing cyan diamond runes facing the nave
      for (let r = 0; r < 3; r++) {
        const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cyanRuneMat);
        diamond.scale.set(0.7, 1.45, 0.35);
        diamond.position.set(-side * 1.08, 3.2 + r * 2.4, 0);
        pGrp.add(diamond);
        runeMeshes.push(diamond);
      }

      // Aqueduct waterfall curtains between pillars 1, 3, 5
      if (i % 2 === 1) {
        const wf = createWaterfallCurtain(2.4, 12.5, new THREE.Color(0x6be6ff), 0.42);
        wf.position.set(side * 13.2, 6.2, pz - 4.1);
        wf.rotation.y = -side * Math.PI * 0.5;
        scene.add(wf);
        waterfallCurtains.push(wf);

        // Mist spray halo at water surface impact
        const mist = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: pbr.bokehTex,
            color: 0x7beeff,
            transparent: true,
            opacity: 0.32,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        mist.scale.set(5.5, 2.2, 1);
        mist.position.set(side * 12.6, 0.45, pz - 4.1);
        scene.add(mist);
      }

      scene.add(pGrp);
    }
  }

  // Point lights down the colonnade to cast real cyan speculars across the water & pillars
  for (const lz of [10, -6, -24]) {
    const pl = new THREE.PointLight(0x24b4cc, 4.0, 22, 1.65);
    pl.position.set(0, 4.5, lz);
    scene.add(pl);
  }

  // --- Sanctum Focal Point: Stepped Zora Dais, Monolithic Portal & Levitating 3D Triforce ---
  const sanctumZ = -29;
  const sanctumGrp = new THREE.Group();
  sanctumGrp.position.set(0, 0, sanctumZ);

  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2 - s * 1.1, 7.6 - s * 1.1, 0.42, 12),
      obsidianMat
    );
    step.position.y = 0.21 + s * 0.40;
    step.receiveShadow = true;
    sanctumGrp.add(step);
  }

  // Towering concentric carved Zora / Ancient Portal Arches
  for (let a = 0; a < 3; a++) {
    const r = 6.2 + a * 2.2;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.45 - a * 0.08, 12, 48, Math.PI * 1.12),
      a === 1 ? silverStoneMat : pillarMat
    );
    arch.rotation.z = -Math.PI * 0.06;
    arch.position.set(0, 2.2, -2.5 - a * 1.6);
    arch.castShadow = true;
    sanctumGrp.add(arch);
  }

  // Glowing cyan portal ring inlay
  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.65, 0.09, 8, 64, Math.PI * 1.06),
    cyanRuneMat
  );
  runeRing.rotation.z = -Math.PI * 0.03;
  runeRing.position.set(0, 2.2, -2.1);
  sanctumGrp.add(runeRing);

  // Sculpted 3D Golden Triforce Relic Levitating Above Water Basin
  const triforceGrp = new THREE.Group();
  triforceGrp.position.set(0, 4.35, -0.5);

  const makeTriPrism = (ox, oy) => {
    const s = 0.72;
    const shape = new THREE.Shape();
    shape.moveTo(0, s);
    shape.lineTo(-s * 0.866, -s * 0.5);
    shape.lineTo(s * 0.866, -s * 0.5);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 2,
    });
    geo.center();
    const m = new THREE.Mesh(geo, goldRelicMat);
    m.position.set(ox, oy, 0);
    m.castShadow = true;
    return m;
  };
  const rUnit = 0.76;
  triforceGrp.add(
    makeTriPrism(0, rUnit * 0.76),
    makeTriPrism(-rUnit * 0.88, -rUnit * 0.76),
    makeTriPrism(rUnit * 0.88, -rUnit * 0.76)
  );
  const relicLight = new THREE.PointLight(0xe6c868, 4.8, 18, 1.65);
  triforceGrp.add(relicLight);
  sanctumGrp.add(triforceGrp);

  // Concentric glowing cyan-gold sacred rings & energy basin beneath the levitating Triforce
  for (const [rad, tube, mat, yOff] of [
    [1.45, 0.055, cyanRuneMat, 1.64],
    [2.35, 0.045, goldRelicMat, 1.63],
    [3.25, 0.040, cyanRuneMat, 1.63],
  ]) {
    const basinRing = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 10, 48), mat);
    basinRing.rotation.x = Math.PI * 0.5;
    basinRing.position.set(0, yOff, -0.5);
    sanctumGrp.add(basinRing);
  }

  scene.add(sanctumGrp);

  // --- Volumetric Cyan-White Oculus God-Ray Shaft Pouring Onto Sanctum ---
  const oculusRay = createVolumetricGodRay({
    topRadius: 2.2,
    bottomRadius: 7.6,
    height: 28,
    color: new THREE.Color(0x7aeaff),
    opacity: 0.22,
  });
  oculusRay.position.set(0, 14.0, sanctumZ - 0.5);
  oculusRay.rotation.x = 0.14;
  scene.add(oculusRay);

  // --- 1:49-1:51 Zora Royal Guard & Aquatic Domain Figures Standing by the Mirror Pool ---
  const zoraSkinMat = new THREE.MeshStandardMaterial({ color: 0x3b8eb8, roughness: 0.24, metalness: 0.36 });
  const zoraBellyMat = new THREE.MeshStandardMaterial({ color: 0xcbe8f6, roughness: 0.30, metalness: 0.18 });
  const zoraArmorMat = new THREE.MeshStandardMaterial({ color: 0xd8ecf6, roughness: 0.18, metalness: 0.88 });
  const zoraFigures = [];
  const zoraSpecs = [
    { x: -3.2, z: -2.0, rotY:  0.42, sc: 1.08, ph: 0.0 },
    { x:  3.4, z: -4.2, rotY: -0.48, sc: 1.05, ph: 1.7 },
    { x:  0.0, z: -7.5, rotY:  0.00, sc: 1.16, ph: 3.1 },
  ];
  for (const zs of zoraSpecs) {
    const zGrp = new THREE.Group();
    zGrp.position.set(zs.x, 0.14, zs.z);
    zGrp.rotation.y = zs.rotY;
    zGrp.scale.setScalar(zs.sc);

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 1.02, 12), zoraSkinMat);
      leg.position.set(s * 0.16, 0.51, 0);
      zGrp.add(leg);
    }
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.82, 14), zoraSkinMat);
    torso.position.y = 1.38;
    const chestPlate = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), zoraBellyMat);
    chestPlate.scale.set(0.88, 1.25, 0.72);
    chestPlate.position.set(0, 1.40, 0.08);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), zoraArmorMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.76;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), zoraSkinMat);
    head.scale.set(0.85, 1.08, 1.02);
    head.position.set(0, 2.02, 0.02);
    const crestCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.12, -0.02),
      new THREE.Vector3(0, 2.18, -0.42),
      new THREE.Vector3(0, 1.82, -0.78),
    ]);
    const headFin = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 12, 0.095, 10, false), zoraSkinMat);
    const tailFluke = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 4), zoraArmorMat);
    tailFluke.position.set(0, 1.72, -0.88);
    tailFluke.rotation.x = -Math.PI * 0.58;
    zGrp.add(torso, chestPlate, collar, head, headFin, tailFluke);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.62, 6, 10), zoraSkinMat);
      arm.position.set(s * 0.30, 1.40, 0.04);
      arm.rotation.z = s * 0.16;
      const finBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.16), cyanRuneMat);
      finBlade.position.set(s * 0.36, 1.32, -0.05);
      zGrp.add(arm, finBlade);
    }

    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 2.95, 8), zoraArmorMat);
    spear.position.set(0.42, 1.52, 0.12);
    spear.rotation.z = -0.06;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 4), cyanRuneMat);
    tip.position.set(0.51, 3.05, 0.12);
    zGrp.add(spear, tip);

    scene.add(zGrp);
    zoraFigures.push({ grp: zGrp, ph: zs.ph });
  }

  // --- 1,600 Rising Bioluminescent Cyan Shrine Motes ---
  const motes = createBokehParticles({
    count: 1600,
    bounds: [26, 18, 52],
    center: [0, 6, -8],
    color: new THREE.Color(0x7cf2ff),
    size: 0.19,
    opacity: 0.72,
  });
  scene.add(motes);

  const origWaterBefore = waterFloor.onBeforeRender;
  waterFloor.onBeforeRender = function (r, s, c, g, m, grp) {
    motes.visible = false;
    origWaterBefore.call(this, r, s, c, g, m, grp);
    motes.visible = true;
  };

  return {
    id: 7,
    audioKey: 'shrine',
    title: '蒼き地下神殿・水の聖域',
    label: '07 蒼き地下神殿・水の聖域',
    subtitle: '鏡面の水床に映る黒曜石の列柱・ゾーラ族と浮遊する聖三角',
    scene,
    fov: 35,
    bloomStrength: 0.24,
    exposure: 0.84,
    gradeTint: new THREE.Vector3(0.90, 1.00, 1.04),
    vignette: 0.48,
    update(t, p, camera, shotMode = 'triforce') {
      waterFloor.material.uniforms.time.value = t * 0.48;
      obsidianMat.userData.uTime.value = t;
      pillarMat.userData.uTime.value = t;
      oculusRay.material.uniforms.uTime.value = t;
      motes.material.uniforms.uTime.value = t;

      for (const wf of waterfallCurtains) wf.material.uniforms.uTime.value = t;
      for (const zf of zoraFigures) {
        zf.grp.visible = shotMode === 'zora_domain';
        zf.grp.position.y = 0.14 + Math.sin(t * 2.1 + zf.ph) * 0.04;
      }

      // Gentle breathing pulse on cyan runes & levitating Triforce
      cyanRuneMat.emissiveIntensity = 1.35 + Math.sin(t * 2.6) * 0.35;
      triforceGrp.position.y = 4.35 + Math.sin(t * 1.8) * 0.22;
      triforceGrp.rotation.y = Math.sin(t * 0.55) * 0.28;

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'zora_domain') {
        // 1:49-1:51 Zora Tribe & Aquatic Waterfall Domain showcase
        camera.position.set(
          THREE.MathUtils.lerp(-2.2, 2.2, ease),
          THREE.MathUtils.lerp(1.85, 2.25, ease),
          THREE.MathUtils.lerp(6.8, 3.2, ease)
        );
        camera.lookAt(0, THREE.MathUtils.lerp(1.9, 2.2, ease), -6.5);
        return;
      }

      // Symmetrical low-angle Kubrick/Villeneuve push just above the mirror water surface
      const camZ = THREE.MathUtils.lerp(20.5, 4.5, ease);
      const camY = THREE.MathUtils.lerp(1.42, 2.35, ease);
      const camX = Math.sin(ease * Math.PI) * 0.65;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, THREE.MathUtils.lerp(3.1, 4.1, ease), sanctumZ - 1.0);
    },
  };
}

// =========================================================================
// CUT 4: SKY ISLANDS ARCHIPELAGO, VOLUMETRIC CUMULUS SEA & SWORD PRECIPICE
// =========================================================================
function createFloatingSkyIsland({ radiusTop = 9, height = 18, rockMat, grassMat, goldMat, seed = 1 }) {
  const grp = new THREE.Group();

  // Inverted craggy spire rock core (tapers jaggedly downward)
  const radSeg = 42, hSeg = 26;
  const geo = new THREE.CylinderGeometry(radiusTop, radiusTop * 0.08, height, radSeg, hSeg, false);
  geo.translate(0, -height * 0.5, 0);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    if (vy > -0.15) {
      // Slightly uneven flat terrace top
      const rim = Math.hypot(vx, vz) / Math.max(radiusTop, 0.1);
      const n = (worldFbm2(vx * 0.25 + seed * 5, vz * 0.25, 3) - 0.5) * 0.65;
      pos.setXYZ(i, vx * (0.92 + n * 0.18), vy + n * (1.0 - rim * 0.5), vz * (0.92 + n * 0.18));
    } else {
      const depthFrac = Math.min(1, -vy / height);
      const ang = Math.atan2(vz, vx);
      const r = Math.hypot(vx, vz);
      const strata = Math.sin(vy * 1.4 + seed) * 0.12;
      const crag = worldRidge2(Math.cos(ang) * 2.4 + seed * 3.1, vy * 0.18 + Math.sin(ang) * 2.4, 4);
      const stalactite = Math.pow(0.5 + 0.5 * Math.cos(ang * 5.0 + seed), 3.0) * depthFrac * 2.2;
      const scaleR = 0.72 + crag * 0.48 + strata;
      pos.setXYZ(i, Math.cos(ang) * r * scaleR, vy - stalactite, Math.sin(ang) * r * scaleR);
    }
  }
  geo.computeVertexNormals();
  const rockMesh = new THREE.Mesh(geo, rockMat);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  grp.add(rockMesh);

  // Golden sky-turf mossy cap on top of island
  const capGeo = new THREE.CylinderGeometry(radiusTop * 0.90, radiusTop * 0.95, 0.65, 32);
  const capPos = capGeo.attributes.position;
  for (let i = 0; i < capPos.count; i++) {
    const vx = capPos.getX(i), vy = capPos.getY(i), vz = capPos.getZ(i);
    const n = (worldFbm2(vx * 0.3 + seed, vz * 0.3, 3) - 0.5) * 0.45;
    capPos.setXYZ(i, vx * (0.92 + n * 0.15), vy + n * 0.5, vz * (0.92 + n * 0.15));
  }
  capGeo.computeVertexNormals();
  const cap = new THREE.Mesh(capGeo, grassMat);
  cap.position.y = 0.22;
  cap.receiveShadow = true;
  grp.add(cap);

  // Carved ancient Zonai/Hylian gold-trimmed stone ring band encircling the rock
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(radiusTop * 0.78, radiusTop * 0.045, 8, 36),
    goldMat
  );
  band.rotation.x = Math.PI * 0.5;
  band.position.y = -height * 0.24;
  grp.add(band);

  return grp;
}

export function buildCutSkyIslands(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0xdcc9b0);
  scene.fog = new THREE.FogExp2(fogColor, 0.0020);

  // Low 3/4 golden-hour sun casting dramatic long shadows across the sky gate without lens washout
  const sunDir = new THREE.Vector3(-0.66, 0.30, -0.69).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x184880),
    horizonCol: new THREE.Color(0xe6cfb0),
    sunCol: new THREE.Color(0xffe09c),
    cloudCol: new THREE.Color(0xfff5e4),
    cloudShadowCol: new THREE.Color(0x526682),
    cloudCoverage: 0.42,
    cloudSpeed: 0.016,
    radius: 1000,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.85;

  const pbr = getSharedPBR();

  // High-altitude Golden-Hour Lighting
  const hemi = new THREE.HemisphereLight(0xa4c0de, 0x52422d, 0.36);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xf6d89c, 2.10);
  sun.position.copy(sunDir).multiplyScalar(180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 320;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // --- Raymarched 3D Volumetric Cumulus Cloud Sea Below the Archipelago! ---
  const cloudSea = createVolumetricCloudSeaDeck({
    yLevel: -11.5,
    size: 920,
    sunDir,
    brightCol: new THREE.Color(0xfff0d2),
    shadowCol: new THREE.Color(0x2e4466),
    horizonCol: fogColor,
  });
  scene.add(cloudSea);

  // --- Materials for Sky Ruins & Floating Cliffs ---
  const skyRockMat = cloneTiledPBR(pbr.cliffRock, 4, 5, {
    color: new THREE.Color(0x7c786e),
    roughness: 0.88,
    normalScale: new THREE.Vector2(1.8, 1.8),
  });
  const ruinStoneMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0xd0c6b2),
    mossColor: new THREE.Color(0x887c36), // Golden sky-moss!
    mossStrength: 0.48,
    aoHeight: 2.2,
    aoBaseY: -0.5,
    tileX: 4,
    tileY: 4,
    roughness: 0.78,
  });
  const skyTurfMat = new THREE.MeshStandardMaterial({
    color: 0x7c7432,
    roughness: 0.90,
  });
  const ancientGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4b258,
    metalness: 0.85,
    roughness: 0.28,
  });
  const jadeRuneMat = new THREE.MeshStandardMaterial({
    color: 0x7cf8d4,
    emissive: 0x28d8a8,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  // --- Foreground Hero Floating Sanctuary Island ---
  const mainIsland = createFloatingSkyIsland({
    radiusTop: 18.5,
    height: 26,
    rockMat: skyRockMat,
    grassMat: skyTurfMat,
    goldMat: ancientGoldMat,
    seed: 1.0,
  });
  mainIsland.position.set(0, 0, 2);
  scene.add(mainIsland);

  // Cracked Ancient Sanctuary Flagstone Plaza & Steps Toward the Precipice
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.55, 16), ruinStoneMat);
  plaza.position.set(0, 0.48, -1.5);
  plaza.receiveShadow = true;
  plaza.castShadow = true;
  scene.add(plaza);

  const promontory = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.75, 9.5), ruinStoneMat);
  promontory.position.set(0, 0.62, -9.2);
  promontory.receiveShadow = true;
  promontory.castShadow = true;
  scene.add(promontory);

  // Colossal Shattered Circular Stone Ouroboros / Zonai Ring Gate Framing the Horizon!
  const ringGrp = new THREE.Group();
  ringGrp.position.set(0, 6.8, -11.5);

  const leftArc = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.72, 12, 36, Math.PI * 0.74),
    ruinStoneMat
  );
  leftArc.rotation.z = Math.PI * 0.56;
  leftArc.castShadow = true;
  leftArc.receiveShadow = true;
  ringGrp.add(leftArc);

  const rightArc = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.72, 12, 32, Math.PI * 0.64),
    ruinStoneMat
  );
  rightArc.rotation.z = -Math.PI * 0.18;
  rightArc.castShadow = true;
  rightArc.receiveShadow = true;
  ringGrp.add(rightArc);

  // Glowing ancient jade/gold inner ring inlays
  const innerJadeLeft = new THREE.Mesh(
    new THREE.TorusGeometry(6.05, 0.08, 8, 32, Math.PI * 0.68),
    jadeRuneMat
  );
  innerJadeLeft.rotation.z = Math.PI * 0.58;
  ringGrp.add(innerJadeLeft);

  scene.add(ringGrp);

  // Shattered Fluted Temple Columns Flanking the Ruin Plaza
  const colSpecs = [
    [-5.8, -5.5, 6.8, 0], [5.8, -5.5, 4.9, 0],
    [-6.5, 1.2, 4.2, 0],  [6.6, 1.5, 7.4, 0],
  ];
  for (const [cx, cz, ch] of colSpecs) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 1.6), ruinStoneMat);
    base.position.set(cx, 0.8, cz);
    base.castShadow = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, ch, 14), ruinStoneMat);
    shaft.position.set(cx, 0.8 + ch * 0.5, cz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    scene.add(base, shaft);
  }
  // One fallen broken column drum resting in the golden grass
  const fallenCol = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 4.4, 14), ruinStoneMat);
  fallenCol.position.set(4.6, 1.05, -0.5);
  fallenCol.rotation.set(0.12, 0.55, Math.PI * 0.48);
  fallenCol.castShadow = true;
  scene.add(fallenCol);

  // --- Precipice Altar: Sculpted 24-Segment Zonai/Hylian Pedestal + Embedded Master Sword ---
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.68, 0.30, 24), ruinStoneMat);
  altarBase.position.set(0, 1.02, -11.6);
  altarBase.castShadow = true;
  altarBase.receiveShadow = true;
  scene.add(altarBase);

  const cliffAltar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.12, 0.72, 24), ruinStoneMat);
  cliffAltar.position.set(0, 1.38, -11.6);
  cliffAltar.castShadow = true;
  cliffAltar.receiveShadow = true;
  scene.add(cliffAltar);

  const altarGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.048, 10, 32), ancientGoldMat);
  altarGoldTrim.rotation.x = Math.PI * 0.5;
  altarGoldTrim.position.set(0, 1.73, -11.6);
  scene.add(altarGoldTrim);

  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const runeNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), jadeRuneMat);
    runeNode.scale.set(0.8, 1.4, 0.8);
    runeNode.position.set(Math.cos(ka) * 1.32, 1.24, -11.6 + Math.sin(ka) * 1.32);
    scene.add(runeNode);
  }

  const skySword = createMasterSwordMesh(1.38);
  skySword.position.set(0, 0.78, -11.6);
  skySword.rotation.set(-0.03, 0.22, 0.04);
  scene.add(skySword);

  // Soft translucent frayed ancient silk streamer tied to the hilt, fluttering in high-altitude wind
  const ribbonGeo = new THREE.PlaneGeometry(0.28, 2.1, 6, 18);
  ribbonGeo.translate(0, -1.05, 0);
  const ribbonMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uCol: { value: new THREE.Color(0x2a5c44) },
      uGold: { value: new THREE.Color(0xefd084) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float pin = 1.0 - uv.y;
        // Taper width naturally toward the frayed tail
        p.x *= (0.45 + 0.55 * uv.y);
        p.x += (0.22 + sin(uTime * 5.4 + pin * 5.2) * 0.34) * pin;
        p.y += sin(uTime * 3.8 + pin * 4.0) * 0.08 * pin;
        p.z += (0.38 + 0.24 * cos(uTime * 4.6 + pin * 3.8)) * pin;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uCol;
      uniform vec3 uGold;
      void main() {
        // Soft woven silk edges + frayed translucent tail (zero stiff card border!)
        float edgeFade = smoothstep(0.5, 0.32, abs(vUv.x - 0.5));
        float fray = 0.5 + 0.5 * sin(vUv.x * 38.0);
        float tailFade = smoothstep(0.0, 0.28 + fray * 0.14, vUv.y);
        float a = edgeFade * tailFade * 0.86;
        if (a < 0.02) discard;
        float weave = 0.88 + 0.12 * sin(vUv.y * 80.0);
        float goldThread = smoothstep(0.26, 0.34, abs(vUv.x - 0.5)) * 0.45;
        vec3 c = mix(uCol * weave, uGold, goldThread);
        gl_FragColor = vec4(c, a);
      }
    `,
  });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.set(0.06, 2.94, -11.58);
  scene.add(ribbon);

  // --- 9 Distant & Midground Floating Archipelago Islands + Sky Waterfalls ---
  const archipelago = [];
  const islandSpecs = [
    [-28, 6.5, -54, 11.5, 22, 2.1, true],
    [32, 11.0, -68, 14.0, 27, 3.4, true],
    [-12, 18.5, -96, 17.5, 34, 4.7, false],
    [16, -2.5, -42, 6.8, 14, 5.2, false],
    [-46, 14.0, -88, 13.0, 25, 6.8, false],
    [54, 4.0, -95, 15.0, 28, 7.9, false],
    [-6, 28.0, -155, 24.0, 46, 8.5, false],
    [38, 24.0, -142, 19.0, 36, 9.1, false],
    [-36, -3.0, -36, 5.2, 11, 10.3, false],
  ];
  const skyWaterfalls = [];

  islandSpecs.forEach(([ix, iy, iz, rt, ih, sd, hasWf]) => {
    const isl = createFloatingSkyIsland({
      radiusTop: rt,
      height: ih,
      rockMat: skyRockMat,
      grassMat: skyTurfMat,
      goldMat: ancientGoldMat,
      seed: sd,
    });
    isl.position.set(ix, iy, iz);

    // Add miniature ruined temple pillars on larger distant islands for authentic TotK silhouette!
    if (rt > 10) {
      for (let k = 0; k < 3; k++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8 + (k % 2) * 2.2, 0.9), ruinStoneMat);
        p.position.set((k - 1) * 3.2, 2.2, 0);
        isl.add(p);
      }
    }
    if (hasWf) {
      const wf = createWaterfallCurtain(2.2, 24, new THREE.Color(0xfff5dc), 0.48);
      wf.position.set(ix + rt * 0.65, iy - 12.0, iz + 1.5);
      scene.add(wf);
      skyWaterfalls.push(wf);
    }

    scene.add(isl);
    archipelago.push({ mesh: isl, baseY: iy, phase: sd });
  });

  // --- 22,000 Wind-Whipped Golden Sky-Grass Blades on the Foreground Island ---
  const skyGrass = createWindGrassField({
    count: 22000,
    areaX: 30,
    areaZ: 28,
    centerX: 0,
    centerZ: 1,
    heightFn: () => 0.52,
    allowFn: (x, y, z) => {
      const dist = Math.hypot(x, z - 2);
      const onPlaza = Math.hypot(x, z + 1.5) < 7.8 || (Math.abs(x) < 2.6 && z < -4.5 && z > -14.2);
      return dist < 15.8 && !onPlaza;
    },
    bladeWidth: 0.085,
    bladeHeight: 0.82,
    baseCol: new THREE.Color(0x463d16),
    tipCol: new THREE.Color(0xebc65c),
    sunDir,
    sunCol: new THREE.Color(0xffe9b0),
  });
  skyGrass.material.uniforms.uFogColor.value.copy(fogColor);
  skyGrass.material.uniforms.uFogDensity.value = 0.0020;
  scene.add(skyGrass);

  // --- 1,800 Anti-Gravity Golden & Jade Sky Motes ---
  const skyMotes = createBokehParticles({
    count: 1800,
    bounds: [44, 24, 54],
    center: [0, 8, -10],
    color: new THREE.Color(0xffe6a4),
    size: 0.22,
    opacity: 0.65,
  });
  scene.add(skyMotes);

  return {
    id: 8,
    audioKey: 'sky',
    title: '雲海を割る空島遺跡と退魔の剣',
    label: '08 雲海を割る空島遺跡と退魔の剣',
    subtitle: '黄金の雲海を見下ろす古代の円環遺跡・風に靡く空島の祭壇',
    scene,
    fov: 40,
    bloomStrength: 0.16,
    exposure: 0.88,
    gradeTint: new THREE.Vector3(1.01, 0.99, 0.95),
    vignette: 0.40,
    update(t, p, camera, shotMode = 'islands') {
      sky.material.uniforms.uTime.value = t;
      cloudSea.material.uniforms.uTime.value = t;
      skyGrass.material.uniforms.uTime.value = t;
      skyMotes.material.uniforms.uTime.value = t;
      ribbonMat.uniforms.uTime.value = t;
      for (const wf of skyWaterfalls) wf.material.uniforms.uTime.value = t;

      for (const isl of archipelago) {
        isl.mesh.position.y = isl.baseY + Math.sin(t * 0.45 + isl.phase) * 0.55;
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'silence_altar') {
        // 1:59-2:02.5 Dramatic pre-finale silence push on the cliffside Master Sword & golden sea of clouds
        camera.position.set(
          THREE.MathUtils.lerp(-1.4, 0.8, ease),
          THREE.MathUtils.lerp(2.5, 3.1, ease),
          THREE.MathUtils.lerp(2.2, -3.2, ease)
        );
        camera.lookAt(-0.4, THREE.MathUtils.lerp(2.6, 3.4, ease), -18.0);
        return;
      }

      // Epic orbiting crane push through the ruined pillars toward the cliffside Master Sword & broken ring
      const camX = THREE.MathUtils.lerp(4.4, -1.6, ease);
      const camZ = THREE.MathUtils.lerp(8.5, -1.2, ease);
      const camY = THREE.MathUtils.lerp(2.4, 3.8, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-1.0, -2.5, ease),
        THREE.MathUtils.lerp(3.6, 4.4, ease),
        -24.0
      );
    },
  };
}
