// =========================================================================
// CINEMATIC PBR MATERIALS, PROCEDURAL NORMAL MAPS & VOLUMETRIC GLSL VFX
// High-resolution Sobel normal maps, world-space triplanar weathering,
// raymarched volumetric sky/cloud sea, god-rays, and GPU-instanced foliage.
// =========================================================================

import * as THREE from 'three';

// --- Deterministic Fast Math & Seamless Toroidal 2D Noise ---
function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function periodicNoise(x, y, periodX, periodY) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const y0 = ((iy % periodY) + periodY) % periodY;
  const y1 = (y0 + 1) % periodY;

  const a = hash2(x0, y0);
  const b = hash2(x1, y0);
  const c = hash2(x0, y1);
  const d = hash2(x1, y1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function seamlessFbm(u, v, baseFreq = 8, octaves = 5) {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * periodicNoise(u * freq, v * freq, freq, freq);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

export function seamlessRidge(u, v, baseFreq = 6, octaves = 5) {
  let sum = 0;
  let amp = 0.55;
  let freq = baseFreq;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(periodicNoise(u * freq, v * freq, freq, freq) * 2.0 - 1.0);
    sum += amp * n * n;
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

// Non-periodic world-space 2D FBM for terrain vertex displacement
export function worldNoise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function worldFbm2(x, y, oct = 5) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += a * worldNoise2(x * f, y * f);
    const nx = x * 0.8 - y * 0.6;
    const ny = x * 0.6 + y * 0.8;
    x = nx; y = ny;
    f *= 2.03;
    a *= 0.5;
  }
  return v;
}

export function worldRidge2(x, y, oct = 5) {
  let v = 0, a = 0.55, f = 1;
  for (let i = 0; i < oct; i++) {
    const n = 1.0 - Math.abs(worldNoise2(x * f, y * f) * 2.0 - 1.0);
    v += a * n * n;
    const nx = x * 0.8 - y * 0.6;
    const ny = x * 0.6 + y * 0.8;
    x = nx; y = ny;
    f *= 2.08;
    a *= 0.48;
  }
  return v;
}

// --- Sobel Normal Map + Albedo + Roughness Builder from Height Field ---
function buildPBRMapsFromHeight(size, strength, evalPixel, repeat = 1) {
  const heights = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = evalPixel(u, v);
      heights[idx] = p.h;
      const i4 = idx * 4;
      albedo[i4]     = Math.max(0, Math.min(255, Math.round(p.r * 255)));
      albedo[i4 + 1] = Math.max(0, Math.min(255, Math.round(p.g * 255)));
      albedo[i4 + 2] = Math.max(0, Math.min(255, Math.round(p.b * 255)));
      albedo[i4 + 3] = 255;

      const rv = Math.max(0, Math.min(255, Math.round(p.rough * 255)));
      rough[i4] = rv;
      rough[i4 + 1] = rv;
      rough[i4 + 2] = rv;
      rough[i4 + 3] = 255;
    }
  }

  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1), t = sampleH(x, y - 1), tr = sampleH(x + 1, y - 1);
      const l  = sampleH(x - 1, y),                            r  = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1), b = sampleH(x, y + 1), br = sampleH(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen; ny *= invLen; nz *= invLen;

      const i4 = (y * size + x) * 4;
      normal[i4]     = Math.round((nx * 0.5 + 0.5) * 255);
      normal[i4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normal[i4 + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normal[i4 + 3] = 255;
    }
  }

  const cfgTex = (data, isSRGB) => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: cfgTex(albedo, true),
    normalMap: cfgTex(normal, false),
    roughnessMap: cfgTex(rough, false),
  };
}

// --- Shared Procedural PBR Texture Library (Generated Once) ---
let SHARED_LIB = null;
export function getSharedPBR() {
  if (SHARED_LIB) return SHARED_LIB;

  // 1. Weathered Ashlar Castle Limestone Masonry (256x256 seamless)
  const ashlarStone = buildPBRMapsFromHeight(256, 3.2, (u, v) => {
    const rows = 10;
    const cols = 5;
    const ry = v * rows;
    const rowIdx = Math.floor(ry);
    const fy = ry - rowIdx;
    const stagger = (rowIdx % 2) * 0.5;
    const rx = u * cols + stagger;
    const colIdx = Math.floor(rx);
    const fx = rx - colIdx;

    const blockSeed = hash2(colIdx % cols, rowIdx % rows);
    const grain = seamlessFbm(u, v, 16, 4);
    const micro = seamlessFbm(u + 0.37, v + 0.19, 48, 3);

    // Mortar bevel joints
    const edgeX = Math.min(fx, 1.0 - fx);
    const edgeY = Math.min(fy, 1.0 - fy);
    const mortar = Math.min(1.0, Math.min(edgeX * 18.0, edgeY * 14.0));
    const bevel = Math.pow(mortar, 0.55);

    const h = bevel * (0.65 + blockSeed * 0.16 + grain * 0.22 + micro * 0.08);
    const shade = (0.72 + blockSeed * 0.14 + (grain - 0.5) * 0.18) * (0.48 + 0.52 * bevel);
    return {
      h,
      r: shade * 0.96,
      g: shade * 0.94,
      b: shade * 0.90,
      rough: 0.95 - bevel * 0.22 + (micro - 0.5) * 0.12,
    };
  });

  // 2. Craggy Sedimentary Cliff & Ancient Ruin Rock
  const cliffRock = buildPBRMapsFromHeight(256, 4.2, (u, v) => {
    const ridge = seamlessRidge(u, v, 6, 5);
    const strata = Math.sin(v * Math.PI * 16.0 + ridge * 4.5) * 0.5 + 0.5;
    const fine = seamlessFbm(u, v, 32, 3);
    const h = ridge * 0.68 + strata * 0.18 + fine * 0.14;
    const base = 0.28 + h * 0.38;
    return {
      h,
      r: base * 1.02,
      g: base * 0.98,
      b: base * 0.93,
      rough: 0.92 - ridge * 0.18,
    };
  });

  // 3. Ancient Gnarled Deku Bark with Moss Fissures
  const ancientBark = buildPBRMapsFromHeight(256, 4.6, (u, v) => {
    const warp = seamlessFbm(u, v, 6, 3) * 0.12;
    const fissures = seamlessRidge(u * 2.5 + warp, v * 0.7, 8, 5);
    const grain = seamlessFbm(u * 3.0, v, 24, 3);
    const h = fissures * 0.78 + grain * 0.22;
    const mossMask = Math.max(0, Math.min(1, (seamlessFbm(u + 0.2, v + 0.5, 6, 4) - 0.52) * 3.5)) * (1.0 - fissures * 0.5);
    const br = (0.16 + h * 0.24) * (1 - mossMask) + 0.18 * mossMask;
    const bg = (0.12 + h * 0.18) * (1 - mossMask) + 0.34 * mossMask;
    const bb = (0.09 + h * 0.12) * (1 - mossMask) + 0.12 * mossMask;
    return {
      h,
      r: br,
      g: bg,
      b: bb,
      rough: 0.94 - h * 0.12,
    };
  });

  // 4. Polished Wet Obsidian / Zora Temple Stone Tile
  const wetObsidian = buildPBRMapsFromHeight(256, 2.6, (u, v) => {
    const gx = Math.abs((u * 4) % 1 - 0.5) * 2;
    const gy = Math.abs((v * 4) % 1 - 0.5) * 2;
    const seam = 1.0 - Math.pow(Math.max(gx, gy), 14.0);
    const diamond = Math.abs((u * 4 - 0.5) % 1 - 0.5) + Math.abs((v * 4 - 0.5) % 1 - 0.5);
    const inlay = Math.abs(diamond - 0.34) < 0.025 ? 0.82 : 1.0;
    const ripple = seamlessFbm(u, v, 16, 4);
    const h = seam * inlay * (0.8 + ripple * 0.2);
    const c = (0.07 + ripple * 0.07) * seam;
    return {
      h,
      r: c * 0.72,
      g: c * 1.05,
      b: c * 1.28,
      rough: 0.14 + ripple * 0.22 + (1.0 - seam) * 0.55,
    };
  });

  // 5. Seamless Multi-Wave Water Normal Map for THREE.Water (512x512)
  const wSize = 512;
  const wHeights = new Float32Array(wSize * wSize);
  for (let y = 0; y < wSize; y++) {
    const v = y / wSize;
    for (let x = 0; x < wSize; x++) {
      const u = x / wSize;
      const w1 = seamlessFbm(u, v, 8, 5) * 0.55;
      const w2 = seamlessRidge(u + 0.31, v + 0.17, 16, 4) * 0.30;
      const w3 = Math.sin((u * 12 + v * 8) * Math.PI * 2) * 0.08 + Math.cos((u * 6 - v * 14) * Math.PI * 2) * 0.07;
      wHeights[y * wSize + x] = w1 + w2 + w3;
    }
  }
  const wNormData = new Uint8Array(wSize * wSize * 4);
  const wH = (x, y) => wHeights[(((y % wSize) + wSize) % wSize) * wSize + (((x % wSize) + wSize) % wSize)];
  for (let y = 0; y < wSize; y++) {
    for (let x = 0; x < wSize; x++) {
      const dX = (wH(x + 1, y - 1) + 2 * wH(x + 1, y) + wH(x + 1, y + 1)) -
                 (wH(x - 1, y - 1) + 2 * wH(x - 1, y) + wH(x - 1, y + 1));
      const dY = (wH(x - 1, y + 1) + 2 * wH(x, y + 1) + wH(x + 1, y + 1)) -
                 (wH(x - 1, y - 1) + 2 * wH(x, y - 1) + wH(x + 1, y - 1));
      let nx = -dX * 2.4, ny = -dY * 2.4, nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const i4 = (y * wSize + x) * 4;
      wNormData[i4]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
      wNormData[i4 + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      wNormData[i4 + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      wNormData[i4 + 3] = 255;
    }
  }
  const waterNormals = new THREE.DataTexture(wNormData, wSize, wSize, THREE.RGBAFormat);
  waterNormals.wrapS = THREE.RepeatWrapping;
  waterNormals.wrapT = THREE.RepeatWrapping;
  waterNormals.generateMipmaps = true;
  waterNormals.minFilter = THREE.LinearMipmapLinearFilter;
  waterNormals.magFilter = THREE.LinearFilter;
  waterNormals.needsUpdate = true;

  // 6. Soft Radial Bokeh Glow Sprite Texture
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128; bCanvas.height = 128;
  const bCtx = bCanvas.getContext('2d');
  const bg = bCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  bg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  bg.addColorStop(0.22, 'rgba(255,252,240,0.75)');
  bg.addColorStop(0.58, 'rgba(255,245,220,0.22)');
  bg.addColorStop(1.0, 'rgba(255,240,210,0.0)');
  bCtx.fillStyle = bg;
  bCtx.fillRect(0, 0, 128, 128);
  const bokehTex = new THREE.CanvasTexture(bCanvas);

  SHARED_LIB = { ashlarStone, cliffRock, ancientBark, wetObsidian, waterNormals, bokehTex };
  return SHARED_LIB;
}

export function cloneTiledPBR(set, rx, ry, extra = {}) {
  const map = set.map.clone();
  map.repeat.set(rx, ry);
  map.needsUpdate = true;
  const normalMap = set.normalMap.clone();
  normalMap.repeat.set(rx, ry);
  normalMap.needsUpdate = true;
  const roughnessMap = set.roughnessMap.clone();
  roughnessMap.repeat.set(rx, ry);
  roughnessMap.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    ...extra,
  });
}

// =========================================================================
// WORLD-SPACE PROCEDURAL WEATHERING & TERRAIN SHADER INJECTION
// Eliminates UV stretching, adds rock strata, slope cliffs, moss & snow!
// =========================================================================
export function createProceduralTerrainMaterial({
  grassLow = new THREE.Color(0x284718),
  grassHigh = new THREE.Color(0x5d7a28),
  rockDark = new THREE.Color(0x262d34),
  rockLight = new THREE.Color(0x58626b),
  snowCol = new THREE.Color(0xf2f7fc),
  snowAlt = 28.0,
  waterAlt = -1.2,
  roughness = 0.88,
}) {
  const pbr = getSharedPBR();
  const mat = cloneTiledPBR(pbr.cliffRock, 24, 24, {
    roughness,
    metalness: 0.03,
    normalScale: new THREE.Vector2(1.5, 1.5),
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassLow = { value: grassLow };
    shader.uniforms.uGrassHigh = { value: grassHigh };
    shader.uniforms.uRockDark = { value: rockDark };
    shader.uniforms.uRockLight = { value: rockLight };
    shader.uniforms.uSnowCol = { value: snowCol };
    shader.uniforms.uSnowAlt = { value: snowAlt };
    shader.uniforms.uWaterAlt = { value: waterAlt };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vWNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;
        uniform vec3 uGrassLow;
        uniform vec3 uGrassHigh;
        uniform vec3 uRockDark;
        uniform vec3 uRockLight;
        uniform vec3 uSnowCol;
        uniform float uSnowAlt;
        uniform float uWaterAlt;

        float tHash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float tNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x),
            mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float tFbm(vec2 p) {
          float v = 0.0, a = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 4; i++) {
            v += a * tNoise(p);
            p = rot * p * 2.05;
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float macroN = tFbm(vWPos.xz * 0.035);
        float detailN = tFbm(vWPos.xz * 0.28);
        float strata = 0.5 + 0.5 * sin(vWPos.y * 0.95 + macroN * 5.0);

        vec3 rockC = mix(uRockDark, uRockLight, clamp(strata * 0.6 + detailN * 0.5, 0.0, 1.0));
        vec3 grassC = mix(uGrassLow, uGrassHigh, clamp(macroN * 0.75 + detailN * 0.45, 0.0, 1.0));

        // Steep slopes & high altitudes expose craggy rock
        float slopeGrass = smoothstep(0.56, 0.78, vWNorm.y + (detailN - 0.5) * 0.16);
        float altGrassFade = 1.0 - smoothstep(uSnowAlt * 0.55, uSnowAlt * 0.85, vWPos.y);
        vec3 surf = mix(rockC, grassC, slopeGrass * altGrassFade);

        // Wet dark shoreline near water level
        float shore = 1.0 - smoothstep(uWaterAlt - 0.3, uWaterAlt + 1.4, vWPos.y);
        surf = mix(surf, rockC * 0.45, shore * 0.75);

        // Crisp alpine snow accumulation on upper ridges & ledges
        float snowLine = smoothstep(uSnowAlt - 4.0, uSnowAlt + 5.5, vWPos.y + (vWNorm.y - 0.5) * 11.0 + (macroN - 0.5) * 6.0);
        surf = mix(surf, uSnowCol, clamp(snowLine, 0.0, 0.96));

        diffuseColor.rgb = surf;`
      );
  };

  return mat;
}

// Injects world-space moss on top ledges + ground ambient occlusion + weathering on stone architecture
export function createWeatheredStoneMaterial({
  baseColor = new THREE.Color(0xd8dde2),
  mossColor = new THREE.Color(0x3a5426),
  mossStrength = 0.35,
  aoHeight = 2.5,
  aoBaseY = 0.0,
  tileX = 4,
  tileY = 4,
  roughness = 0.82,
  metalness = 0.04,
}) {
  const pbr = getSharedPBR();
  const mat = cloneTiledPBR(pbr.ashlarStone, tileX, tileY, {
    color: baseColor,
    roughness,
    metalness,
    normalScale: new THREE.Vector2(1.35, 1.35),
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMossCol = { value: mossColor };
    shader.uniforms.uMossStr = { value: mossStrength };
    shader.uniforms.uAoH = { value: aoHeight };
    shader.uniforms.uAoBase = { value: aoBaseY };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vWNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNorm;
        uniform vec3 uMossCol;
        uniform float uMossStr;
        uniform float uAoH;
        uniform float uAoBase;
        float wHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.2);
          return fract(p.x * p.y);
        }
        float wNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(wHash(i), wHash(i + vec2(1,0)), u.x), mix(wHash(i + vec2(0,1)), wHash(i + vec2(1,1)), u.x), u.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float wn = wNoise(vWPos.xz * 0.45 + vWPos.y * 0.25) * 0.65 + wNoise(vWPos.xy * 1.6) * 0.35;
        diffuseColor.rgb *= (0.84 + 0.28 * wn);
        float moss = smoothstep(0.55, 0.88, vWNorm.y) * smoothstep(0.38, 0.78, wn) * uMossStr;
        diffuseColor.rgb = mix(diffuseColor.rgb, uMossCol, moss);
        float groundAo = mix(0.52, 1.0, smoothstep(uAoBase, uAoBase + uAoH, vWPos.y));
        diffuseColor.rgb *= groundAo;`
      );
  };

  return mat;
}

// =========================================================================
// VOLUMETRIC ATMOSPHERIC SKY DOME + RAYMARCHED CUMULUS CLOUDS
// =========================================================================
export function createVolumetricSkyDome({
  sunDir = new THREE.Vector3(0.45, 0.38, -0.80).normalize(),
  zenithCol = new THREE.Color(0x1b467a),
  horizonCol = new THREE.Color(0x9ec0d8),
  sunCol = new THREE.Color(0xfff1d0),
  cloudCol = new THREE.Color(0xfbfdff),
  cloudShadowCol = new THREE.Color(0x556c84),
  cloudCoverage = 0.48,
  cloudSpeed = 0.015,
  radius = 900,
}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uZenith: { value: zenithCol },
      uHorizon: { value: horizonCol },
      uSunCol: { value: sunCol },
      uCloudCol: { value: cloudCol },
      uCloudShadow: { value: cloudShadowCol },
      uCoverage: { value: cloudCoverage },
      uSpeed: { value: cloudSpeed },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vDir;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunCol;
      uniform vec3 uCloudCol;
      uniform vec3 uCloudShadow;
      uniform float uCoverage;
      uniform float uSpeed;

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
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 6; i++) {
          v += a * noise(p);
          p = rot * p * 2.03 + vec2(7.1, 3.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float elev = clamp(d.y, 0.0, 1.0);
        float sunTheta = max(dot(d, uSunDir), 0.0);

        // Rayleigh + controlled Mie atmospheric gradient (prevents wide sky bloom blow-out)
        vec3 sky = mix(uHorizon, uZenith, pow(elev, 0.58));
        sky += uSunCol * pow(sunTheta, 8.0) * 0.22;
        sky += uSunCol * pow(sunTheta, 56.0) * 0.42;
        // Crisp solar disc
        sky += uSunCol * 1.65 * smoothstep(0.9988, 0.9997, dot(d, uSunDir));

        // Ray-plane intersection into elevated cumulus cloud layer
        if (d.y > 0.015 && uCoverage > 0.01) {
          vec2 uv = d.xz / (d.y + 0.16);
          vec2 wind = vec2(uTime * uSpeed, -uTime * uSpeed * 0.45);
          float baseN = fbm(uv * 0.85 + wind);
          float detailN = fbm(uv * 2.4 - wind * 1.4);
          float density = smoothstep(1.0 - uCoverage, 1.0 - uCoverage + 0.38, baseN * 0.72 + detailN * 0.28);

          // Directional cloud self-shadowing toward sun
          vec2 sunStep = uSunDir.xz * 0.12;
          float occ = fbm((uv + sunStep) * 0.85 + wind);
          float lit = clamp(0.55 + (baseN - occ) * 2.6 + d.y * 0.25, 0.0, 1.0);

          // Silver-lining forward scatter near sun
          float silver = pow(sunTheta, 12.0) * (1.0 - density * 0.45) * 0.52;
          vec3 cCol = mix(uCloudShadow, uCloudCol, lit) + uSunCol * silver;

          // Aerial perspective horizon fade on clouds
          float horizonFade = smoothstep(0.015, 0.22, d.y);
          cCol = mix(uHorizon, cCol, horizonFade);
          sky = mix(sky, cCol, density * horizonFade * 0.92);
        }

        // Below horizon ground bounce
        if (d.y <= 0.015) {
          sky = mix(uHorizon * 0.72, sky, smoothstep(-0.15, 0.015, d.y));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  mesh.frustumCulled = false;
  return mesh;
}

// Bakes a Three.js Sky Dome into a real PBR PMREM Environment Map!
export function bakeSkyEnvironment(renderer, skyMesh) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const envScene = new THREE.Scene();
  const clone = new THREE.Mesh(skyMesh.geometry, skyMesh.material);
  envScene.add(clone);
  const rt = pmrem.fromScene(envScene, 0.02, 0.1, 1200);
  pmrem.dispose();
  return rt.texture;
}

// =========================================================================
// RAYMARCHED 3D VOLUMETRIC SEA OF CLOUDS (For Cut 4 Sky Islands!)
// =========================================================================
export function createVolumetricCloudSeaDeck({
  yLevel = -12,
  size = 900,
  sunDir = new THREE.Vector3(-0.55, 0.32, -0.77).normalize(),
  brightCol = new THREE.Color(0xfff4e0),
  shadowCol = new THREE.Color(0x4b5f78),
  horizonCol = new THREE.Color(0xc8d6e2),
}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uBright: { value: brightCol },
      uShadow: { value: shadowCol },
      uHorizon: { value: horizonCol },
    },
    vertexShader: `
      varying vec3 vWPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vWPos;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uBright;
      uniform vec3 uShadow;
      uniform vec3 uHorizon;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise3(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      float fbm3(vec3 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(3.1, 1.7, 5.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 rd = normalize(vWPos - cameraPosition);

        // Volumetric 12-step cloud slab march below vWPos
        vec3 sumCol = vec3(0.0);
        float sumA = 0.0;
        vec3 p = vWPos;
        vec3 stepV = rd * 4.2;
        vec3 wind = vec3(uTime * 0.45, 0.0, -uTime * 0.25);

        for (int i = 0; i < 12; i++) {
          if (sumA > 0.96) break;
          float hFrac = float(i) / 12.0;
          float d = fbm3((p + wind) * 0.022);
          float billow = smoothstep(0.35 + hFrac * 0.12, 0.77, d);
          if (billow > 0.01) {
            float sunSample = fbm3((p + wind + uSunDir * 6.5) * 0.022);
            float light = smoothstep(0.16, 0.86, 0.5 + (d - sunSample) * 2.8 + (1.0 - hFrac) * 0.35);
            float forward = pow(max(dot(rd, uSunDir), 0.0), 8.0) * 0.30;
            vec3 localCol = mix(uShadow, uBright, light) + uBright * forward;
            float alpha = billow * 0.32 * (1.0 - sumA);
            sumCol += localCol * alpha;
            sumA += alpha;
          }
          p += stepV;
        }

        if (sumA < 0.005) discard;
        vec3 col = sumCol / max(sumA, 0.001);
        float dist = length(vWPos.xz - cameraPosition.xz);
        col = mix(col, uHorizon, smoothstep(260.0, 620.0, dist));
        float edgeFade = smoothstep(0.5, 0.36, length(vUv - 0.5));
        gl_FragColor = vec4(col, sumA * edgeFade);
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yLevel;
  mesh.renderOrder = 1;
  return mesh;
}

// =========================================================================
// TRUE 3D VOLUMETRIC GOD-RAY LIGHT SHAFTS (Fresnel + 3D Noise + Soft Fade)
// =========================================================================
export function createVolumetricGodRay({
  topRadius = 2.2,
  bottomRadius = 9.5,
  height = 42,
  color = new THREE.Color(0xc4f098),
  opacity = 0.24,
}) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 32, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: color },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWNorm;
      varying vec3 vWPos;
      void main() {
        vUv = uv;
        vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vWNorm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWNorm;
      varying vec3 vWPos;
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
        vec3 viewDir = normalize(cameraPosition - vWPos);
        // Smooth radial cylinder falloff so zero silhouette edges are ever visible
        float fresnel = pow(abs(dot(vWNorm, viewDir)), 2.8);
        // Seamless top-and-bottom atmospheric dispersion
        float vFade = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
        // Seamless 3D world-space light streaks (eliminates cylinder UV wrap seam!)
        float s1 = noise(vec2((vWPos.x + vWPos.z) * 0.52 + uTime * 0.08, vWPos.y * 0.14 - uTime * 0.15));
        float s2 = noise(vec2((vWPos.x - vWPos.z) * 0.95 - uTime * 0.06, vWPos.y * 0.22 - uTime * 0.20));
        float streak = 0.52 + 0.48 * (s1 * 0.65 + s2 * 0.35);
        float camDistFade = smoothstep(1.8, 7.5, length(cameraPosition - vWPos));
        float a = fresnel * vFade * streak * camDistFade * uOpacity;
        if (a < 0.002) discard;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 5;
  return mesh;
}

// =========================================================================
// GPU-INSTANCED WIND-ANIMATED 3D GRASS / FERN FIELD (35,000+ Curved Blades!)
// =========================================================================
export function createWindGrassField({
  count = 35000,
  areaX = 80,
  areaZ = 90,
  centerX = 0,
  centerZ = 0,
  heightFn = () => 0,
  allowFn = () => true,
  bladeWidth = 0.075,
  bladeHeight = 0.72,
  baseCol = new THREE.Color(0x1f3d12),
  tipCol = new THREE.Color(0x88a836),
  sunDir = new THREE.Vector3(0.4, 0.45, -0.8).normalize(),
  sunCol = new THREE.Color(0xfff0b8),
}) {
  // Build a tapered 4-segment curved 3D grass blade geometry
  const segs = 4;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const w = bladeWidth * (1.0 - t * 0.88);
    const y = bladeHeight * t;
    const bendZ = Math.pow(t, 2.0) * bladeHeight * 0.24;
    positions.push(-w * 0.5, y, bendZ, w * 0.5, y, bendZ);
    uvs.push(0, t, 1, t);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const phaseAttr = new Float32Array(count);
  const tintAttr = new Float32Array(count);

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBaseCol: { value: baseCol },
      uTipCol: { value: tipCol },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunCol: { value: sunCol },
      uFogColor: { value: new THREE.Color(0xaec8dc) },
      uFogDensity: { value: 0.008 },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aTint;
      uniform float uTime;
      varying float vH;
      varying float vTint;
      varying vec3 vWPos;
      varying vec3 vWNorm;

      void main() {
        vH = uv.y;
        vTint = aTint;
        vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 pos = position;

        // Travelling wind gusts across field
        float gust = sin(worldBase.x * 0.14 + worldBase.z * 0.11 - uTime * 2.4 + aPhase)
                   + 0.5 * sin(worldBase.x * 0.35 - uTime * 3.8 + aPhase * 1.7);
        float sway = gust * 0.22 * (vH * vH);
        pos.x += sway;
        pos.z += sway * 0.65;
        pos.y *= (1.0 - abs(sway) * 0.16);

        vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
        vWPos = wp.xyz;
        vWNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying float vH;
      varying float vTint;
      varying vec3 vWPos;
      varying vec3 vWNorm;
      uniform vec3 uBaseCol;
      uniform vec3 uTipCol;
      uniform vec3 uSunDir;
      uniform vec3 uSunCol;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      void main() {
        vec3 col = mix(uBaseCol, uTipCol * (0.85 + 0.32 * vTint), pow(vH, 0.85));
        float ndl = max(dot(vWNorm, uSunDir), 0.0) * 0.6 + 0.4;
        // Golden subsurface backlight translucency!
        vec3 viewDir = normalize(cameraPosition - vWPos);
        float backLight = pow(max(dot(-viewDir, uSunDir), 0.0), 3.0) * vH;
        col = col * ndl + uSunCol * backLight * 0.55;
        // Ambient root occlusion
        col *= mix(0.38, 1.0, smoothstep(0.0, 0.45, vH));

        // Exponential aerial fog matching scene fog
        float dist = length(cameraPosition - vWPos);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;
  const maxAttempts = count * 4;

  while (placed < count && attempts < maxAttempts) {
    attempts++;
    const rx = centerX + (hash2(attempts * 1.13, 3.71) - 0.5) * areaX;
    const rz = centerZ + (hash2(attempts * 2.47, 8.19) - 0.5) * areaZ;
    const ry = heightFn(rx, rz);
    if (!allowFn(rx, ry, rz)) continue;

    dummy.position.set(rx, ry - 0.03, rz);
    dummy.rotation.set(
      (hash2(attempts, 1.1) - 0.5) * 0.22,
      hash2(attempts, 2.2) * Math.PI * 2,
      (hash2(attempts, 3.3) - 0.5) * 0.22
    );
    const sc = 0.65 + hash2(attempts, 4.4) * 0.85;
    dummy.scale.set(sc, sc * (0.8 + hash2(attempts, 5.5) * 0.6), sc);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    phaseAttr[placed] = hash2(attempts, 6.6) * Math.PI * 2;
    tintAttr[placed] = hash2(attempts, 7.7);
    placed++;
  }

  mesh.count = placed;
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phaseAttr, 1));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tintAttr, 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

// =========================================================================
// FLOATING BOKEH SPORES / DUST / RUNE PARTICLES
// =========================================================================
export function createBokehParticles({
  count = 1600,
  bounds = [60, 28, 60],
  center = [0, 8, 0],
  color = new THREE.Color(0xd8f8a8),
  size = 0.42,
  opacity = 0.68,
}) {
  const pbr = getSharedPBR();
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    pos[i * 3]     = center[0] + (hash2(i * 1.3, 1) - 0.5) * bounds[0];
    pos[i * 3 + 1] = center[1] + (hash2(i * 2.7, 2) - 0.5) * bounds[1];
    pos[i * 3 + 2] = center[2] + (hash2(i * 4.1, 3) - 0.5) * bounds[2];
    seeds[i] = hash2(i * 5.9, 4) * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uTex: { value: pbr.bokehTex },
      uColor: { value: color },
      uSize: { value: size },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uSize;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.45 + aSeed) * 1.2;
        p.y += mod(uTime * (0.28 + fract(aSeed) * 0.25) + aSeed * 3.0, 14.0) - 7.0;
        p.z += cos(uTime * 0.38 + aSeed * 1.4) * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vTwinkle = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.4 + aSeed * 5.0));
        gl_PointSize = clamp(uSize * (360.0 / max(-mv.z, 0.5)), 1.5, 42.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float r = length(c) * 2.0;
        if (r >= 1.0) discard;
        float core = exp(-r * r * 5.8);
        float halo = pow(1.0 - r, 2.5) * 0.42;
        float a = clamp((core + halo) * vTwinkle * uOpacity, 0.0, 1.0);
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  return pts;
}

// =========================================================================
// CINEMATIC FINAL POST-PROCESSING SHADER PASS (Anamorphic Streak, Vignette, Grain)
// =========================================================================
export const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    uVignette: { value: 0.36 },
    uFade: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uTint;
    uniform float uVignette;
    uniform float uFade;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      // Subtle edge optical dispersion (chromatic micro-fringing near corners)
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      vec2 caOffset = centered * r2 * 0.0045;

      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      vec3 col = vec3(r, g, b);

      // Restrained horizontal anamorphic lens flare whisper on extreme speculars only
      vec3 sL = texture2D(tDiffuse, vUv - vec2(0.012, 0.0)).rgb;
      vec3 sR = texture2D(tDiffuse, vUv + vec2(0.012, 0.0)).rgb;
      vec3 hi = max(vec3(0.0), (sL + sR) * 0.5 - 0.92);
      col += hi * vec3(0.55, 0.74, 0.95) * 0.12;

      // Live-action filmic grading: deep shadow anchor, soft highlight roll-off, subtle desaturation & split-tone
      col *= uTint;
      col = max(vec3(0.0), col);
      // Toe compression (crushes lifted greys into rich theatrical blacks)
      col = pow(col, vec3(1.07));
      // Gentle shoulder roll-off to prevent blown highlights
      col = col / (vec3(1.0) + col * 0.16);
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 0.88);
      // Filmic split-toning: cool teal shadows, subtle warm highlights
      float shadowMask = 1.0 - smoothstep(0.04, 0.42, luma);
      float highMask = smoothstep(0.50, 0.95, luma);
      col += shadowMask * vec3(-0.008, 0.004, 0.010);
      col += highMask * vec3(0.012, 0.006, -0.006);
      col = mix(col, smoothstep(0.0, 1.0, col), 0.18);

      // Cinema vignette + 35mm organic film grain
      float dist = length(centered);
      col *= 1.0 - smoothstep(0.28, 0.90, dist) * uVignette;
      float grain = (hash(vUv * 1024.0 + fract(uTime * 24.0)) - 0.5) * 0.024;
      col = max(vec3(0.0), col + grain);

      // Cut transition fade
      col *= (1.0 - uFade);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};


// =============================================================================
// V11 SCULPTED CHARACTER ANATOMY & DRAPERY HELPERS (Non-primitive facial, hand, torso forms)
// =============================================================================

/**
 * Creates a sculpted humanoid head with tapered jawline, brow ridge, nose bridge,
 * deep eye sockets with non-emissive natural eyes, pointed Hylian ears, and layered hair locks.
 * Faces +Z by default (pass faceDir: -1 to face -Z).
 */
export function createSculptedHead({
  skinColor = 0xdcb48e,
  hairColor = 0xb89348,
  eyeColor = 0x2b5e8a,
  browColor = 0x6b5024,
  pointedEars = true,
  hairStyle = 'link', // 'link' | 'zelda' | 'weathered'
  faceDir = 1,
  scale = 1.0,
} = {}) {
  const g = new THREE.Group();
  const z = faceDir;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.66, metalness: 0.02 });
  const socketMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.52), roughness: 0.85 });
  const lipMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.76), roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.62, metalness: 0.05 });
  const hairDarkMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(hairColor).multiplyScalar(0.74), roughness: 0.72 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.28, metalness: 0.02 });
  const irisMat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.20, metalness: 0.08 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090a0d, roughness: 0.12 });
  const browMat = new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.78 });

  // Cranium + tapered lower jaw + neck cylinder
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), skinMat);
  cranium.scale.set(0.86, 0.96, 0.94);
  cranium.position.set(0, 0.025, -0.01 * z);
  cranium.castShadow = true;

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.068, 0.145, 16), skinMat);
  jaw.scale.set(0.92, 1.0, 0.88);
  jaw.position.set(0, -0.078, 0.018 * z);
  jaw.rotation.x = 0.08 * z;

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), skinMat);
  chin.scale.set(0.95, 0.72, 0.85);
  chin.position.set(0, -0.142, 0.036 * z);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.14, 14), skinMat);
  neck.position.set(0, -0.18, -0.02 * z);

  // Brow ridge & nose bridge
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.028, 0.055), skinMat);
  browRidge.position.set(0, 0.044, 0.115 * z);
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.072, 0.036), skinMat);
  noseBridge.position.set(0, -0.004, 0.138 * z);
  noseBridge.rotation.x = -0.16 * z;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), skinMat);
  noseTip.scale.set(1.1, 0.82, 0.95);
  noseTip.position.set(0, -0.036, 0.152 * z);

  // Sculpted lips
  const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.011, 0.018), lipMat);
  upperLip.position.set(0, -0.078, 0.132 * z);
  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.013, 0.018), lipMat);
  lowerLip.position.set(0, -0.090, 0.129 * z);

  g.add(cranium, jaw, chin, neck, browRidge, noseBridge, noseTip, upperLip, lowerLip);

  // Cheekbones, shaded eye sockets, realistic non-emissive eyes, eyelids, brows & ears
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), skinMat);
    cheek.scale.set(0.95, 0.72, 0.65);
    cheek.position.set(s * 0.078, -0.026, 0.092 * z);

    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), socketMat);
    socket.scale.set(1.15, 0.78, 0.45);
    socket.position.set(s * 0.050, 0.016, 0.122 * z);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.020, 12, 10), scleraMat);
    sclera.scale.set(1.12, 0.74, 0.70);
    sclera.position.set(s * 0.050, 0.015, 0.131 * z);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 10), irisMat);
    iris.scale.set(1.0, 1.0, 0.45);
    iris.position.set(s * 0.050, 0.015, 0.144 * z);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.4);
    pupil.position.set(s * 0.050, 0.015, 0.149 * z);

    const upperLid = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.009, 0.020), socketMat);
    upperLid.position.set(s * 0.050, 0.029, 0.138 * z);
    upperLid.rotation.z = -s * 0.08 * z;

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.011, 0.016), browMat);
    brow.position.set(s * 0.050, 0.047, 0.139 * z);
    brow.rotation.z = -s * 0.10 * z;

    g.add(cheek, socket, sclera, iris, pupil, upperLid, brow);

    if (pointedEars) {
      const earBase = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.115, 8), skinMat);
      earBase.scale.set(0.65, 1.0, 0.55);
      earBase.position.set(s * 0.155, 0.005, -0.015 * z);
      earBase.rotation.set(-0.18 * z, -s * 0.35 * z, -s * 1.15);
      g.add(earBase);
    }
  }

  // Layered sculpted hair volume (avoiding simple 2-cone spikes)
  if (hairStyle !== 'weathered') {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.164, 20, 16), hairMat);
    hairCap.scale.set(0.93, 0.98, 1.02);
    hairCap.position.set(0, 0.045, -0.022 * z);
    g.add(hairCap);

    // Parted multi-strand bangs & side locks framing the cheekbones
    const lockSpecs = hairStyle === 'zelda'
      ? [
          [-0.085, 0.04, 0.11, 0.038, 0.24, 0.18, 0.24],
          [0.085, 0.04, 0.11, 0.038, 0.24, 0.18, -0.24],
          [-0.135, -0.06, 0.03, 0.045, 0.38, 0.06, 0.14],
          [0.135, -0.06, 0.03, 0.045, 0.38, 0.06, -0.14],
          [-0.12, -0.14, -0.08, 0.052, 0.44, -0.10, 0.10],
          [0.12, -0.14, -0.08, 0.052, 0.44, -0.10, -0.10],
          [0.0, -0.12, -0.14, 0.095, 0.46, -0.16, 0.0],
        ]
      : [
          [-0.072, 0.065, 0.122, 0.036, 0.18, 0.28, 0.30],
          [-0.022, 0.078, 0.132, 0.032, 0.15, 0.36, 0.14],
          [0.045, 0.072, 0.128, 0.034, 0.17, 0.32, -0.22],
          [0.088, 0.052, 0.108, 0.034, 0.20, 0.22, -0.34],
          [-0.126, -0.028, 0.052, 0.036, 0.26, 0.08, 0.14],
          [0.126, -0.028, 0.052, 0.036, 0.26, 0.08, -0.14],
          [-0.108, -0.065, -0.055, 0.046, 0.28, -0.12, 0.10],
          [0.108, -0.065, -0.055, 0.046, 0.28, -0.12, -0.10],
          [0.0, -0.055, -0.132, 0.082, 0.30, -0.20, 0.0],
        ];
    lockSpecs.forEach(([lx, ly, lz, rad, len, rx, rz], idx) => {
      const mat = idx % 2 === 0 ? hairMat : hairDarkMat;
      const lock = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 8), mat);
      lock.scale.set(1.0, 1.0, 0.62);
      lock.position.set(lx, ly, lz * z);
      lock.rotation.set(rx * z, 0, rz);
      g.add(lock);
    });
  } else {
    // Weathered short beard & brow shadow
    const stubble = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), hairDarkMat);
    stubble.scale.set(0.92, 0.72, 0.90);
    stubble.position.set(0, -0.105, 0.035 * z);
    g.add(stubble);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Creates an articulated 5-finger hand (palm, thumb + 4 curled two-segment fingers)
 * suitable for bare skin or dark leather gloves.
 */
export function createArticulatedHand({
  color = 0xdcb48e,
  roughness = 0.62,
  metalness = 0.04,
  side = 1, // 1 = right, -1 = left
  curl = 0.28,
  scale = 1.0,
} = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });

  // Rounded palm & wrist
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.075, 12), mat);
  wrist.rotation.z = Math.PI * 0.5;
  wrist.position.set(-0.065, 0, 0);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 12), mat);
  palm.scale.set(1.38, 0.38, 1.08);
  palm.position.set(0.025, 0, 0);
  g.add(wrist, palm);

  // Opposable thumb (2 segments)
  const thumbGrp = new THREE.Group();
  thumbGrp.position.set(0.015, -0.006, side * 0.058);
  thumbGrp.rotation.set(0, -side * 0.58, curl * 0.45);
  const th1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.042, 6, 8), mat);
  th1.rotation.z = -Math.PI * 0.5;
  th1.position.set(0.032, 0, 0);
  const th2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.034, 6, 8), mat);
  th2.rotation.z = -Math.PI * 0.5 + curl * 0.55;
  th2.position.set(0.072, 0.010, 0);
  thumbGrp.add(th1, th2);
  g.add(thumbGrp);

  // 4 articulated fingers (proximal + distal segments)
  const fingerLen = [0.052, 0.058, 0.054, 0.044];
  const fingerZ = [-0.046, -0.016, 0.015, 0.044];
  for (let i = 0; i < 4; i++) {
    const fGrp = new THREE.Group();
    fGrp.position.set(0.095, 0.002, side * fingerZ[i]);
    fGrp.rotation.y = side * (i - 1.5) * 0.06;
    const len1 = fingerLen[i];
    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, len1, 6, 8), mat);
    seg1.rotation.z = -Math.PI * 0.5 + curl;
    seg1.position.set(len1 * 0.55, Math.sin(curl) * len1 * 0.45, 0);
    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, len1 * 0.78, 6, 8), mat);
    seg2.rotation.z = -Math.PI * 0.5 + curl * 1.85;
    seg2.position.set(len1 * 1.15, Math.sin(curl) * len1 * 0.95 + Math.sin(curl * 1.8) * len1 * 0.35, 0);
    fGrp.add(seg1, seg2);
    g.add(fGrp);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Creates a sculpted medieval tunic/armor torso with chest taper, waist belt,
 * shoulder mantle/pauldrons, and diagonal baldric strap.
 */
export function createDrapedTorso({
  tunicColor = 0x1c3a28,
  mantleColor = 0x152b1e,
  leatherColor = 0x2e1e14,
  metalColor = 0xb89648,
  armored = false,
  scale = 1.0,
} = {}) {
  const g = new THREE.Group();
  const tunicMat = new THREE.MeshStandardMaterial({
    color: tunicColor,
    roughness: armored ? 0.34 : 0.82,
    metalness: armored ? 0.78 : 0.05,
  });
  const mantleMat = new THREE.MeshStandardMaterial({ color: mantleColor, roughness: 0.88, metalness: 0.04 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: leatherColor, roughness: 0.58, metalness: 0.14 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: metalColor, roughness: 0.28, metalness: 0.88 });

  // Upper chest (broad) + tapered waist
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.195, 0.44, 18), tunicMat);
  chest.scale.set(1.12, 1.0, 0.78);
  chest.position.y = 0.22;
  chest.castShadow = true;

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.215, 0.34, 16), tunicMat);
  abdomen.scale.set(1.06, 1.0, 0.76);
  abdomen.position.y = -0.14;
  abdomen.castShadow = true;

  // Leather belt + metallic buckle + diagonal baldric strap
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.218, 0.085, 18), leatherMat);
  belt.scale.set(1.08, 1.0, 0.80);
  belt.position.y = -0.12;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.072, 0.032), buckleMat);
  buckle.position.set(0, -0.12, 0.172);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.62, 0.028), leatherMat);
  strap.position.set(0, 0.14, 0.162);
  strap.rotation.z = -0.58;

  // Draped shoulder mantle / pauldrons
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.048, 10, 20), mantleMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.43, 0);

  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(
      new THREE.SphereGeometry(armored ? 0.135 : 0.118, 14, 12),
      armored ? tunicMat : mantleMat
    );
    sh.scale.set(1.15, 0.78, 0.92);
    sh.position.set(s * 0.26, 0.36, 0);
    g.add(sh);
  }

  g.add(chest, abdomen, belt, buckle, strap, collar);
  g.scale.setScalar(scale);
  return g;
}
