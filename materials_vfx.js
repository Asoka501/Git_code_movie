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
// V12 PROCEDURAL CHARACTER ENGINE (100% CODE-ONLY — ZERO EXTERNAL ASSETS)
// - Single-mesh continuous anatomical vertex sculpting (no primitive seams)
// - 512x512 procedural Face/Skin PBR maps (albedo, bump, roughness)
// - Procedural Hair-strand & Woven-linen/Leather PBR maps
// - Subsurface Scattering (SSS) wrap-lighting & velvet fresnel skin shader
// - CatmullRom ribbon hair strands (replaces ConeGeometry spikes)
// - Pleated woven hood & flowing vertex-draped cape + continuous Lathe torso
// =============================================================================

const _facePBRCache = new Map();
const _clothPBRCache = new Map();
const _hairPBRCache = new Map();

function _clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function _hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

/**
 * Generates procedural 512x512 Face Albedo, Bump & Roughness CanvasTextures
 * aligned precisely to u=0.5 (+Z front) and v from top(1) to bottom(0).
 */
export function getProceduralFacePBR({
  skinColor = 0xdcb48e,
  eyeColor = 0x2b5e8a,
  browColor = 0x5c4322,
  hairStyle = 'link',
} = {}) {
  const key = `${skinColor}_${eyeColor}_${browColor}_${hairStyle}`;
  if (_facePBRCache.has(key)) return _facePBRCache.get(key);

  const W = 512, H = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W; colCanvas.height = H;
  const ctx = colCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W; bumpCanvas.height = H;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W; roughCanvas.height = H;
  const rctx = roughCanvas.getContext('2d');

  const [sr, sg, sb] = _hexToRgb(skinColor);
  const [er, eg, eb] = _hexToRgb(eyeColor);
  const [br, bg, bb] = _hexToRgb(browColor);

  // Base skin tone + warm cheek/forehead subsurface flush
  ctx.fillStyle = `rgb(${sr},${sg},${sb})`;
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, W, H);
  rctx.fillStyle = 'rgb(168,168,168)'; // natural matte skin ~0.66 roughness
  rctx.fillRect(0, 0, W, H);

  // Fine organic skin pores & micro-tone variation (deterministic PRNG)
  let seed = (skinColor ^ 0x9e3779b9) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4200; i++) {
    const px = rand() * W;
    const py = rand() * H;
    const v = (rand() - 0.5) * 14;
    ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, sr + v)) | 0},${Math.max(0, Math.min(255, sg + v * 0.85)) | 0},${Math.max(0, Math.min(255, sb + v * 0.7)) | 0},0.16)`;
    ctx.fillRect(px, py, 2, 2);
    const bv = (128 + (rand() - 0.5) * 26) | 0;
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bctx.fillRect(px, py, 2, 2);
  }

  // Facial coordinate anchor: center of face at u=0.5 (x=256), eye line at y=242
  const cx = W * 0.5;
  const eyeY = H * 0.472;
  const eyeDx = W * 0.056;

  // Soft blush on cheeks & nose bridge warmth
  for (const s of [-1, 1]) {
    const gCheek = ctx.createRadialGradient(cx + s * W * 0.088, H * 0.56, 4, cx + s * W * 0.088, H * 0.56, W * 0.085);
    gCheek.addColorStop(0, hairStyle === 'zelda' ? 'rgba(205,108,94,0.28)' : 'rgba(186,104,84,0.18)');
    gCheek.addColorStop(1, 'rgba(186,104,84,0)');
    ctx.fillStyle = gCheek;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle ambient occlusion under brow ridge, eye sockets, nose wings & chin
  for (const s of [-1, 1]) {
    const gSock = ctx.createRadialGradient(cx + s * eyeDx, eyeY - 2, 4, cx + s * eyeDx, eyeY, W * 0.046);
    gSock.addColorStop(0, 'rgba(38,22,16,0.44)');
    gSock.addColorStop(0.65, 'rgba(58,34,24,0.22)');
    gSock.addColorStop(1, 'rgba(58,34,24,0)');
    ctx.fillStyle = gSock;
    ctx.fillRect(0, 0, W, H);
  }

  // Nose bridge highlight + nostrils shadow + philtrum
  const gNose = ctx.createLinearGradient(cx, H * 0.46, cx, H * 0.575);
  gNose.addColorStop(0, 'rgba(255,236,214,0.18)');
  gNose.addColorStop(0.8, 'rgba(255,232,208,0.24)');
  gNose.addColorStop(1, 'rgba(54,30,20,0.34)');
  ctx.fillStyle = gNose;
  ctx.beginPath();
  ctx.ellipse(cx, H * 0.525, 8, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.fillStyle = 'rgba(42,22,16,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + s * 7.5, H * 0.578, 4.2, 2.2, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Detailed realistic eyes (sclera shading, radial iris fibers, pupil, upper lash line & eyelid crease)
  for (const s of [-1, 1]) {
    const ex = cx + s * eyeDx;
    // Soft almond sclera with corner shading
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 15, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY - 9, ex + 15, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY + 8, ex - 15, eyeY + 1);
    ctx.closePath();
    ctx.clip();

    const sclG = ctx.createRadialGradient(ex, eyeY + 1, 2, ex, eyeY + 1, 16);
    sclG.addColorStop(0, '#ddd6ca');
    sclG.addColorStop(0.75, '#bfb3a6');
    sclG.addColorStop(1, '#7a6358');
    ctx.fillStyle = sclG;
    ctx.fillRect(ex - 18, eyeY - 12, 36, 24);

    // Radial iris with dark limbal ring & inner fibers
    const irisR = 6.8;
    const irisG = ctx.createRadialGradient(ex, eyeY + 0.5, 1.5, ex, eyeY + 0.5, irisR);
    irisG.addColorStop(0, `rgb(${Math.min(255, er + 45)},${Math.min(255, eg + 45)},${Math.min(255, eb + 45)})`);
    irisG.addColorStop(0.7, `rgb(${er},${eg},${eb})`);
    irisG.addColorStop(1, `rgb(${(er * 0.28) | 0},${(eg * 0.28) | 0},${(eb * 0.28) | 0})`);
    ctx.fillStyle = irisG;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 0.5, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Pupil + subtle natural cornea catchlight
    ctx.fillStyle = '#090a0e';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 0.5, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,0.72)';
    ctx.beginPath();
    ctx.arc(ex - 2.0, eyeY - 1.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Upper lid cast shadow across top of iris
    ctx.fillStyle = 'rgba(18,12,10,0.42)';
    ctx.fillRect(ex - 16, eyeY - 10, 32, 8);
    ctx.restore();

    // Glossy cornea in roughness map
    rctx.fillStyle = 'rgb(32,32,32)';
    rctx.beginPath();
    rctx.ellipse(ex, eyeY, 13, 6, 0, 0, Math.PI * 2);
    rctx.fill();

    // Upper eyelash arc & double-eyelid crease
    ctx.strokeStyle = 'rgba(22,14,10,0.86)';
    ctx.lineWidth = hairStyle === 'zelda' ? 2.4 : 1.9;
    ctx.beginPath();
    ctx.moveTo(ex - 15, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY - 9.5, ex + 15, eyeY + 1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56,34,24,0.46)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ex - 13, eyeY - 5);
    ctx.quadraticCurveTo(ex, eyeY - 13.5, ex + 13, eyeY - 5);
    ctx.stroke();

    // Individual fine eyebrow hair strokes (replaces solid box brows!)
    ctx.strokeStyle = `rgba(${br},${bg},${bb},0.78)`;
    ctx.lineWidth = 1.3;
    for (let k = 0; k < 22; k++) {
      const f = k / 21;
      const bx = ex - s * 15 + s * f * 31;
      const arch = Math.sin(f * Math.PI) * 5.2;
      const by = eyeY - 17 - arch;
      ctx.beginPath();
      ctx.moveTo(bx, by + 2.5);
      ctx.lineTo(bx + s * 4.5, by - 2.2);
      ctx.stroke();
    }
  }

  // Sculpted natural lips (Cupid's bow, soft lip line, subtle glossy lower lip)
  const lipY = H * 0.635;
  const lipColorUpper = hairStyle === 'zelda' ? 'rgba(154,76,72,0.72)' : 'rgba(142,84,74,0.58)';
  const lipColorLower = hairStyle === 'zelda' ? 'rgba(176,94,88,0.68)' : 'rgba(158,98,86,0.52)';
  ctx.fillStyle = lipColorUpper;
  ctx.beginPath();
  ctx.moveTo(cx - 19, lipY);
  ctx.quadraticCurveTo(cx - 8, lipY - 6, cx, lipY - 3.5);
  ctx.quadraticCurveTo(cx + 8, lipY - 6, cx + 19, lipY);
  ctx.quadraticCurveTo(cx, lipY + 2.5, cx - 19, lipY);
  ctx.fill();

  ctx.fillStyle = lipColorLower;
  ctx.beginPath();
  ctx.moveTo(cx - 17, lipY + 0.5);
  ctx.quadraticCurveTo(cx, lipY + 10.5, cx + 17, lipY + 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(54,26,22,0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 19, lipY);
  ctx.quadraticCurveTo(cx, lipY + 2.2, cx + 19, lipY);
  ctx.stroke();

  rctx.fillStyle = 'rgb(112,112,112)';
  rctx.beginPath();
  rctx.ellipse(cx, lipY + 2, 16, 6, 0, 0, Math.PI * 2);
  rctx.fill();

  // Weathered stubble & crow's feet for Peeking Man / battle-worn characters
  if (hairStyle === 'weathered') {
    for (let i = 0; i < 1600; i++) {
      const sx = cx + (rand() - 0.5) * 128;
      const sy = H * 0.60 + rand() * 96;
      const dx = (sx - cx) / 64;
      const dy = (sy - H * 0.67) / 56;
      if (dx * dx + dy * dy < 1.0 && !(Math.abs(sx - cx) < 20 && Math.abs(sy - lipY) < 9)) {
        ctx.fillStyle = 'rgba(26,20,16,0.34)';
        ctx.fillRect(sx, sy, 1.8, 2.6);
        bctx.fillStyle = 'rgba(170,170,170,0.4)';
        bctx.fillRect(sx, sy, 1.8, 2.2);
      }
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  const bundle = { map, bumpMap, roughnessMap };
  _facePBRCache.set(key, bundle);
  return bundle;
}

/**
 * Generates procedural woven-linen or distressed-leather PBR texture set.
 */
export function getProceduralClothPBR({ baseColor = 0x1c3a28, type = 'linen' } = {}) {
  const key = `${baseColor}_${type}`;
  if (_clothPBRCache.has(key)) return _clothPBRCache.get(key);

  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = S; b.height = S;
  const bctx = b.getContext('2d');

  const [r, g, bl] = _hexToRgb(baseColor);
  ctx.fillStyle = `rgb(${r},${g},${bl})`;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, S, S);

  if (type === 'linen') {
    for (let y = 0; y < S; y += 3) {
      const shade = (y % 6 === 0) ? 10 : -10;
      ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, r + shade))},${Math.max(0, Math.min(255, g + shade))},${Math.max(0, Math.min(255, bl + shade))},0.34)`;
      ctx.fillRect(0, y, S, 1.5);
      bctx.fillStyle = y % 6 === 0 ? 'rgba(165,165,165,0.45)' : 'rgba(90,90,90,0.45)';
      bctx.fillRect(0, y, S, 1.5);
    }
    for (let x = 0; x < S; x += 3) {
      const shade = (x % 6 === 0) ? 8 : -8;
      ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, r + shade))},${Math.max(0, Math.min(255, g + shade))},${Math.max(0, Math.min(255, bl + shade))},0.28)`;
      ctx.fillRect(x, 0, 1.5, S);
      bctx.fillStyle = x % 6 === 0 ? 'rgba(155,155,155,0.4)' : 'rgba(98,98,98,0.4)';
      bctx.fillRect(x, 0, 1.5, S);
    }
  } else {
    // Leather grain & subtle crease lines
    let s = (baseColor ^ 0x517cc1b7) >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 1800; i++) {
      const px = rnd() * S, py = rnd() * S, rad = 1.5 + rnd() * 3.5;
      const d = (rnd() - 0.5) * 24;
      ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, r + d)) | 0},${Math.max(0, Math.min(255, g + d)) | 0},${Math.max(0, Math.min(255, bl + d)) | 0},0.22)`;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
      const bv = (128 + d * 1.4) | 0;
      bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
      bctx.beginPath(); bctx.arc(px, py, rad, 0, Math.PI * 2); bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  const out = { map, bumpMap };
  _clothPBRCache.set(key, out);
  return out;
}

/**
 * Generates anisotropic-like vertical hair strand texture for ribbon hair meshes.
 */
export function getProceduralHairPBR(hairColor = 0xb89348) {
  if (_hairPBRCache.has(hairColor)) return _hairPBRCache.get(hairColor);
  const W = 128, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = W; b.height = H;
  const bctx = b.getContext('2d');

  const [r, g, bl] = _hexToRgb(hairColor);
  // Subtle root-to-tip gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, `rgb(${(r * 0.62) | 0},${(g * 0.62) | 0},${(bl * 0.62) | 0})`);
  grad.addColorStop(0.35, `rgb(${r},${g},${bl})`);
  grad.addColorStop(1, `rgb(${(r * 0.85) | 0},${(g * 0.85) | 0},${(bl * 0.82) | 0})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, W, H);

  for (let x = 0; x < W; x += 2) {
    const wave = Math.sin(x * 0.45) * 18 + Math.cos(x * 1.1) * 12;
    ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, r + wave)) | 0},${Math.max(0, Math.min(255, g + wave * 0.92)) | 0},${Math.max(0, Math.min(255, bl + wave * 0.8)) | 0},0.42)`;
    ctx.fillRect(x, 0, 1.4, H);
    const bv = Math.max(40, Math.min(215, 128 + wave * 2.2)) | 0;
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, 0, 1.4, H);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  const out = { map, bumpMap };
  _hairPBRCache.set(hairColor, out);
  return out;
}

/**
 * Skin material with custom Subsurface Scattering (SSS) wrap-lighting & velvet fresnel rim.
 */
export function createSkinSSSMaterial({
  color = 0xdcb48e,
  map = null,
  bumpMap = null,
  roughnessMap = null,
  bumpScale = 0.004,
} = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : color,
    map,
    bumpMap,
    bumpScale,
    roughnessMap,
    roughness: roughnessMap ? 1.0 : 0.64,
    metalness: 0.02,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      // V12 Subtle Subsurface Scattering (warm blood-scatter along light terminator + velvet peach-fuzz rim)
      float sssFresnel = pow(1.0 - saturate(dot(normal, geometryViewDir)), 2.6);
      float diffLuma = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
      float wrapBand = smoothstep(0.01, 0.28, diffLuma) * (1.0 - smoothstep(0.22, 0.72, diffLuma));
      reflectedLight.directDiffuse += vec3(0.26, 0.075, 0.042) * wrapBand * 0.42;
      reflectedLight.indirectDiffuse += vec3(0.14, 0.09, 0.07) * sssFresnel * 0.24;
      `
    );
  };
  return mat;
}

/**
 * Builds a single continuous curved hair ribbon strand along a CatmullRomCurve3.
 */
function _buildHairRibbon(points, widthBase, widthTip, mat, segments = 12) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    // Taper smoothly toward tip with slight fullness at mid-strand
    const w = THREE.MathUtils.lerp(widthBase, widthTip, Math.pow(t, 0.85)) * (1.0 + Math.sin(t * Math.PI) * 0.18);
    // Use outward-projected binormal so ribbon lays flat against the head curvature
    const side = new THREE.Vector3().crossVectors(frames.tangents[i], new THREE.Vector3(pt.x, 0.15, pt.z).normalize());
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize().multiplyScalar(w * 0.5);

    positions.push(pt.x - side.x, pt.y - side.y, pt.z - side.z);
    positions.push(pt.x + side.x, pt.y + side.y, pt.z + side.z);
    uvs.push(0, t, 1, t);

    if (i < segments) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Creates multi-layered curved ribbon hair strands framing the face & shoulders (no ConeGeometry spikes).
 */
export function createRibbonHair({
  hairColor = 0xb89348,
  hairStyle = 'link', // 'link' | 'zelda'
  faceDir = 1,
} = {}) {
  const g = new THREE.Group();
  const z = faceDir;
  const pbr = getProceduralHairPBR(hairColor);
  const mat = new THREE.MeshStandardMaterial({
    map: pbr.map,
    bumpMap: pbr.bumpMap,
    bumpScale: 0.006,
    roughness: 0.54,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  // Fitted scalp cap so no bald gaps appear between strands
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.156, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), mat);
  cap.scale.set(0.88, 0.96, 0.96);
  cap.position.set(0, 0.032, -0.015 * z);
  g.add(cap);

  const V = (x, y, zz) => new THREE.Vector3(x, y, zz * z);

  // Parted sweeping bangs across forehead & cheekbones
  const bangCurves = hairStyle === 'zelda'
    ? [
        [V(0.0, 0.165, 0.04), V(-0.075, 0.14, 0.125), V(-0.135, 0.04, 0.12), V(-0.155, -0.14, 0.06), V(-0.15, -0.34, 0.02)],
        [V(0.0, 0.165, 0.04), V(0.075, 0.14, 0.125), V(0.135, 0.04, 0.12), V(0.155, -0.14, 0.06), V(0.15, -0.34, 0.02)],
        [V(-0.02, 0.162, 0.06), V(-0.105, 0.10, 0.115), V(-0.145, -0.06, 0.085), V(-0.14, -0.28, 0.04)],
        [V(0.02, 0.162, 0.06), V(0.105, 0.10, 0.115), V(0.145, -0.06, 0.085), V(0.14, -0.28, 0.04)],
      ]
    : [
        [V(-0.015, 0.168, 0.05), V(-0.068, 0.135, 0.132), V(-0.092, 0.055, 0.142), V(-0.082, -0.015, 0.134)],
        [V(0.01, 0.170, 0.05), V(0.045, 0.138, 0.138), V(0.078, 0.062, 0.142), V(0.095, -0.018, 0.126)],
        [V(-0.03, 0.164, 0.06), V(-0.025, 0.128, 0.146), V(-0.010, 0.068, 0.150)],
        [V(0.025, 0.164, 0.06), V(0.018, 0.126, 0.145), V(0.032, 0.072, 0.148)],
        [V(-0.04, 0.155, 0.03), V(-0.122, 0.095, 0.102), V(-0.142, -0.015, 0.092), V(-0.128, -0.125, 0.072)],
        [V(0.04, 0.155, 0.03), V(0.122, 0.095, 0.102), V(0.142, -0.015, 0.092), V(0.128, -0.125, 0.072)],
      ];

  for (const pts of bangCurves) {
    g.add(_buildHairRibbon(pts, 0.048, 0.008, mat, 10));
  }

  // Full radial crown-to-nape / shoulder ribbon locks (18 layered strands)
  const backLen = hairStyle === 'zelda' ? -0.44 : -0.18;
  for (let i = 0; i < 18; i++) {
    const frac = i / 17; // 0..1 around back & sides
    const ang = -Math.PI * 0.62 + frac * Math.PI * 1.24; // left side -> back -> right side
    const sx = Math.sin(ang);
    const sz = -Math.cos(ang);
    const wave = Math.sin(i * 1.9) * 0.018;
    const pts = [
      V(sx * 0.06, 0.168, sz * 0.05),
      V(sx * 0.158, 0.095, sz * 0.155),
      V(sx * 0.168 + wave, -0.035, sz * 0.168),
      V(sx * 0.155 - wave * 0.6, backLen, sz * (hairStyle === 'zelda' ? 0.185 : 0.145)),
    ];
    g.add(_buildHairRibbon(pts, 0.056, hairStyle === 'zelda' ? 0.022 : 0.012, mat, 10));
  }

  return g;
}

/**
 * V12 Single-Mesh Continuously Sculpted Humanoid Head:
 * Deforms a 48x36 single sphere mathematically for jawline, eye sockets, nose bridge,
 * cheekbones & lips with zero primitive seams, paired with 512px procedural face PBR + SSS + ribbon hair.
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

  // Build single seamless head mesh facing +Z, then rotate if faceDir === -1
  const headPivot = new THREE.Group();
  if (z < 0) headPivot.rotation.y = Math.PI;

  const geo = new THREE.SphereGeometry(0.158, 48, 36);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let zz = pos.getZ(i);

    // Normalized sphere direction before sculpting
    const len = Math.sqrt(x * x + y * y + zz * zz) || 1;
    const nx = x / len, ny = y / len, nz = zz / len;

    // Remap UV so +Z front is strictly centered at u=0.5 (matches getProceduralFacePBR!)
    const u = Math.atan2(nx, nz) / (Math.PI * 2) + 0.5;
    const v = 1.0 - Math.acos(_clamp01(ny * 0.5 + 0.5) * 2 - 1) / Math.PI;
    uv.setXY(i, u, v);

    // 1. Overall cranial proportion (narrower temple/jaw, deeper skull back)
    x *= 0.84;
    y *= 1.08;
    zz *= 0.94;

    // 2. Jawline taper (slimmer lower face & pointed chin)
    if (ny < 0.05) {
      const jawT = _clamp01((-ny + 0.05) / 0.95);
      const taper = 1.0 - jawT * (hairStyle === 'zelda' ? 0.42 : 0.34);
      x *= taper;
      if (nz > 0) {
        zz += Math.exp(-Math.pow((ny + 0.62) / 0.24, 2)) * Math.exp(-Math.pow(nx / 0.32, 2)) * 0.022;
      }
      // Elongate chin slightly
      y -= jawT * jawT * 0.022;
    }

    // Front-face anatomical sculpting (nz > 0.15)
    if (nz > 0.15) {
      const frontMask = THREE.MathUtils.smoothstep(nz, 0.15, 0.65);

      // 3. Brow ridge prominence
      const browBump = Math.exp(-Math.pow((ny - 0.24) / 0.10, 2)) * Math.exp(-Math.pow(nx / 0.52, 2));
      zz += browBump * 0.014 * frontMask;

      // 4. Recessed eye sockets (smooth Gaussian depressions)
      for (const s of [-1, 1]) {
        const sock = Math.exp(-Math.pow((nx - s * 0.31) / 0.14, 2) - Math.pow((ny - 0.08) / 0.11, 2));
        zz -= sock * 0.017 * frontMask;
      }

      // 5. Continuous sculpted nose bridge & tip
      const noseBridge = Math.exp(-Math.pow(nx / 0.085, 2)) * THREE.MathUtils.smoothstep(ny, -0.24, -0.02) * (1.0 - THREE.MathUtils.smoothstep(ny, 0.04, 0.24));
      const noseTip = Math.exp(-Math.pow(nx / 0.095, 2) - Math.pow((ny + 0.18) / 0.085, 2));
      zz += (noseBridge * 0.022 + noseTip * 0.026) * frontMask;

      // 6. Soft cheekbone fullness
      for (const s of [-1, 1]) {
        const cheek = Math.exp(-Math.pow((nx - s * 0.44) / 0.19, 2) - Math.pow((ny + 0.14) / 0.16, 2));
        zz += cheek * 0.012 * frontMask;
        x += s * cheek * 0.008 * frontMask;
      }

      // 7. Upper & lower lip protrusion + subtle mouth crease
      const upperLip = Math.exp(-Math.pow(nx / 0.20, 2) - Math.pow((ny + 0.36) / 0.052, 2));
      const lowerLip = Math.exp(-Math.pow(nx / 0.18, 2) - Math.pow((ny + 0.45) / 0.055, 2));
      const mouthCrease = Math.exp(-Math.pow(nx / 0.21, 2) - Math.pow((ny + 0.405) / 0.022, 2));
      zz += (upperLip * 0.013 + lowerLip * 0.011 - mouthCrease * 0.007) * frontMask;
    }

    pos.setXYZ(i, x, y, zz);
  }
  geo.computeVertexNormals();

  const facePBR = getProceduralFacePBR({ skinColor, eyeColor, browColor, hairStyle });
  const faceMat = createSkinSSSMaterial({
    color: skinColor,
    map: facePBR.map,
    bumpMap: facePBR.bumpMap,
    roughnessMap: facePBR.roughnessMap,
    bumpScale: 0.0035,
  });

  const headMesh = new THREE.Mesh(geo, faceMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // Smooth sculpted neck blending seamlessly below jaw
  const neckMat = createSkinSSSMaterial({ color: skinColor });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.074, 0.16, 18), neckMat);
  neck.position.set(0, -0.175, -0.018);
  headPivot.add(neck);

  // Pointed Hylian ears sculpted with smooth curved pinnae
  if (pointedEars) {
    for (const s of [-1, 1]) {
      const earPts = [
        new THREE.Vector3(s * 0.125, -0.015, -0.01),
        new THREE.Vector3(s * 0.162, 0.002, -0.028),
        new THREE.Vector3(s * 0.205, 0.026, -0.055),
      ];
      const earCurve = new THREE.CatmullRomCurve3(earPts);
      const earGeo = new THREE.TubeGeometry(earCurve, 10, 0.016, 8, false);
      const ep = earGeo.attributes.position;
      for (let i = 0; i < ep.count; i++) {
        const ex = Math.abs(ep.getX(i));
        const tEar = _clamp01((ex - 0.125) / 0.085);
        const sc = 1.0 - tEar * 0.78;
        ep.setY(i, ep.getY(i) * (0.85 + sc * 0.35));
      }
      earGeo.computeVertexNormals();
      const earMesh = new THREE.Mesh(earGeo, neckMat);
      headPivot.add(earMesh);
    }
  }

  // Layered curved ribbon hair (no primitive cones!)
  if (hairStyle !== 'weathered') {
    const hairGrp = createRibbonHair({ hairColor, hairStyle, faceDir: 1 });
    headPivot.add(hairGrp);
  }

  g.add(headPivot);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Creates a pleated woven cloth hood with inner dark shadow lining & linen texture.
 */
export function createWovenHood({ color = 0x183422, scale = 1.0 } = {}) {
  const g = new THREE.Group();
  const cloth = getProceduralClothPBR({ baseColor: color, type: 'linen' });
  const outerMat = new THREE.MeshStandardMaterial({
    map: cloth.map,
    bumpMap: cloth.bumpMap,
    bumpScale: 0.008,
    roughness: 0.90,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x070e09, roughness: 0.98, side: THREE.BackSide });

  const geo = new THREE.SphereGeometry(0.24, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.72);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Elongate hood peak backward (+Z in hood space) and add organic cloth folds/pleats
    const fold = Math.sin(Math.atan2(y, x) * 7.0 + z * 8.0) * 0.009;
    x = x * 1.02 + fold;
    y = y * 1.18 + fold * 0.6;
    z = z * 1.26 + (z > 0.05 ? z * 0.45 : 0);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  const shell = new THREE.Mesh(geo, outerMat);
  shell.position.set(0, 0.14, -0.10);
  shell.rotation.x = 0.22;
  shell.castShadow = true;

  const inner = new THREE.Mesh(geo, innerMat);
  inner.scale.setScalar(0.96);
  inner.position.copy(shell.position);
  inner.rotation.copy(shell.rotation);

  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.038, 12, 28, Math.PI * 1.32), outerMat);
  brim.position.set(0, 0.13, -0.25);
  brim.rotation.set(0.20, 0, -Math.PI * 0.16);

  g.add(shell, inner, brim);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Creates a pleated woven cape with subtle cloth drape curvature.
 */
export function createFlowingCape({ color = 0x162e1f, width = 0.96, length = 1.55 } = {}) {
  const cloth = getProceduralClothPBR({ baseColor: color, type: 'linen' });
  const mat = new THREE.MeshStandardMaterial({
    map: cloth.map,
    bumpMap: cloth.bumpMap,
    bumpScale: 0.009,
    roughness: 0.90,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const geo = new THREE.PlaneGeometry(width, length, 16, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = _clamp01((length * 0.5 - y) / length); // 0 at shoulders, 1 at hem
    // Flare hem outward + carve deep vertical pleats + gentle wind billow
    const flaredX = x * (0.68 + t * 0.52);
    const pleatZ = Math.sin(x * 16.0) * 0.045 * t + Math.pow(t, 1.5) * 0.24;
    pos.setXYZ(i, flaredX, y, -pleatZ);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Creates an articulated 5-finger hand (palm, thumb + 4 curled two-segment fingers)
 * with SSS skin or distressed leather PBR material.
 */
export function createArticulatedHand({
  color = 0xdcb48e,
  roughness = 0.62,
  metalness = 0.04,
  side = 1,
  curl = 0.28,
  scale = 1.0,
} = {}) {
  const g = new THREE.Group();
  let mat;
  if (metalness >= 0.10 || roughness <= 0.55) {
    const leather = getProceduralClothPBR({ baseColor: color, type: 'leather' });
    mat = new THREE.MeshStandardMaterial({
      map: leather.map,
      bumpMap: leather.bumpMap,
      bumpScale: 0.006,
      roughness,
      metalness,
    });
  } else {
    mat = createSkinSSSMaterial({ color });
  }

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.075, 14), mat);
  wrist.rotation.z = Math.PI * 0.5;
  wrist.position.set(-0.065, 0, 0);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 14), mat);
  palm.scale.set(1.38, 0.36, 1.06);
  palm.position.set(0.025, 0, 0);
  g.add(wrist, palm);

  const thumbGrp = new THREE.Group();
  thumbGrp.position.set(0.015, -0.006, side * 0.058);
  thumbGrp.rotation.set(0, -side * 0.58, curl * 0.45);
  const th1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0135, 0.042, 6, 10), mat);
  th1.rotation.z = -Math.PI * 0.5;
  th1.position.set(0.032, 0, 0);
  const th2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.034, 6, 10), mat);
  th2.rotation.z = -Math.PI * 0.5 + curl * 0.55;
  th2.position.set(0.072, 0.010, 0);
  thumbGrp.add(th1, th2);
  g.add(thumbGrp);

  const fingerLen = [0.052, 0.058, 0.054, 0.044];
  const fingerZ = [-0.046, -0.016, 0.015, 0.044];
  for (let i = 0; i < 4; i++) {
    const fGrp = new THREE.Group();
    fGrp.position.set(0.095, 0.002, side * fingerZ[i]);
    fGrp.rotation.y = side * (i - 1.5) * 0.06;
    const len1 = fingerLen[i];
    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, len1, 6, 10), mat);
    seg1.rotation.z = -Math.PI * 0.5 + curl;
    seg1.position.set(len1 * 0.55, Math.sin(curl) * len1 * 0.45, 0);
    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, len1 * 0.78, 6, 10), mat);
    seg2.rotation.z = -Math.PI * 0.5 + curl * 1.85;
    seg2.position.set(len1 * 1.15, Math.sin(curl) * len1 * 0.95 + Math.sin(curl * 1.8) * len1 * 0.35, 0);
    fGrp.add(seg1, seg2);
    g.add(fGrp);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * V12 Continuous Lathe-sculpted medieval tunic/armor torso with woven cloth/leather PBR,
 * anatomical chest/waist curve, belt, buckle, diagonal baldric & shoulder mantle/pauldrons.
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
  const cloth = getProceduralClothPBR({ baseColor: tunicColor, type: 'linen' });
  const mantleCloth = getProceduralClothPBR({ baseColor: mantleColor, type: 'linen' });
  const leather = getProceduralClothPBR({ baseColor: leatherColor, type: 'leather' });

  const tunicMat = armored
    ? new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.30, metalness: 0.84 })
    : new THREE.MeshStandardMaterial({ map: cloth.map, bumpMap: cloth.bumpMap, bumpScale: 0.007, roughness: 0.86, metalness: 0.04 });
  const mantleMat = new THREE.MeshStandardMaterial({
    map: mantleCloth.map, bumpMap: mantleCloth.bumpMap, bumpScale: 0.008, roughness: 0.90, metalness: 0.04,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    map: leather.map, bumpMap: leather.bumpMap, bumpScale: 0.006, roughness: 0.56, metalness: 0.14,
  });
  const buckleMat = new THREE.MeshStandardMaterial({ color: metalColor, roughness: 0.24, metalness: 0.90 });

  // Single continuous anatomical torso profile via LatheGeometry (hips -> waist -> ribcage -> shoulders -> collar)
  const profile = [
    new THREE.Vector2(0.225, -0.34),
    new THREE.Vector2(0.205, -0.18),
    new THREE.Vector2(0.182, -0.06),
    new THREE.Vector2(0.225, 0.14),
    new THREE.Vector2(0.252, 0.32),
    new THREE.Vector2(0.195, 0.42),
    new THREE.Vector2(0.105, 0.46),
  ];
  const torsoGeo = new THREE.LatheGeometry(profile, 24);
  torsoGeo.scale(1.12, 1.0, 0.76);
  torsoGeo.computeVertexNormals();
  const torsoMesh = new THREE.Mesh(torsoGeo, tunicMat);
  torsoMesh.castShadow = true;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.206, 0.214, 0.082, 22), leatherMat);
  belt.scale.set(1.08, 1.0, 0.78);
  belt.position.y = -0.10;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.068, 0.032), buckleMat);
  buckle.position.set(0, -0.10, 0.168);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.60, 0.026), leatherMat);
  strap.position.set(0, 0.16, 0.160);
  strap.rotation.z = -0.56;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.044, 10, 22), mantleMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.43, 0);

  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(
      new THREE.SphereGeometry(armored ? 0.138 : 0.116, 16, 12),
      armored ? tunicMat : mantleMat
    );
    sh.scale.set(1.18, 0.76, 0.90);
    sh.position.set(s * 0.255, 0.35, 0);
    g.add(sh);
  }

  g.add(torsoMesh, belt, buckle, strap, collar);
  g.scale.setScalar(scale);
  return g;
}
