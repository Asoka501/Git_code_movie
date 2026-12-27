// =========================================================================
// BATCH 2 CINEMATIC 3D VFX SCENES (4 NEW CUTS — POLISHED V4.1)
// - CUT 01: ALPINE CLOUD-SEA OPENING (Dawn Snow Peaks + Volumetric Cloud Sea)
// - CUT 04: FOREST WATERFALL & THREE RIDERS (Gorge Cascade + Mirror River + Horses)
// - CUT 05: BLOOD MOON OVER GOTHIC SPIRES (Textured Crimson Moon + Balcony Silhouettes)
// - CUT 06: RUINED CASTLE & CALAMITY FIRE (Sculpted Goddess Statue + Gothic Ruins + Fire)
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
  createVolumetricCloudSeaDeck,
  createVolumetricGodRay,
  createWindGrassField,
  createBokehParticles,
} from './materials_vfx.js?v=11.0';
import { createDisplacedBoulder, createMistPlane } from './cuts_overworld.js?v=11.0';
import { createWaterfallCurtain } from './cuts_sanctuary_sky.js?v=7.0';

function sHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// --- Natural Non-Masonry Weathered Rock / Carved Sculpture Material ---
export function createNaturalCarvedRockMaterial({
  baseColor = new THREE.Color(0x6c7270),
  mossColor = new THREE.Color(0x285420),
  mossStrength = 0.55,
  tileX = 3,
  tileY = 3,
  roughness = 0.84,
  normalStrength = 1.15,
}) {
  const pbr = getSharedPBR();
  const mat = cloneTiledPBR(pbr.cliffRock, tileX, tileY, {
    color: baseColor,
    roughness,
    metalness: 0.04,
    normalScale: new THREE.Vector2(normalStrength, normalStrength),
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMossCol = { value: mossColor };
    shader.uniforms.uMossStr = { value: mossStrength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;`)
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;
        uniform vec3 uMossCol;
        uniform float uMossStr;
        float nrHash(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.2); return fract(p.x * p.y); }
        float nrNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(nrHash(i), nrHash(i + vec2(1,0)), u.x), mix(nrHash(i + vec2(0,1)), nrHash(i + vec2(1,1)), u.x), u.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float wn = nrNoise(vWPos.xz * 0.55 + vWPos.y * 0.35) * 0.65 + nrNoise(vWPos.xy * 1.8) * 0.35;
        diffuseColor.rgb *= (0.82 + 0.32 * wn);
        float moss = smoothstep(0.45, 0.85, vWNorm.y) * smoothstep(0.35, 0.78, wn) * uMossStr;
        diffuseColor.rgb = mix(diffuseColor.rgb, uMossCol, moss);`
      );
  };
  return mat;
}

// --- Shared Volumetric Animated GLSL Flame Tongue ---
export function createFireFlames(width, height, seed = 0) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.2 + uv.y * 6.5 + uSeed) * 0.14 * uv.y;
        p.x += sway;
        p.z += cos(uTime * 4.1 + uv.y * 5.0 + uSeed) * 0.08 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;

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
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.1 + vec2(3.7, 1.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float n1 = fbm(vec2(uv.x * 4.2 + uSeed, uv.y * 3.4 - uTime * 3.6));
        float n2 = fbm(vec2(uv.x * 8.2 - uSeed, uv.y * 6.0 - uTime * 5.5));
        float turb = n1 * 0.62 + n2 * 0.38;

        // Multi-tongue tapered silhouette with ragged licking flame tips
        float centerDist = abs(uv.x - 0.5) * (1.75 + uv.y * 1.70);
        float shape = (1.0 - uv.y * 0.90) + (turb - 0.46) * 0.78 - centerDist;
        float core = smoothstep(0.08, 0.56, shape);
        float baseFade = smoothstep(0.0, 0.14, uv.y);
        float tipFade = smoothstep(1.0, 0.68, uv.y);
        float alpha = core * baseFade * tipFade;
        if (alpha < 0.015) discard;

        vec3 col = mix(vec3(0.85, 0.10, 0.01), vec3(1.0, 0.48, 0.06), smoothstep(0.12, 0.54, shape));
        col = mix(col, vec3(1.0, 0.92, 0.62), smoothstep(0.50, 0.84, shape) * (1.0 - uv.y * 0.55));
        gl_FragColor = vec4(col * 1.25, alpha * 0.88);
      }
    `,
  });

  const grp = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height, 4, 12);
  geo.translate(0, height * 0.5, 0);
  const p1 = new THREE.Mesh(geo, mat);
  const p2 = new THREE.Mesh(geo, mat);
  p2.rotation.y = Math.PI * 0.48;
  const p3 = new THREE.Mesh(geo, mat);
  p3.rotation.y = Math.PI * 0.24;
  p3.scale.set(0.76, 0.82, 0.76);
  p1.renderOrder = 6;
  p2.renderOrder = 6;
  p3.renderOrder = 6;
  grp.add(p1, p2, p3);
  grp.userData.mat = mat;
  return grp;
}

// --- Shared Rising Dark Volumetric Smoke Plume with Fire-Lit Underside ---
export function createSmokePlume(width, height, seed = 0) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uSmokeCol: { value: new THREE.Color(0x141216) },
      uFireGlow: { value: new THREE.Color(0xff5a18) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      uniform vec3 uSmokeCol;
      uniform vec3 uFireGlow;

      float hash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(1.7, 4.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float drift = sin(uv.y * 3.0 - uTime * 0.45 + uSeed) * 0.12 * uv.y;
        float xDist = abs(uv.x - 0.5 + drift) / (0.24 + uv.y * 0.34);
        float radial = smoothstep(1.0, 0.15, xDist);
        float billow = fbm(vec2((uv.x + drift) * 3.4 + uSeed, uv.y * 3.0 - uTime * 0.42));
        float vFade = smoothstep(0.0, 0.22, uv.y) * smoothstep(1.0, 0.25, uv.y);
        float alpha = smoothstep(0.28, 0.80, billow) * radial * vFade * 0.62;
        if (alpha < 0.01) discard;

        float fireBounce = pow(1.0 - uv.y, 2.2) * (0.45 + 0.55 * billow);
        vec3 col = mix(uSmokeCol, uFireGlow * 0.58, fireBounce * 0.65);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height * 0.5, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return mesh;
}

// --- Shared Articulated 3D Mounted Horse & Hooded Rider (Refined Organic Proportions) ---
export function createMountedRider({ scale = 1.0, horseColor = 0x2b1e16, cloakColor = 0x162b22, phase = 0 }) {
  const root = new THREE.Group();
  const horseMat = new THREE.MeshStandardMaterial({
    color: horseColor,
    roughness: 0.55,
    metalness: 0.10,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0x0e0c0b,
    roughness: 0.85,
  });
  const tackMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.52,
    metalness: 0.25,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: cloakColor,
    roughness: 0.84,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xc8cfd8,
    roughness: 0.28,
    metalness: 0.86,
  });

  const bodyGrp = new THREE.Group();
  bodyGrp.position.y = 1.24;
  root.add(bodyGrp);

  // Smooth sculpted equine barrel, broad chest & rounded hindquarters
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.02, 12, 20), horseMat);
  barrel.rotation.z = Math.PI * 0.5;
  barrel.scale.set(1.0, 1.0, 0.82);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  bodyGrp.add(barrel);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), horseMat);
  chest.position.set(0.50, 0.05, 0);
  chest.scale.set(1.08, 1.05, 0.84);
  chest.castShadow = true;
  bodyGrp.add(chest);

  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), horseMat);
  haunch.position.set(-0.54, 0.04, 0);
  haunch.scale.set(1.16, 1.02, 0.84);
  haunch.castShadow = true;
  bodyGrp.add(haunch);

  // Curved organic equine neck (TubeGeometry along graceful S-curve) + sculpted head
  const neckGrp = new THREE.Group();
  neckGrp.position.set(0.62, 0.16, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.22, 0.34, 0),
    new THREE.Vector3(0.42, 0.70, 0),
  ]);
  const neckMesh = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.18, 12, false), horseMat);
  neckMesh.scale.set(1.0, 1.0, 0.78);
  neckMesh.castShadow = true;
  neckGrp.add(neckMesh);

  const maneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.14, 0),
    new THREE.Vector3(0.08, 0.48, 0),
    new THREE.Vector3(0.28, 0.78, 0),
  ]);
  const mane = new THREE.Mesh(new THREE.TubeGeometry(maneCurve, 10, 0.065, 8, false), maneMat);
  neckGrp.add(mane);

  const headGrp = new THREE.Group();
  headGrp.position.set(0.44, 0.72, 0);
  headGrp.rotation.z = -1.12;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), horseMat);
  skull.scale.set(1.0, 1.1, 0.85);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.125, 0.44, 14), horseMat);
  muzzle.position.set(0.02, 0.22, 0);
  muzzle.scale.set(1.0, 1.0, 0.82);
  muzzle.castShadow = true;
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 8), horseMat);
  earL.position.set(-0.09, -0.02, 0.07);
  earL.rotation.z = 1.05;
  const earR = earL.clone();
  earR.position.z = -0.07;
  headGrp.add(skull, muzzle, earL, earR);
  neckGrp.add(headGrp);
  bodyGrp.add(neckGrp);

  // Flowing curved tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 0.12, 0),
    new THREE.Vector3(-1.08, -0.18, 0),
    new THREE.Vector3(-1.14, -0.68, 0),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.065, 8, false), maneMat);
  bodyGrp.add(tail);

  // Leather saddle & saddle blanket
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.62), tackMat);
  saddle.position.set(0.0, 0.31, 0);
  bodyGrp.add(saddle);

  // 4 Articulated Slim Tapered Legs
  const legs = [];
  const legSpecs = [
    [0.52, 0.19, 0.0],
    [0.52, -0.19, Math.PI],
    [-0.54, 0.19, Math.PI * 0.65],
    [-0.54, -0.19, Math.PI * 1.65],
  ];
  for (const [lx, lz, lp] of legSpecs) {
    const hip = new THREE.Group();
    hip.position.set(lx, -0.18, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.056, 0.56, 10), horseMat);
    upper.position.y = -0.27;
    upper.castShadow = true;
    const knee = new THREE.Group();
    knee.position.y = -0.54;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.54, 10), horseMat);
    lower.position.y = -0.26;
    lower.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.060, 0.10, 10), maneMat);
    hoof.position.y = -0.54;
    knee.add(lower, hoof);
    hip.add(upper, knee);
    bodyGrp.add(hip);
    legs.push({ hip, knee, phase: lp });
  }

  // --- Hooded Cloaked Rider ---
  const riderGrp = new THREE.Group();
  riderGrp.position.set(-0.02, 0.38, 0);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.68, 14), cloakMat);
  torso.position.y = 0.36;
  torso.rotation.z = -0.14;
  torso.castShadow = true;
  riderGrp.add(torso);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), cloakMat);
  shoulders.scale.set(0.92, 0.62, 1.32);
  shoulders.position.set(0.05, 0.66, 0);
  shoulders.castShadow = true;
  riderGrp.add(shoulders);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 14), cloakMat);
  hood.position.set(0.07, 0.92, 0);
  hood.rotation.z = 0.36;
  hood.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), maneMat);
  head.position.set(0.10, 0.85, 0);
  riderGrp.add(hood, head);

  // Flowing draped riding cape streaming back over horse haunches
  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.02, 14, 1, true, -Math.PI * 0.45, Math.PI * 0.9), cloakMat);
  cape.position.set(-0.28, 0.34, 0);
  cape.rotation.z = -0.58;
  cape.rotation.y = Math.PI * 0.5;
  cape.castShadow = true;
  riderGrp.add(cape);

  // Slung traveler's sword hilt silhouetted across rider's back
  const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.92, 8), tackMat);
  scabbard.position.set(-0.17, 0.54, 0.05);
  scabbard.rotation.set(0.35, 0, 0.52);
  const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.20, 0.15), metalMat);
  hilt.position.set(-0.02, 0.92, 0.14);
  hilt.rotation.set(0.35, 0, 0.52);
  riderGrp.add(scabbard, hilt);

  bodyGrp.add(riderGrp);

  root.scale.setScalar(scale);
  root.userData = { bodyGrp, neckGrp, tail, cape, legs, phase };
  return root;
}

// =========================================================================
// CUT 01: ALPINE CLOUD-SEA OPENING (Snow-Capped Jagged Peaks + Dawn Cloud Sea)
// =========================================================================
export function buildCutAlpineCloudSea(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0xd9baa0);
  scene.fog = new THREE.FogExp2(fogColor, 0.00175);

  const sunDir = new THREE.Vector3(0.62, 0.23, -0.75).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x0c244e),
    horizonCol: new THREE.Color(0xe5b998),
    sunCol: new THREE.Color(0xffdca2),
    cloudCol: new THREE.Color(0xfff1dc),
    cloudShadowCol: new THREE.Color(0x3f5072),
    cloudCoverage: 0.38,
    cloudSpeed: 0.014,
    radius: 1100,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.80;

  const hemi = new THREE.HemisphereLight(0x88b0dc, 0x1a283d, 0.38);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffdfb0, 2.20);
  sun.position.copy(sunDir).multiplyScalar(280);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 520;
  sun.shadow.camera.left = -160;
  sun.shadow.camera.right = 160;
  sun.shadow.camera.top = 150;
  sun.shadow.camera.bottom = -130;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const evalAlpineHeight = (x, z) => {
    const passCenter = Math.sin(z * 0.011) * 16.0 - 4.0;
    const distFromPass = Math.abs(x - passCenter);

    const flankWall = THREE.MathUtils.smoothstep(distFromPass, 14, 115);
    const ridgeLarge = worldRidge2(x * 0.011 + 3.4, z * 0.011 - 1.8, 5);
    const ridgeSharp = worldRidge2(x * 0.028 - 1.2, z * 0.028 + 4.5, 4);
    const detail = (worldFbm2(x * 0.065, z * 0.065, 3) - 0.5) * 6.5;

    let h = -8.0 + flankWall * (22.0 + ridgeLarge * 82.0 + ridgeSharp * 24.0) + detail;

    const pLeft = Math.hypot((x + 58) / 48, (z + 68) / 52);
    if (pLeft < 1.35) {
      const cone = Math.max(0, 1.0 - pLeft * 0.85);
      h += Math.pow(cone, 1.55) * (46.0 + ridgeSharp * 18.0);
    }

    const pRight = Math.hypot((x - 54) / 52, (z + 95) / 56);
    if (pRight < 1.35) {
      const cone = Math.max(0, 1.0 - pRight * 0.82);
      h += Math.pow(cone, 1.48) * (58.0 + ridgeSharp * 20.0);
    }

    if (z < -135) {
      const distT = THREE.MathUtils.smoothstep(-z, 135, 290);
      const backRidge = worldRidge2(x * 0.013 + 7.1, z * 0.015, 5);
      h = Math.max(h, -4.0 + distT * (28.0 + backRidge * 98.0));
    }

    const fgLeft = Math.hypot((x + 42) / 30, (z - 42) / 34);
    if (fgLeft < 1.2) {
      h = Math.max(h, 4.0 + Math.pow(Math.max(0, 1.0 - fgLeft * 0.88), 1.4) * 32.0 + ridgeSharp * 9.0);
    }
    const fgRight = Math.hypot((x - 46) / 32, (z - 28) / 36);
    if (fgRight < 1.2) {
      h = Math.max(h, 2.0 + Math.pow(Math.max(0, 1.0 - fgRight * 0.88), 1.4) * 28.0 + ridgeSharp * 8.0);
    }

    return h;
  };

  const tGeo = new THREE.PlaneGeometry(540, 480, 240, 220);
  tGeo.rotateX(-Math.PI * 0.5);
  const tPos = tGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vz = tPos.getZ(i) - 105;
    tPos.setZ(i, vz);
    tPos.setY(i, evalAlpineHeight(vx, vz));
  }
  tGeo.computeVertexNormals();

  const alpineMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x192a22),
    grassHigh: new THREE.Color(0x324632),
    rockDark: new THREE.Color(0x182232),
    rockLight: new THREE.Color(0x4e5d70),
    snowCol: new THREE.Color(0xf6f9ff),
    snowAlt: 22.0,
    waterAlt: -25.0,
    roughness: 0.84,
  });
  const mountains = new THREE.Mesh(tGeo, alpineMat);
  mountains.castShadow = true;
  mountains.receiveShadow = true;
  scene.add(mountains);

  // Richer-contrast volumetric cumulus cloud sea + secondary upper wisps
  const cloudSea = createVolumetricCloudSeaDeck({
    yLevel: 12.5,
    size: 960,
    sunDir,
    brightCol: new THREE.Color(0xffe7c2),
    shadowCol: new THREE.Color(0x21375c),
    horizonCol: fogColor,
  });
  scene.add(cloudSea);

  const cloudSeaUpper = createVolumetricCloudSeaDeck({
    yLevel: 15.8,
    size: 720,
    sunDir,
    brightCol: new THREE.Color(0xfff1da),
    shadowCol: new THREE.Color(0x324a72),
    horizonCol: fogColor,
  });
  scene.add(cloudSeaUpper);

  const mistLayers = [];
  const mistSpecs = [
    [-34, 19, -46, 110, 24, 0.24],
    [38, 22, -62, 125, 26, 0.22],
    [-12, 17, -98, 150, 28, 0.24],
    [22, 24, -128, 165, 30, 0.20],
    [-46, 26, -112, 130, 26, 0.20],
    [6, 18, -28, 95, 20, 0.18],
    [-20, 19, 8, 85, 18, 0.16],
    [28, 20, -4, 90, 20, 0.16],
  ];
  for (let i = 0; i < mistSpecs.length; i++) {
    const [mx, my, mz, mw, mh, op] = mistSpecs[i];
    const m = createMistPlane(mw, mh, 0xf7e3cf, op);
    m.position.set(mx, my, mz);
    scene.add(m);
    mistLayers.push({ mesh: m, baseX: mx, speed: 0.55 + (i % 3) * 0.28, phase: i * 1.1 });
  }

  // 5 Distant Soaring Mountain Eagles
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x1a1718, roughness: 0.85 });
  const birds = [];
  for (let b = 0; b < 5; b++) {
    const bGrp = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), birdMat);
    bBody.rotation.x = Math.PI * 0.5;
    const lWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.34), birdMat);
    lWing.position.set(-0.56, 0, 0);
    const lPivot = new THREE.Group();
    lPivot.add(lWing);
    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.34), birdMat);
    rWing.position.set(0.56, 0, 0);
    const rPivot = new THREE.Group();
    rPivot.add(rWing);
    bGrp.add(bBody, lPivot, rPivot);
    const sc = 0.75 + (b % 3) * 0.25;
    bGrp.scale.setScalar(sc);
    scene.add(bGrp);
    birds.push({
      grp: bGrp,
      lPivot,
      rPivot,
      cx: -8 + b * 6.5,
      cy: 27 + (b % 3) * 4.5,
      cz: -28 - b * 14,
      rad: 8 + b * 2.5,
      spd: 0.28 + (b % 2) * 0.09,
      phase: b * 1.4,
    });
  }

  const snowMotes = createBokehParticles({
    count: 1200,
    bounds: [90, 32, 110],
    center: [0, 30, 12],
    color: new THREE.Color(0xfff2d4),
    size: 0.20,
    opacity: 0.50,
  });
  scene.add(snowMotes);

  return {
    id: 1,
    audioKey: 'alpine',
    title: '雲海アルプス',
    label: '01 雲海アルプス',
    subtitle: '暁の雲海を貫く雪嶺アルプス・神話の幕開けを告げる大滑空',
    scene,
    fov: 40,
    bloomStrength: 0.16,
    exposure: 0.88,
    gradeTint: new THREE.Vector3(0.98, 1.00, 1.01),
    vignette: 0.38,
    update(t, p, camera, shotMode = 'glide') {
      sky.material.uniforms.uTime.value = t;
      cloudSea.material.uniforms.uTime.value = t;
      cloudSeaUpper.material.uniforms.uTime.value = t * 1.2 + 5.0;
      snowMotes.material.uniforms.uTime.value = t;

      for (const ml of mistLayers) {
        ml.mesh.position.x = ml.baseX + Math.sin(t * 0.10 * ml.speed + ml.phase) * 9.5;
      }

      for (const bd of birds) {
        const ang = t * bd.spd + bd.phase;
        const nx = bd.cx + Math.cos(ang) * bd.rad;
        const nz = bd.cz + Math.sin(ang) * bd.rad * 0.55;
        bd.grp.position.set(nx, bd.cy + Math.sin(t * 0.8 + bd.phase) * 1.2, nz);
        bd.grp.rotation.y = -ang;
        const flap = Math.sin(t * 3.8 + bd.phase) * 0.32 + 0.10;
        bd.lPivot.rotation.z = flap;
        bd.rPivot.rotation.z = -flap;
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'peaks_high') {
        camera.position.set(
          THREE.MathUtils.lerp(10.0, -4.0, ease),
          THREE.MathUtils.lerp(42.5, 37.0, ease),
          THREE.MathUtils.lerp(48.0, 14.0, ease)
        );
        camera.lookAt(0.0, THREE.MathUtils.lerp(33.5, 30.5, ease), -145.0);
        return;
      }

      const camX = THREE.MathUtils.lerp(-14.0, 5.5, ease);
      const camY = THREE.MathUtils.lerp(33.5, 41.0, ease);
      const camZ = THREE.MathUtils.lerp(82.0, 26.0, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-3.0, 2.5, ease),
        THREE.MathUtils.lerp(28.5, 34.0, ease),
        -135.0
      );
    },
  };
}

// =========================================================================
// CUT 04: FOREST WATERFALL & THREE RIDERS (Gorge Cascade + Reflective Ford)
// =========================================================================
export function buildCutForestWaterfall(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x142c28);
  scene.fog = new THREE.FogExp2(fogColor, 0.011);

  const sunDir = new THREE.Vector3(0.48, 0.64, -0.60).normalize();
  const sky = createVolumetricSkyDome({
    sunDir,
    zenithCol: new THREE.Color(0x18485a),
    horizonCol: new THREE.Color(0x74b2a8),
    sunCol: new THREE.Color(0xf6ffd6),
    cloudCol: new THREE.Color(0xeaf8f2),
    cloudShadowCol: new THREE.Color(0x28504c),
    cloudCoverage: 0.40,
    cloudSpeed: 0.012,
    radius: 520,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.72;

  const pbr = getSharedPBR();

  const hemi = new THREE.HemisphereLight(0x6da69a, 0x08120d, 0.28);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xdcead4, 1.85);
  sun.position.copy(sunDir).multiplyScalar(110);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 210;
  sun.shadow.camera.left = -42;
  sun.shadow.camera.right = 42;
  sun.shadow.camera.top = 48;
  sun.shadow.camera.bottom = -34;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const plungeGlow = new THREE.PointLight(0x4eb8b4, 4.5, 26, 1.45);
  plungeGlow.position.set(1.5, 4.2, -16.5);
  scene.add(plungeGlow);

  const riderRimLight = new THREE.PointLight(0xdce8c8, 4.8, 22, 1.45);
  riderRimLight.position.set(4.5, 5.2, -5.5);
  scene.add(riderRimLight);

  const WATER_Y = -0.35;
  const evalGorgeHeight = (x, z) => {
    const channelCenter = Math.sin(z * 0.08) * 2.8;
    const distRiver = Math.abs(x - channelCenter);
    const riverBed = -1.45 + THREE.MathUtils.smoothstep(distRiver, 8.2, 20.5) * 14.5;

    const backWallT = THREE.MathUtils.smoothstep(-z, 17.5, 31.0);
    const upperTierT = THREE.MathUtils.smoothstep(-z, 26.5, 38.0);
    const cliffRock = worldRidge2(x * 0.08 + 2.1, z * 0.08, 4) * 5.2;
    const backWall = backWallT * (14.5 + cliffRock) + upperTierT * 10.5;

    const fordBar = 0.82 * Math.exp(-Math.pow((z + 1.5) / 6.0, 2.0)) * (1.0 - THREE.MathUtils.smoothstep(distRiver, 4.5, 13.0));
    const canyonRim = THREE.MathUtils.smoothstep(distRiver, 16.0, 42.0) * (12.0 + cliffRock * 1.4);
    const micro = (worldFbm2(x * 0.14 + 5.2, z * 0.14, 4) - 0.5) * 1.1;

    return Math.max(riverBed + fordBar, -1.6 + backWall) + canyonRim + micro;
  };

  const gGeo = new THREE.PlaneGeometry(140, 140, 180, 180);
  gGeo.rotateX(-Math.PI * 0.5);
  const gPos = gGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const vx = gPos.getX(i), vz = gPos.getZ(i) - 16;
    gPos.setZ(i, vz);
    gPos.setY(i, evalGorgeHeight(vx, vz));
  }
  gGeo.computeVertexNormals();

  const gorgeMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x102815),
    grassHigh: new THREE.Color(0x315c24),
    rockDark: new THREE.Color(0x192220),
    rockLight: new THREE.Color(0x414f4a),
    snowCol: new THREE.Color(0x527238),
    snowAlt: 999,
    waterAlt: WATER_Y,
    roughness: 0.88,
  });
  const gorgeMesh = new THREE.Mesh(gGeo, gorgeMat);
  gorgeMesh.castShadow = true;
  gorgeMesh.receiveShadow = true;
  scene.add(gorgeMesh);

  const river = new Water(new THREE.PlaneGeometry(50, 68), {
    textureWidth: 384,
    textureHeight: 384,
    waterNormals: pbr.waterNormals,
    sunDirection: sunDir,
    sunColor: 0xeaffd8,
    waterColor: 0x0a3030,
    distortionScale: 1.35,
    fog: true,
  });
  river.rotation.x = -Math.PI * 0.5;
  river.position.set(0, WATER_Y, 4);
  river.material.uniforms.size.value = 5.5;
  scene.add(river);

  // Multi-Tier Cascading GLSL Waterfalls
  const waterfalls = [];
  const wfSpecs = [
    [0.8, 12.2, -23.0, 7.8, 19.0, 0xddfaff, 0.72],
    [-5.8, 11.4, -22.2, 3.2, 17.0, 0xc2f5ff, 0.56],
    [6.6, 11.8, -22.6, 2.8, 17.5, 0xcaf8ff, 0.54],
    [0.6, 3.4, -19.2, 10.2, 7.6, 0xebfdff, 0.64],
  ];
  for (const [wx, wy, wz, ww, wh, col, op] of wfSpecs) {
    const wf = createWaterfallCurtain(ww, wh, new THREE.Color(col), op);
    wf.position.set(wx, wy, wz);
    wf.rotation.x = -0.14;
    scene.add(wf);
    waterfalls.push(wf);
  }

  const spraySprites = [];
  for (let s = 0; s < 10; s++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: pbr.bokehTex,
        color: s % 2 === 0 ? 0xd8fbff : 0x9debe6,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sx = -7.5 + s * 1.75;
    const sy = 1.0 + (s % 3) * 0.95;
    const sz = -18.2 + Math.sin(s * 1.4) * 1.6;
    sp.position.set(sx, sy, sz);
    sp.scale.set(6.5 + (s % 3) * 2.2, 4.2 + (s % 2) * 1.8, 1);
    scene.add(sp);
    spraySprites.push({ sp, baseY: sy, phase: s * 0.9 });
  }

  // Natural Craggy Mossy Boulders (NO brick pattern — uses cliffRock!)
  const wetRockMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x4a5652),
    mossColor: new THREE.Color(0x265420),
    mossStrength: 0.78,
    tileX: 3,
    tileY: 3,
    roughness: 0.72,
    normalStrength: 1.5,
  });
  const rockSpecs = [
    [-6.6, -16.5, 2.8, 1], [7.2, -16.0, 3.1, 2], [0.4, -18.2, 2.5, 3],
    [-10.2, -6.5, 2.2, 4], [10.4, -5.2, 2.4, 5], [-9.4, 5.5, 1.9, 6],
    [9.0, 6.2, 2.1, 7], [-6.8, 11.5, 1.6, 8], [7.8, 12.2, 1.8, 9],
  ];
  for (const [rx, rz, rr, sd] of rockSpecs) {
    const b = createDisplacedBoulder(rr, wetRockMat, sd);
    b.position.set(rx, Math.max(WATER_Y - 0.15, evalGorgeHeight(rx, rz)) + rr * 0.18, rz);
    scene.add(b);
  }

  // Gorge Trees Rooted Deeply into Banks & Upper Cliff Rim (zero floating trunks!)
  const barkMat = cloneTiledPBR(pbr.ancientBark, 3, 5, { roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1a3e1c, roughness: 0.85 });
  const lightFoliageMat = new THREE.MeshStandardMaterial({ color: 0x2d5a24, roughness: 0.83 });

  const treeSpecs = [
    [-11.5, 14.5, 1.35], [11.6, 13.5, 1.4],
    [-14.5, 3.5, 1.25], [14.2, 3.0, 1.3],
    [-15.8, -9.0, 1.35], [15.5, -10.0, 1.4],
    [-13.0, -25.5, 1.4], [13.5, -25.0, 1.45],
    [-8.5, -32.0, 1.35], [8.8, -32.5, 1.35], [0.2, -34.0, 1.4],
  ];
  treeSpecs.forEach(([tx, tz, sc], idx) => {
    const ty = evalGorgeHeight(tx, tz) - 3.2; // Rooted cleanly inside sloping gorge cliff!
    const th = 20.0 * sc;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * sc, 0.92 * sc, th, 12), barkMat);
    trunk.position.set(tx, ty + th * 0.5, tz);
    trunk.rotation.z = (sHash(idx) - 0.5) * 0.08;
    trunk.castShadow = true;
    scene.add(trunk);

    for (let c = 0; c < 3; c++) {
      const crown = createDisplacedBoulder((3.2 - c * 0.55) * sc, c === 2 ? lightFoliageMat : foliageMat, idx * 5 + c);
      crown.position.set(tx + (c - 1) * 0.8, ty + th * (0.72 + c * 0.13), tz);
      scene.add(crown);
    }
  });

  // Hanging moss vines draping across upper foreground edges
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x1b3818, roughness: 0.9 });
  for (let v = 0; v < 6; v++) {
    const side = v < 3 ? -1 : 1;
    const vx = side * (6.8 + (v % 3) * 1.4);
    const vz = 12.0 + (v % 2) * 1.8;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(vx, 10.2, vz),
      new THREE.Vector3(vx - side * 0.4, 7.8, vz - 0.3),
      new THREE.Vector3(vx - side * 0.2, 5.8 + (v % 3) * 0.5, vz + 0.2),
    ]);
    const vine = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.052, 6, false), vineMat);
    scene.add(vine);
  }

  // --- HERO SUBJECT: 3 Sculpted Mounted Riders Wading Across Mid-Ford (Cleanly Above Subtitles!) ---
  const riders = [];
  const rippleRings = [];
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xbcf8ff,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const riderSpecs = [
    { startX: -3.4, endX: 2.0, z: -3.2, yaw: -0.18, sc: 0.96, horseCol: 0x382216, cloakCol: 0x163822, phase: 0.0 },
    { startX: -6.4, endX: -1.2, z: -5.2, yaw: -0.22, sc: 0.90, horseCol: 0x1a1716, cloakCol: 0x1d2634, phase: 2.1 },
    { startX: -5.4, endX: -0.4, z: -1.0, yaw: -0.14, sc: 0.88, horseCol: 0x4e4844, cloakCol: 0x28211b, phase: 4.0 },
  ];
  for (const cfg of riderSpecs) {
    const rider = createMountedRider({
      scale: cfg.sc,
      horseColor: cfg.horseCol,
      cloakColor: cfg.cloakCol,
      phase: cfg.phase,
    });
    rider.position.set(cfg.startX, WATER_Y - 0.14, cfg.z);
    rider.rotation.y = cfg.yaw;
    scene.add(rider);
    riders.push({ mesh: rider, cfg });

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.60, 1.25, 24), rippleMat.clone());
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(cfg.startX, WATER_Y + 0.03, cfg.z);
    scene.add(ring);
    rippleRings.push({ ring, phase: cfg.phase });
  }

  // 2 Diagonal Canyon Volumetric God-Rays
  const godRays = [];
  for (const [gx, gy, gz, tr, br, h, op] of [
    [0.5, 13.5, -3.5, 2.2, 7.8, 32, 0.22],
    [3.5, 14.5, -14.5, 2.6, 9.2, 34, 0.19],
  ]) {
    const ray = createVolumetricGodRay({
      topRadius: tr,
      bottomRadius: br,
      height: h,
      color: new THREE.Color(0xcff8da),
      opacity: op,
    });
    ray.position.set(gx + sunDir.x * 4.5, gy, gz + sunDir.z * 4.5);
    ray.rotation.z = sunDir.x * 0.40;
    ray.rotation.x = -sunDir.z * 0.34;
    scene.add(ray);
    godRays.push(ray);
  }

  // 16,000 Deep Emerald Riverside Ferns (blended naturally into mossy banks)
  const ferns = createWindGrassField({
    count: 16000,
    areaX: 40,
    areaZ: 34,
    centerX: 0,
    centerZ: 4,
    heightFn: evalGorgeHeight,
    allowFn: (x, y) => y > WATER_Y + 0.35 && y < 6.8,
    bladeWidth: 0.088,
    bladeHeight: 0.64,
    baseCol: new THREE.Color(0x0c2212),
    tipCol: new THREE.Color(0x3e7430),
    sunDir,
    sunCol: new THREE.Color(0xd2f5bc),
  });
  ferns.material.uniforms.uFogColor.value.copy(fogColor);
  ferns.material.uniforms.uFogDensity.value = 0.011;
  scene.add(ferns);

  const mistMotes = createBokehParticles({
    count: 1200,
    bounds: [28, 16, 36],
    center: [0, 5.5, -6],
    color: new THREE.Color(0xd2fbff),
    size: 0.20,
    opacity: 0.58,
  });
  scene.add(mistMotes);

  const origRiverBefore = river.onBeforeRender;
  river.onBeforeRender = function (r, s, c, g, m, grp) {
    ferns.visible = false;
    mistMotes.visible = false;
    origRiverBefore.call(this, r, s, c, g, m, grp);
    ferns.visible = true;
    mistMotes.visible = true;
  };

  return {
    id: 4,
    audioKey: 'waterfall',
    title: '森の滝と渓谷の騎影',
    label: '04 森の滝と渓谷の騎影',
    subtitle: '緑深き渓谷の多段瀑布・水鏡の浅瀬を駆ける三騎のシルエット',
    scene,
    fov: 38,
    bloomStrength: 0.18,
    exposure: 0.82,
    gradeTint: new THREE.Vector3(0.93, 1.01, 1.01),
    vignette: 0.44,
    update(t, p, camera, shotMode = 'wide') {
      sky.material.uniforms.uTime.value = t;
      river.material.uniforms.time.value = t * 0.62;
      ferns.material.uniforms.uTime.value = t;
      mistMotes.material.uniforms.uTime.value = t;
      for (const wf of waterfalls) wf.material.uniforms.uTime.value = t;
      for (const ray of godRays) ray.material.uniforms.uTime.value = t;

      for (const sp of spraySprites) {
        sp.sp.position.y = sp.baseY + Math.sin(t * 1.4 + sp.phase) * 0.32;
      }

      riders.forEach(({ mesh, cfg }, idx) => {
        const rx = THREE.MathUtils.lerp(cfg.startX, cfg.endX, p);
        const rz = cfg.z + Math.sin(p * Math.PI) * 0.45;
        const stride = t * 4.4 + cfg.phase;
        mesh.position.set(rx, WATER_Y - 0.14 + Math.abs(Math.sin(stride)) * 0.07, rz);

        const ud = mesh.userData;
        ud.bodyGrp.rotation.z = Math.sin(stride) * 0.035;
        ud.neckGrp.rotation.z = Math.sin(stride - 0.6) * 0.07;
        ud.tail.rotation.z = Math.sin(t * 3.8 + cfg.phase) * 0.12;
        ud.cape.rotation.z = -0.58 + Math.sin(t * 4.6 + cfg.phase) * 0.09;
        for (const leg of ud.legs) {
          const a = Math.sin(stride + leg.phase);
          leg.hip.rotation.z = a * 0.42;
          leg.knee.rotation.z = Math.max(0, -a) * 0.56;
        }

        const rr = rippleRings[idx];
        const pulse = (t * 0.9 + rr.phase) % 1.0;
        rr.ring.position.set(rx, WATER_Y + 0.03, rz);
        rr.ring.scale.setScalar(0.65 + pulse * 1.30);
        rr.ring.material.opacity = (1.0 - pulse) * 0.40;
      });

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'riders_ford') {
        // Closer low river tracking shot across the splashing silhouettes
        camera.position.set(
          THREE.MathUtils.lerp(-3.2, 2.6, ease),
          THREE.MathUtils.lerp(2.1, 2.5, ease),
          THREE.MathUtils.lerp(11.4, 8.8, ease)
        );
        camera.lookAt(THREE.MathUtils.lerp(-0.4, 2.2, ease), 2.1, -4.0);
        return;
      }

      // Elevated cinematic river overlook framing riders + mirror reflection cleanly above subtitles
      const camX = THREE.MathUtils.lerp(-7.6, -1.2, ease);
      const camY = THREE.MathUtils.lerp(3.4, 4.0, ease);
      const camZ = THREE.MathUtils.lerp(18.5, 14.5, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-1.4, 1.2, ease),
        THREE.MathUtils.lerp(2.7, 3.6, ease),
        THREE.MathUtils.lerp(-7.5, -12.0, ease)
      );
    },
  };
}

// =========================================================================
// CUT 05: BLOOD MOON OVER GOTHIC SPIRES (Textured Crimson Moon + Royal Balcony)
// =========================================================================
export function buildCutBloodMoon(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x20070a);
  scene.fog = new THREE.FogExp2(fogColor, 0.0082);

  const moonDir = new THREE.Vector3(0.03, 0.34, -0.94).normalize();
  const sky = createVolumetricSkyDome({
    sunDir: moonDir,
    zenithCol: new THREE.Color(0x070206),
    horizonCol: new THREE.Color(0x3c0a0f),
    sunCol: new THREE.Color(0xff2c1e),
    cloudCol: new THREE.Color(0x6c1418),
    cloudShadowCol: new THREE.Color(0x100306),
    cloudCoverage: 0.62,
    cloudSpeed: 0.020,
    radius: 750,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.45;

  const pbr = getSharedPBR();

  const hemi = new THREE.HemisphereLight(0x4a1016, 0x040205, 0.14);
  scene.add(hemi);

  const moonLight = new THREE.DirectionalLight(0xd8281c, 1.65);
  moonLight.position.copy(moonDir).multiplyScalar(180);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 15;
  moonLight.shadow.camera.far = 320;
  moonLight.shadow.camera.left = -45;
  moonLight.shadow.camera.right = 45;
  moonLight.shadow.camera.top = 55;
  moonLight.shadow.camera.bottom = -25;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  // Colossal Textured 3D Blood Moon Sphere with Lunar Maria & Swirling Ash Clouds
  const bloodMoonMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      void main() {
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      uniform float uTime;

      float hash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.2);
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
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.04 + vec2(4.1, 2.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 suv = vLocalPos.xy * 2.2 + vec2(vLocalPos.z * 0.45);
        float maria = fbm(suv * 1.45);
        float craters = fbm(suv * 4.8);
        float surface = smoothstep(0.28, 0.78, maria * 0.72 + craters * 0.28);

        vec3 darkSea = vec3(0.30, 0.03, 0.04);
        vec3 crimson = vec3(1.15, 0.16, 0.09);
        vec3 coreGold = vec3(1.55, 0.52, 0.20);

        vec3 col = mix(darkSea, crimson, surface);
        col = mix(col, coreGold, smoothstep(0.62, 0.92, surface) * 0.55);

        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float limb = pow(1.0 - ndv, 2.2);
        col += vec3(1.4, 0.22, 0.08) * limb * 0.75;

        float cloudWisp = fbm(vec2(vLocalPos.x * 2.8 - uTime * 0.045, vLocalPos.y * 3.6 + 1.2));
        float cloudBand = smoothstep(0.46, 0.78, cloudWisp) * smoothstep(0.42, -0.55, vLocalPos.y);
        col = mix(col, vec3(0.14, 0.02, 0.03), cloudBand * 0.78);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    fog: false,
  });

  const bloodMoon = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 36), bloodMoonMat);
  bloodMoon.position.set(1.2, 43.0, -172.0);
  scene.add(bloodMoon);

  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: pbr.bokehTex,
      color: 0xe61c14,
      transparent: true,
      opacity: 0.70,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonHalo.scale.set(150, 150, 1);
  moonHalo.position.set(1.2, 43.0, -178.0);
  scene.add(moonHalo);

  // Matte Gothic Castle Stone & Slate Materials (no noisy glossy brick specular dots!)
  const darkCastleStone = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x3a3942),
    mossColor: new THREE.Color(0x22191e),
    mossStrength: 0.16,
    aoHeight: 4.0,
    aoBaseY: -2.0,
    tileX: 5,
    tileY: 5,
    roughness: 0.92,
    metalness: 0.02,
  });
  darkCastleStone.normalScale.set(0.65, 0.65);

  const slateMat = cloneTiledPBR(pbr.cliffRock, 3, 4, {
    color: new THREE.Color(0x191a22),
    roughness: 0.86,
    metalness: 0.08,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1d1c22,
    roughness: 0.48,
    metalness: 0.85,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe8bc5c,
    roughness: 0.28,
    metalness: 0.88,
  });

  // Foreground Royal Stone Balcony & Balustrade
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(22, 2.4, 14), darkCastleStone);
  terrace.position.set(0, -1.2, 8.8);
  terrace.receiveShadow = true;
  scene.add(terrace);

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(22, 0.24, 0.56), darkCastleStone);
  railTop.position.set(0, 1.18, 2.4);
  railTop.castShadow = true;
  railTop.receiveShadow = true;
  scene.add(railTop);

  const railBase = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 0.62), darkCastleStone);
  railBase.position.set(0, 0.14, 2.4);
  scene.add(railBase);

  for (let bx = -9.6; bx <= 9.6; bx += 1.2) {
    const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.90, 16), darkCastleStone);
    baluster.position.set(bx, 0.66, 2.4);
    baluster.castShadow = true;
    scene.add(baluster);
  }

  // Twin Flanking Balcony Braziers
  const torchFlames = [];
  const torchLights = [];
  for (const side of [-4.9, 4.9]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.1), darkCastleStone);
    pier.position.set(side, 1.1, 2.4);
    pier.castShadow = true;
    scene.add(pier);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.28, 0.48, 16), ironMat);
    bowl.position.set(side, 2.52, 2.4);
    scene.add(bowl);

    const flame = createFireFlames(1.05, 1.75, side * 1.7);
    flame.position.set(side, 2.68, 2.4);
    scene.add(flame);
    torchFlames.push(flame);

    const tl = new THREE.PointLight(0xe0601c, 4.8, 16, 1.55);
    tl.position.set(side, 3.6, 3.3);
    scene.add(tl);
    torchLights.push({ light: tl, seed: side });
  }

  // Two Sculpted 3D Royal Figures Standing Prominently at Balcony Edge
  const princessMat = new THREE.MeshStandardMaterial({ color: 0x3b4868, roughness: 0.72, metalness: 0.10 });
  const princessHairMat = new THREE.MeshStandardMaterial({ color: 0xd0a858, roughness: 0.55 });
  const knightMat = new THREE.MeshStandardMaterial({ color: 0x1d303c, roughness: 0.76, metalness: 0.12 });

  const princess = new THREE.Group();
  princess.position.set(-1.15, 0.0, 3.15);
  princess.scale.setScalar(1.08);
  const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.48, 1.38, 20), princessMat);
  gown.position.y = 0.69;
  gown.castShadow = true;
  const pTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.46, 16), princessMat);
  pTorso.position.y = 1.48;
  const pMantle = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 16, 1, true), goldAccentMat);
  pMantle.position.set(0, 1.44, 0.04);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), princessHairMat);
  pHead.position.set(0, 1.84, 0);
  const pHairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.46, 12), princessHairMat);
  pHairBack.position.set(0, 1.62, 0.09);
  pHairBack.rotation.x = 0.14;
  const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.015, 8, 20), goldAccentMat);
  circlet.rotation.x = Math.PI * 0.5;
  circlet.position.set(0, 1.89, 0);
  princess.add(gown, pTorso, pMantle, pHead, pHairBack, circlet);
  scene.add(princess);

  const knight = new THREE.Group();
  knight.position.set(0.95, 0.0, 3.25);
  knight.scale.setScalar(1.08);
  const kLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.05, 16), knightMat);
  kLegs.position.y = 0.52;
  kLegs.castShadow = true;
  const kTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.68, 16), knightMat);
  kTorso.position.y = 1.34;
  kTorso.castShadow = true;
  const kShoulders = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), knightMat);
  kShoulders.scale.set(1.25, 0.60, 0.85);
  kShoulders.position.y = 1.62;
  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), new THREE.MeshStandardMaterial({ color: 0x947a4e, roughness: 0.65 }));
  kHead.position.y = 1.88;
  const kCape = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.38, 4, 12), knightMat);
  kCape.position.set(0, 1.02, 0.22);
  kCape.rotation.x = 0.14;
  kCape.material.side = THREE.DoubleSide;
  const kScabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 1.15, 8), ironMat);
  kScabbard.position.set(0.06, 1.28, 0.26);
  kScabbard.rotation.z = -0.45;
  const kCross = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), goldAccentMat);
  kCross.position.set(0.29, 1.74, 0.26);
  kCross.rotation.z = -0.45;
  knight.add(kLegs, kTorso, kShoulders, kHead, kCape, kScabbard, kCross);
  scene.add(knight);

  // Backlit Gothic Castle Curtain Wall with Authentic Crenellated Battlement Merlons + Spires
  const addSilhouetteSpire = (sx, sy, sz, radius, height, roofH) => {
    const grp = new THREE.Group();
    grp.position.set(sx, sy, sz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius, height, 18), darkCastleStone);
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.14, radius * 0.96, 0.9, 18), darkCastleStone);
    crown.position.y = height;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.16, roofH, 18), slateMat);
    spire.position.y = height + 0.4 + roofH * 0.5;
    spire.castShadow = true;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, roofH * 0.35, 8), ironMat);
    needle.position.y = height + roofH + roofH * 0.16;
    grp.add(shaft, crown, spire, needle);
    scene.add(grp);
  };

  const curtainWall = new THREE.Mesh(new THREE.BoxGeometry(92, 16, 6), darkCastleStone);
  curtainWall.position.set(0, -5.8, -36);
  scene.add(curtainWall);

  // Crenellated Gothic battlement merlons breaking up the horizon wall line
  for (let mx = -38; mx <= 38; mx += 3.2) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.7, 1.6), darkCastleStone);
    merlon.position.set(mx, 2.9, -34.2);
    scene.add(merlon);
  }

  addSilhouetteSpire(-17.5, -8, -29, 3.0, 21.0, 14.5);
  addSilhouetteSpire(18.0, -8, -31, 3.1, 22.0, 15.0);
  addSilhouetteSpire(-26.0, -10, -48, 3.8, 28.0, 18.0);
  addSilhouetteSpire(26.5, -10, -50, 3.7, 27.0, 17.5);
  addSilhouetteSpire(-9.6, -12, -58, 2.6, 20.5, 13.5);
  addSilhouetteSpire(10.2, -12, -60, 2.5, 19.5, 13.0);
  addSilhouetteSpire(-36.0, -14, -76, 4.4, 34.0, 22.0);
  addSilhouetteSpire(37.0, -14, -78, 4.4, 33.0, 21.5);
  addSilhouetteSpire(-18.5, -14, -84, 3.4, 29.0, 19.0);
  addSilhouetteSpire(19.8, -14, -86, 3.4, 28.5, 18.5);

  const miasmaRibbons = [];
  for (let m = 0; m < 6; m++) {
    const rb = createMistPlane(65 + m * 14, 18, 0x9e1818, 0.24);
    rb.position.set(-22 + m * 10, 4.0 + (m % 3) * 3.5, -24 - m * 11);
    scene.add(rb);
    miasmaRibbons.push({ mesh: rb, baseX: rb.position.x, spd: 0.4 + (m % 3) * 0.25, ph: m * 1.3 });
  }

  const embers = createBokehParticles({
    count: 2200,
    bounds: [46, 32, 60],
    center: [0, 10, -14],
    color: new THREE.Color(0xff4220),
    size: 0.22,
    opacity: 0.76,
  });
  scene.add(embers);

  return {
    id: 5,
    audioKey: 'bloodmoon',
    title: 'ブラッドムーンと紅蓮の城',
    label: '05 ブラッドムーンと紅蓮の城',
    subtitle: '紅き凶月を仰ぐ王城の尖塔群・バルコニーに佇む二人の影と厄災の火の粉',
    scene,
    fov: 40,
    bloomStrength: 0.26,
    exposure: 0.78,
    gradeTint: new THREE.Vector3(1.03, 0.88, 0.88),
    vignette: 0.54,
    update(t, p, camera, shotMode = 'balcony') {
      sky.material.uniforms.uTime.value = t;
      bloodMoonMat.uniforms.uTime.value = t;
      embers.material.uniforms.uTime.value = t;

      for (const f of torchFlames) f.userData.mat.uniforms.uTime.value = t;
      for (const tl of torchLights) {
        tl.light.intensity = 13.5 + Math.sin(t * 11.0 + tl.seed) * 2.4 + Math.sin(t * 19.3 + tl.seed * 2) * 1.4;
      }
      for (const mr of miasmaRibbons) {
        mr.mesh.position.x = mr.baseX + Math.sin(t * 0.14 * mr.spd + mr.ph) * 7.5;
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'moon_rise') {
        camera.position.set(
          THREE.MathUtils.lerp(-2.2, 1.2, ease),
          THREE.MathUtils.lerp(3.6, 5.2, ease),
          THREE.MathUtils.lerp(9.2, 5.0, ease)
        );
        camera.lookAt(0.4, THREE.MathUtils.lerp(11.0, 14.2, ease), -52.0);
        return;
      }

      // Framed slightly further back & balanced pitch so BOTH royal figures AND colossal Blood Moon read cleanly!
      const camX = THREE.MathUtils.lerp(0.60, -0.30, ease);
      const camY = THREE.MathUtils.lerp(2.45, 2.85, ease);
      const camZ = THREE.MathUtils.lerp(13.2, 8.8, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(0.2, 0.6, ease),
        THREE.MathUtils.lerp(6.8, 9.2, ease),
        -52.0
      );
    },
  };
}

// =========================================================================
// CUT 06: RUINED CASTLE, SCULPTED GODDESS STATUE & CALAMITY FIRE
// =========================================================================
export function buildCutRuinedCastle(renderer) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x13131b);
  scene.fog = new THREE.FogExp2(fogColor, 0.019);

  // Cool blue-indigo twilight moonlight vs. blazing orange Calamity firelight
  const moonDir = new THREE.Vector3(-0.52, 0.68, -0.51).normalize();
  const sky = createVolumetricSkyDome({
    sunDir: moonDir,
    zenithCol: new THREE.Color(0x070d1e),
    horizonCol: new THREE.Color(0x2e1e20),
    sunCol: new THREE.Color(0x90b4ec),
    cloudCol: new THREE.Color(0x322a34),
    cloudShadowCol: new THREE.Color(0x090b14),
    cloudCoverage: 0.66,
    cloudSpeed: 0.018,
    radius: 520,
  });
  scene.add(sky);
  scene.environment = bakeSkyEnvironment(renderer, sky);
  scene.environmentIntensity = 0.48;

  const pbr = getSharedPBR();

  // Strong cool moonlight ambient + directional key for authentic blue-vs-orange cinema split
  const hemi = new THREE.HemisphereLight(0x425b86, 0x0d0705, 0.20);
  scene.add(hemi);

  const twilightKey = new THREE.DirectionalLight(0x7a9cd2, 1.35);
  twilightKey.position.copy(moonDir).multiplyScalar(110);
  twilightKey.castShadow = true;
  twilightKey.shadow.mapSize.set(2048, 2048);
  twilightKey.shadow.camera.near = 10;
  twilightKey.shadow.camera.far = 210;
  twilightKey.shadow.camera.left = -36;
  twilightKey.shadow.camera.right = 36;
  twilightKey.shadow.camera.top = 36;
  twilightKey.shadow.camera.bottom = -36;
  twilightKey.shadow.bias = -0.0005;
  scene.add(twilightKey);

  // Scorched Rubble Ground
  const gGeo = new THREE.PlaneGeometry(130, 130, 120, 120);
  gGeo.rotateX(-Math.PI * 0.5);
  const gPos = gGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const vx = gPos.getX(i), vz = gPos.getZ(i) - 10;
    gPos.setZ(i, vz);
    const courtyard = Math.hypot(vx / 14, (vz + 4) / 16);
    const flat = THREE.MathUtils.smoothstep(courtyard, 0.7, 1.4);
    const rubble = worldRidge2(vx * 0.09 + 3.1, vz * 0.09, 4) * 3.8;
    const micro = (worldFbm2(vx * 0.25, vz * 0.25, 3) - 0.5) * 0.35;
    gPos.setY(i, flat * rubble + micro);
  }
  gGeo.computeVertexNormals();

  const ashGroundMat = createProceduralTerrainMaterial({
    grassLow: new THREE.Color(0x161618),
    grassHigh: new THREE.Color(0x282422),
    rockDark: new THREE.Color(0x181a20),
    rockLight: new THREE.Color(0x3a3b40),
    snowCol: new THREE.Color(0x4a4c52),
    snowAlt: 999,
    waterAlt: -50,
    roughness: 0.94,
  });
  const ground = new THREE.Mesh(gGeo, ashGroundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // Dedicated Material Separation:
  // 1) Ashlar Masonry ONLY for ruined cathedral walls & flagstones
  const ruinMasonryMat = createWeatheredStoneMaterial({
    baseColor: new THREE.Color(0x6e7278),
    mossColor: new THREE.Color(0x263424),
    mossStrength: 0.36,
    aoHeight: 2.8,
    aoBaseY: 0.0,
    tileX: 4,
    tileY: 4,
    roughness: 0.88,
  });
  // 2) Smooth Weathered Carved Limestone (NO brick lines!) for the Hylia Goddess Statue & pedestals
  const statueLimestoneMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x9a9c9e),
    mossColor: new THREE.Color(0x304828),
    mossStrength: 0.34,
    tileX: 2,
    tileY: 2,
    roughness: 0.78,
    normalStrength: 0.62,
  });
  // 3) Smooth Fluted Column Stone & Natural Rubble Rock (NO brick pattern!)
  const columnStoneMat = createNaturalCarvedRockMaterial({
    baseColor: new THREE.Color(0x787c82),
    mossColor: new THREE.Color(0x283a24),
    mossStrength: 0.38,
    tileX: 3,
    tileY: 4,
    roughness: 0.84,
    normalStrength: 0.85,
  });
  const charredWoodMat = cloneTiledPBR(pbr.ancientBark, 3, 2, {
    color: new THREE.Color(0x2a1f1c),
    roughness: 0.92,
  });

  // Cracked courtyard stone dais tiles
  const plazaSlab = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.36, 24), ruinMasonryMat);
  plazaSlab.position.set(0, 0.08, -7.5);
  plazaSlab.receiveShadow = true;
  scene.add(plazaSlab);

  // --- HERO CENTERPIECE: Sculpted Weathered Limestone Hylia Goddess Statue ---
  const statueGrp = new THREE.Group();
  statueGrp.position.set(0.3, 0.22, -9.8);

  const pedStep1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 3.8), columnStoneMat);
  pedStep1.position.y = 0.24;
  pedStep1.castShadow = true;
  pedStep1.receiveShadow = true;
  const pedStep2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.82, 2.6), statueLimestoneMat);
  pedStep2.position.y = 0.88;
  pedStep2.castShadow = true;
  pedStep2.receiveShadow = true;
  const pedMolding = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.14, 2.85), statueLimestoneMat);
  pedMolding.position.y = 1.32;
  statueGrp.add(pedStep1, pedStep2, pedMolding);

  // Sculpted Fluted Stone Robe (12 carved drapery pleats around tapered core)
  const robeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.96, 2.55, 24), statueLimestoneMat);
  robeCore.position.y = 2.66;
  robeCore.castShadow = true;
  robeCore.receiveShadow = true;
  statueGrp.add(robeCore);

  for (let fl = 0; fl < 10; fl++) {
    const fa = (fl / 10) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 2.48, 10), statueLimestoneMat);
    pleat.position.set(Math.sin(fa) * 0.66, 2.62, Math.cos(fa) * 0.66);
    pleat.rotation.z = -Math.sin(fa) * 0.14;
    pleat.rotation.x = Math.cos(fa) * 0.14;
    statueGrp.add(pleat);
  }

  // Upper Draped Shawl, Clasped Praying Hands & Bowed Hooded Head
  const robeUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.15, 24), statueLimestoneMat);
  robeUpper.position.y = 4.35;
  robeUpper.castShadow = true;
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), statueLimestoneMat);
  shoulders.scale.set(1.20, 0.68, 0.82);
  shoulders.position.y = 4.86;
  const forearmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.56, 8, 12), statueLimestoneMat);
  forearmL.position.set(-0.28, 4.44, 0.32);
  forearmL.rotation.set(0.55, 0.25, -0.58);
  const forearmR = forearmL.clone();
  forearmR.position.x = 0.28;
  forearmR.rotation.set(0.55, -0.25, 0.58);
  const hands = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), statueLimestoneMat);
  hands.scale.set(0.85, 1.25, 0.80);
  hands.position.set(0, 4.42, 0.56);

  // Sculpted Hood & Bowed Serene Face (rounded cowl arch, not a sharp wizard cone)
  const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), statueLimestoneMat);
  hoodBack.scale.set(0.95, 1.18, 1.05);
  hoodBack.position.set(0, 5.38, -0.04);
  const hoodBrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 10, 24, Math.PI * 1.15), statueLimestoneMat);
  hoodBrim.position.set(0, 5.34, 0.22);
  hoodBrim.rotation.z = -Math.PI * 0.075;
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), statueLimestoneMat);
  face.scale.set(0.88, 1.08, 0.92);
  face.position.set(0, 5.30, 0.16);
  statueGrp.add(robeUpper, shoulders, forearmL, forearmR, hands, hoodBack, hoodBrim, face);

  // Iconic Multi-Tiered Layered Feathered Hylia Stone Wings (3 graceful sculpted plumes per side!)
  const makeWingFeather = (side, len, width, yOff, zOff, tiltZ) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(len * 0.45 * side, width * 0.72, len * side, width * 0.22);
    s.quadraticCurveTo(len * 0.85 * side, -width * 0.28, len * 0.35 * side, -width * 0.45);
    s.lineTo(0, -width * 0.25);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    g.translate(0, 0, -0.07);
    const m = new THREE.Mesh(g, statueLimestoneMat);
    m.position.set(0.22 * side, yOff, zOff);
    m.rotation.set(0.08, -side * 0.24, tiltZ * side);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  for (const side of [-1, 1]) {
    statueGrp.add(
      makeWingFeather(side, 2.35, 0.88, 4.95, -0.28, 0.44),  // Upper soaring pinion
      makeWingFeather(side, 1.95, 0.76, 4.48, -0.34, 0.08),  // Mid layered feather
      makeWingFeather(side, 1.48, 0.64, 3.98, -0.38, -0.36)  // Lower sweeping plume
    );
  }
  scene.add(statueGrp);

  // --- Shattered Gothic Stone Arches, Crumbling Columns & Ruined Cathedral Apse ---
  const archSpecs = [
    [-6.0, -1.5, 0.72, 1],
    [6.4, -2.0, 0.58, -1],
    [-7.6, -12.5, 0.85, 1],
    [8.0, -12.8, 0.68, -1],
  ];
  for (const [ax, az, arcFrac, side] of archSpecs) {
    const colH = 6.2 + (side > 0 ? 1.4 : 0.4);
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.78, colH, 24), columnStoneMat);
    pier.position.set(ax, colH * 0.5, az);
    pier.castShadow = true;
    pier.receiveShadow = true;
    scene.add(pier);

    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.64, 0.42, 24), columnStoneMat);
    capital.position.set(ax, colH - 0.15, az);
    scene.add(capital);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 1.85), ruinMasonryMat);
    plinth.position.set(ax, 0.35, az);
    scene.add(plinth);

    const brokenArch = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.44, 10, 28, Math.PI * 0.52 * arcFrac),
      columnStoneMat
    );
    brokenArch.position.set(ax + side * 6.0, colH - 0.1, az);
    brokenArch.rotation.z = side > 0 ? Math.PI * 0.52 : Math.PI * 0.48 - Math.PI * 0.52 * arcFrac;
    brokenArch.castShadow = true;
    scene.add(brokenArch);
  }

  // Ruined Gothic Cathedral Apse Buttresses & Pointed Window Silhouettes (replaces flat box walls!)
  const ruinButtresses = [
    [-11.8, -19.5, 10.5, 2.2], [-7.4, -20.5, 12.2, 2.0], [-3.2, -21.2, 6.2, 1.8],
    [3.8, -21.2, 7.4, 1.8], [8.0, -20.5, 11.4, 2.0], [12.2, -19.5, 9.2, 2.2],
  ];
  for (const [bx, bz, bh, bw] of ruinButtresses) {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 1.8), ruinMasonryMat);
    buttress.position.set(bx, bh * 0.5, bz);
    buttress.castShadow = true;
    scene.add(buttress);
  }
  // Pointed lancet window arch spanning between the left & right ruined apse piers
  for (const [wx, wy, wz] of [[-9.6, 6.8, -20.0], [10.1, 6.2, -20.0]]) {
    const winArch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.38, 8, 22, Math.PI), columnStoneMat);
    winArch.position.set(wx, wy, wz);
    scene.add(winArch);
  }

  // Fallen Smooth Column Drums, Natural Rock Rubble & Charred Timbers
  for (const [cx, cy, cz, rx, ry, rz, len] of [
    [-3.6, 0.58, 1.8, 0.08, 0.62, Math.PI * 0.49, 3.6],
    [4.6, 0.55, -5.2, -0.06, -0.45, Math.PI * 0.48, 4.1],
    [-4.8, 0.55, -14.2, 0.12, 0.9, Math.PI * 0.5, 3.2],
  ]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.60, len, 22), columnStoneMat);
    drum.position.set(cx, cy, cz);
    drum.rotation.set(rx, ry, rz);
    drum.castShadow = true;
    drum.receiveShadow = true;
    scene.add(drum);
  }

  for (const [bx, bz, br, sd] of [
    [-2.5, 4.2, 1.05, 21], [3.9, 2.8, 1.25, 22], [-5.2, -6.5, 1.45, 23],
    [5.6, -8.2, 1.35, 24], [-1.8, -14.8, 1.55, 25], [3.2, -15.5, 1.6, 26],
  ]) {
    const r = createDisplacedBoulder(br, columnStoneMat, sd);
    r.position.set(bx, br * 0.22, bz);
    scene.add(r);
  }

  for (const [tx, tz, ry] of [[-2.6, 2.6, 0.4], [3.2, -3.6, -0.7], [-3.8, -7.8, 0.9]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 3.2), charredWoodMat);
    beam.position.set(tx, 0.34, tz);
    beam.rotation.set(0.14, ry, 0.08);
    scene.add(beam);
  }

  // Blazing GLSL Fire Clusters, Dynamic Fire PointLights & Dark Smoke Plumes
  const fires = [];
  const fireSpecs = [
    [-2.6, 0.15, 2.6, 2.1, 2.9, 1.1],
    [3.5, 0.15, -3.6, 2.3, 3.3, 2.3],
    [-4.0, 0.15, -7.8, 2.1, 3.0, 3.7],
    [5.8, 0.15, -13.0, 2.8, 3.9, 4.9],
    [-6.2, 0.15, -15.5, 2.6, 3.8, 6.1],
    [0.8, 0.15, -17.5, 3.2, 4.3, 7.4],
  ];
  for (const [fx, fy, fz, fw, fh, sd] of fireSpecs) {
    const f = createFireFlames(fw, fh, sd);
    f.position.set(fx, fy, fz);
    scene.add(f);
    fires.push(f);
  }

  const fireLights = [];
  for (const [lx, ly, lz, col, baseInt, dist, sd] of [
    [2.9, 2.8, -4.4, 0xff6a1a, 24.0, 24, 1.2],
    [-2.7, 2.0, 2.3, 0xff5414, 16.0, 18, 3.4],
    [-3.9, 2.4, -8.5, 0xff7e26, 18.0, 22, 5.1],
  ]) {
    const pl = new THREE.PointLight(col, baseInt, dist, 1.35);
    pl.position.set(lx, ly, lz);
    scene.add(pl);
    fireLights.push({ light: pl, baseInt, seed: sd });
  }

  // Cool moonlight rim accent illuminating upper Goddess Statue head & feathered wings
  const statueMoonRim = new THREE.PointLight(0x7098dc, 5.2, 18, 1.45);
  statueMoonRim.position.set(-2.6, 7.8, -8.2);
  scene.add(statueMoonRim);

  const smokePlumes = [];
  for (const [sx, sy, sz, sw, sh, sd] of [
    [3.6, 1.2, -3.8, 6.5, 16.0, 0.8],
    [-4.2, 1.2, -8.0, 7.2, 18.0, 2.1],
    [5.8, 1.5, -13.5, 9.0, 22.0, 3.5],
    [-6.0, 1.5, -16.0, 9.5, 22.0, 4.8],
    [0.6, 1.8, -18.5, 11.0, 24.0, 6.2],
  ]) {
    const sm = createSmokePlume(sw, sh, sd);
    sm.position.set(sx, sy, sz);
    scene.add(sm);
    smokePlumes.push(sm);
  }

  const embers = createBokehParticles({
    count: 2400,
    bounds: [32, 20, 36],
    center: [0, 7, -6],
    color: new THREE.Color(0xff7e28),
    size: 0.21,
    opacity: 0.80,
  });
  scene.add(embers);

  return {
    id: 6,
    audioKey: 'ruins',
    title: '厄災の炎と朽ちた廃墟',
    label: '06 厄災の炎と朽ちた廃墟',
    subtitle: '崩落したゴシックの石柱と女神像・夜空へ立ち昇る厄災の炎と黒煙',
    scene,
    fov: 38,
    bloomStrength: 0.22,
    exposure: 0.80,
    gradeTint: new THREE.Vector3(0.99, 0.96, 0.96),
    vignette: 0.50,
    update(t, p, camera, shotMode = 'statue') {
      sky.material.uniforms.uTime.value = t;
      embers.material.uniforms.uTime.value = t;

      for (const f of fires) f.userData.mat.uniforms.uTime.value = t;
      for (const sm of smokePlumes) sm.material.uniforms.uTime.value = t;

      for (const fl of fireLights) {
        fl.light.intensity = fl.baseInt * (
          0.86 + 0.14 * Math.sin(t * 9.5 + fl.seed) + 0.08 * Math.sin(t * 17.8 + fl.seed * 2.1)
        );
      }

      const ease = p * p * (3 - 2 * p);
      if (shotMode === 'flames_close') {
        camera.position.set(
          THREE.MathUtils.lerp(5.8, 2.6, ease),
          THREE.MathUtils.lerp(1.65, 2.25, ease),
          THREE.MathUtils.lerp(5.2, 0.4, ease)
        );
        camera.lookAt(THREE.MathUtils.lerp(-1.5, 0.6, ease), 2.8, -11.5);
        return;
      }
      if (shotMode === 'ember_surge') {
        camera.position.set(
          THREE.MathUtils.lerp(-2.2, 2.8, ease),
          THREE.MathUtils.lerp(1.2, 3.6, ease),
          THREE.MathUtils.lerp(2.8, -1.8, ease)
        );
        camera.lookAt(0.3, THREE.MathUtils.lerp(4.4, 6.2, ease), -11.0);
        return;
      }

      const camX = THREE.MathUtils.lerp(-4.6, 1.0, ease);
      const camY = THREE.MathUtils.lerp(2.25, 2.85, ease);
      const camZ = THREE.MathUtils.lerp(11.6, 4.8, ease);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        THREE.MathUtils.lerp(-0.1, 0.3, ease),
        THREE.MathUtils.lerp(3.1, 3.7, ease),
        -9.8
      );
    },
  };
}
