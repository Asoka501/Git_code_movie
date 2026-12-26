// =========================================================================
// FULLSCREEN GPU GLSL RAYMARCHING & VOLUMETRIC CINEMA BACKDROP ENGINE
// 100% Pure Code WebGL — Zero External Assets
// =========================================================================

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform float uShotP;
uniform int uScene;
uniform vec2 uRes;
uniform float uFade;

// --- Fast deterministic 2D / 3D Noise & FBM ---
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

float ridgeFbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 6; i++) {
    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
    v += a * n * n;
    p = rot * p * 2.12 + vec2(4.2, 9.1);
    a *= 0.48;
  }
  return v;
}

// --- ACES Filmic Tone Mapping ---
vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// =========================================================================
// SCENE 1: ALPINE PEAKS & SEA OF CLOUDS (0:00 - 0:08)
// =========================================================================
vec3 sceneAlpine(vec2 uv, float t, float p) {
  vec3 sky = mix(vec3(0.68, 0.78, 0.84), vec3(0.28, 0.46, 0.62), smoothstep(0.35, 0.95, uv.y));
  float clTop = fbm(vec2(uv.x * 3.0 + t * 0.02, uv.y * 5.0));
  sky = mix(sky, vec3(0.88, 0.92, 0.96), smoothstep(0.45, 0.82, clTop) * smoothstep(0.45, 0.85, uv.y) * 0.45);

  vec3 col = sky;
  float pan = p * 0.16;

  // 4 Parallax Raymarched-style FBM Alpine Mountain Layers
  for (int layer = 0; layer < 4; layer++) {
    float fl = float(layer);
    float scale = 1.9 + fl * 1.15;
    float baseH = 0.54 - fl * 0.055;
    float px = (uv.x - 0.5) * scale + pan * (0.4 + fl * 0.25) + fl * 3.7;
    float h = baseH + (ridgeFbm(vec2(px, fl * 2.1)) - 0.42) * (0.28 - fl * 0.03);
    // Central alpine summit boost
    h += exp(-pow((uv.x - 0.52 + fl * 0.04) * 3.5, 2.0)) * (0.14 - fl * 0.02);

    if (uv.y < h) {
      float depth = h - uv.y;
      float detail = fbm(vec2(px * 6.0, uv.y * 18.0));
      float slope = (ridgeFbm(vec2(px + 0.015, fl * 2.1)) - ridgeFbm(vec2(px - 0.015, fl * 2.1))) * 18.0;
      float sunLit = smoothstep(-0.3, 0.6, slope + 0.25);

      vec3 rockDark = mix(vec3(0.09, 0.14, 0.19), vec3(0.05, 0.09, 0.13), fl / 3.0);
      vec3 rockLit  = vec3(0.24, 0.31, 0.36);
      vec3 mCol = mix(rockDark, rockLit, sunLit * (0.55 + 0.45 * detail));

      // Realistic alpine snow ridges near summits
      float snowMask = smoothstep(0.055, 0.006, depth - detail * 0.045) * smoothstep(0.46, 0.62, h);
      mCol = mix(mCol, mix(vec3(0.72, 0.82, 0.90), vec3(0.96, 0.98, 1.0), sunLit), snowMask * 0.92);

      // Aerial perspective haze per layer
      float fogAmt = clamp(0.62 - fl * 0.16, 0.08, 0.65);
      col = mix(mCol, vec3(0.62, 0.72, 0.79), fogAmt);
    }
  }

  // Thick volumetric drifting sea of clouds filling lower half
  float c1 = fbm(vec2(uv.x * 2.8 - t * 0.035, uv.y * 4.2 + t * 0.01));
  float c2 = fbm(vec2(uv.x * 5.2 + t * 0.025, uv.y * 7.5 - t * 0.015));
  float cloudBand = smoothstep(0.68, 0.14, uv.y + (c1 - 0.5) * 0.26);
  vec3 cloudCol = mix(vec3(0.42, 0.52, 0.60), vec3(0.90, 0.94, 0.97), smoothstep(0.25, 0.78, c1 * 0.65 + c2 * 0.35));
  col = mix(col, cloudCol, clamp(cloudBand * (0.65 + c1 * 0.55), 0.0, 0.94));
  return col;
}

// =========================================================================
// SCENE 2: HYRULE FIELD & DISTANT CASTLE VISTA (0:08 - 0:15)
// =========================================================================
vec3 sceneHyruleField(vec2 uv, float t, float p) {
  vec3 sky = mix(vec3(0.76, 0.86, 0.92), vec3(0.32, 0.56, 0.80), smoothstep(0.46, 0.98, uv.y));
  float cl = fbm(vec2(uv.x * 3.2 + t * 0.015, uv.y * 5.0));
  sky = mix(sky, vec3(0.97, 0.98, 1.0), smoothstep(0.48, 0.82, cl) * smoothstep(0.50, 0.92, uv.y) * 0.65);
  vec3 col = sky;

  // Distant snowy mountain range behind Hyrule Castle
  float farH = 0.54 + ridgeFbm(vec2(uv.x * 3.4 + 1.2, 0.5)) * 0.12;
  if (uv.y < farH) {
    float snow = smoothstep(0.05, 0.005, farH - uv.y);
    vec3 m = mix(vec3(0.38, 0.50, 0.62), vec3(0.88, 0.93, 0.97), snow * 0.85);
    col = mix(m, vec3(0.66, 0.78, 0.86), 0.48);
  }

  // Midground forested hills
  float hillH = 0.45 + fbm(vec2(uv.x * 4.5 + p * 0.08, 2.0)) * 0.11;
  if (uv.y < hillH) {
    float tex = fbm(vec2(uv.x * 26.0, uv.y * 34.0));
    vec3 forest = mix(vec3(0.11, 0.24, 0.11), vec3(0.26, 0.42, 0.18), tex);
    col = mix(forest, vec3(0.52, 0.66, 0.64), smoothstep(0.28, 0.54, uv.y) * 0.42);
  }

  // Sparkling lake moat around castle base
  if (uv.y < 0.445 && uv.y > 0.375) {
    float rip = sin(uv.x * 120.0 + t * 3.0) * 0.5 + 0.5;
    vec3 water = mix(vec3(0.22, 0.42, 0.54), vec3(0.68, 0.82, 0.90), rip * 0.35);
    col = mix(col, water, smoothstep(0.445, 0.42, uv.y) * smoothstep(0.375, 0.395, uv.y));
  }

  // Fast sweeping green foreground meadow with motion blur streaks
  float meadowH = 0.39 + sin(uv.x * 3.8 + 0.7) * 0.025 + fbm(vec2(uv.x * 5.0, 1.0)) * 0.03;
  if (uv.y < meadowH) {
    float persp = 1.0 / max(0.06, meadowH - uv.y + 0.05);
    float gx = (uv.x - 0.5) * persp * 0.55;
    float gy = persp * 0.35 - t * 3.4;
    float blades = fbm(vec2(gx * 8.0, gy * 1.4));
    float sunPatch = smoothstep(0.35, 0.75, fbm(vec2(gx * 0.9, gy * 0.3)));
    vec3 grass = mix(vec3(0.16, 0.29, 0.11), vec3(0.44, 0.58, 0.22), blades * 0.65 + sunPatch * 0.45);
    // Warm golden sunlight wash
    grass *= mix(vec3(0.82, 0.90, 0.75), vec3(1.15, 1.08, 0.82), smoothstep(0.0, 0.4, uv.y));
    col = grass;
  }
  return col;
}

// =========================================================================
// SCENE 3: DEEP DEKU FOREST & VOLUMETRIC GOD RAYS (0:15 - 0:27)
// =========================================================================
vec3 sceneDeepForest(vec2 uv, float t, float p) {
  // Deep mossy emerald atmospheric gradient
  vec3 col = mix(vec3(0.03, 0.06, 0.04), vec3(0.10, 0.19, 0.11), smoothstep(0.05, 0.85, uv.y));
  float canopyGap = fbm(vec2(uv.x * 4.5 + p * 0.15, uv.y * 3.0));
  col += vec3(0.18, 0.32, 0.16) * smoothstep(0.55, 0.9, canopyGap) * smoothstep(0.35, 0.95, uv.y);

  // Diagonal volumetric god rays streaming through canopy
  float rayCoord = uv.x * 5.2 + uv.y * 2.1 - t * 0.06;
  float rays = pow(0.5 + 0.5 * sin(rayCoord * 3.5), 3.0) * fbm(vec2(rayCoord * 1.6, uv.y * 2.0 - t * 0.12));
  float rayFade = smoothstep(0.08, 0.75, uv.y) * smoothstep(1.0, 0.25, abs(uv.x - 0.5) * 1.7);
  col += vec3(0.62, 0.84, 0.48) * rays * rayFade * 0.65;

  // Forest floor mossy carpet with dappled light
  if (uv.y < 0.30) {
    float d = 1.0 / max(0.05, 0.32 - uv.y);
    float n = fbm(vec2((uv.x - 0.5) * d * 1.4, d * 0.6 - p * 1.8));
    vec3 floorCol = mix(vec3(0.05, 0.08, 0.04), vec3(0.18, 0.26, 0.11), n);
    float dapple = smoothstep(0.55, 0.82, fbm(vec2(uv.x * 6.0, uv.y * 12.0)));
    floorCol += vec3(0.22, 0.30, 0.14) * dapple * 0.45;
    col = mix(col, floorCol, smoothstep(0.30, 0.22, uv.y));
  }
  return col;
}

// =========================================================================
// SCENE 4: FOREST WATERFALL & MIST (0:27 - 0:31)
// =========================================================================
vec3 sceneWaterfall(vec2 uv, float t, float p) {
  vec3 col = mix(vec3(0.05, 0.10, 0.07), vec3(0.28, 0.38, 0.26), smoothstep(0.15, 0.9, uv.y));
  // Sunlit right foliage glow
  col += vec3(0.45, 0.48, 0.28) * smoothstep(0.65, 1.0, uv.x) * smoothstep(0.2, 0.9, uv.y) * 0.65;

  // Cascading white waterfall curtain in center-right
  float wfMask = smoothstep(0.36, 0.44, uv.x) * smoothstep(0.79, 0.70, uv.x) * smoothstep(0.20, 0.32, uv.y);
  float stream1 = fbm(vec2(uv.x * 26.0, uv.y * 4.5 + t * 2.8));
  float stream2 = fbm(vec2(uv.x * 52.0, uv.y * 7.0 + t * 4.2));
  vec3 wfCol = mix(vec3(0.54, 0.68, 0.72), vec3(0.95, 0.98, 1.0), smoothstep(0.32, 0.78, stream1 * 0.6 + stream2 * 0.4));
  col = mix(col, wfCol, wfMask * 0.92);

  // Rising spray mist at waterfall base
  float mist = fbm(vec2(uv.x * 4.5 - t * 0.12, uv.y * 6.0 - t * 0.35));
  float mistBand = exp(-pow((uv.y - 0.26) * 8.5, 2.0)) * smoothstep(0.25, 0.55, uv.x) * smoothstep(0.9, 0.58, uv.x);
  col = mix(col, vec3(0.84, 0.90, 0.92), mistBand * (0.45 + mist * 0.55));

  // Reflective pond & dark mossy bank
  if (uv.y < 0.24) {
    float rip = sin(uv.x * 90.0 + t * 2.6) * 0.5 + 0.5;
    vec3 bank = mix(vec3(0.05, 0.08, 0.05), vec3(0.18, 0.25, 0.22), rip * 0.35 * smoothstep(0.35, 0.75, uv.x));
    col = mix(col, bank, smoothstep(0.24, 0.17, uv.y));
  }
  return col;
}

// =========================================================================
// SCENE 5: BLOOD MOON & CRIMSON CLOUDS (0:31 - 0:36)
// =========================================================================
vec3 sceneBloodMoon(vec2 uv, float t, float p) {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 moonPos = vec2(0.68, 0.68);
  vec2 d = (uv - moonPos) * vec2(aspect, 1.0);
  float dist = length(d);

  // Deep blood-night sky gradient
  vec3 col = mix(vec3(0.14, 0.02, 0.02), vec3(0.02, 0.01, 0.02), smoothstep(0.12, 0.92, uv.y));

  // Fiery crimson clouds illuminated by the Blood Moon
  float c1 = fbm(vec2(uv.x * 3.4 + t * 0.025, uv.y * 4.2 - t * 0.012));
  float c2 = fbm(vec2(uv.x * 7.0 - t * 0.02, uv.y * 8.0));
  float moonGlow = exp(-dist * 3.4);
  vec3 cloudCol = mix(vec3(0.22, 0.03, 0.02), vec3(0.95, 0.18, 0.09), moonGlow * 1.25);
  col += cloudCol * smoothstep(0.34, 0.78, c1 * 0.7 + c2 * 0.3) * 0.85;

  // Blood Moon disc with lunar maria craters + fiery corona
  float disc = smoothstep(0.088, 0.082, dist);
  float crater = fbm(d * 26.0 + vec2(1.4, 2.8));
  vec3 moonTex = mix(vec3(0.75, 0.18, 0.10), vec3(1.0, 0.68, 0.45), smoothstep(0.3, 0.78, crater));
  // Subtle wisp of cloud crossing moon face
  float wisp = smoothstep(0.48, 0.8, fbm(vec2(uv.x * 6.0 + t * 0.04, uv.y * 6.0)));
  col = mix(col, moonTex * (1.0 - wisp * 0.45), disc);
  col += vec3(1.0, 0.24, 0.12) * exp(-dist * 7.5) * 0.75;
  return col;
}

// =========================================================================
// SCENE 6: ANCIENT PROPHECY BOOK / DARKNESS (0:36 - 0:59)
// =========================================================================
vec3 sceneDarkFire(vec2 uv, float t, float p) {
  float flick = 0.85 + 0.15 * sin(t * 11.0) * cos(t * 17.0);
  float n = fbm(vec2(uv.x * 4.0, uv.y * 4.0 - t * 0.35));
  vec3 col = mix(vec3(0.02, 0.01, 0.01), vec3(0.18, 0.05, 0.02), n * flick * smoothstep(0.9, 0.1, length(uv - 0.5)));
  return col;
}

// =========================================================================
// SCENE 7: GOLDEN HIGHLANDS & ROCKS (1:11 - 1:15)
// =========================================================================
vec3 sceneHighlands(vec2 uv, float t, float p) {
  vec3 sky = mix(vec3(0.72, 0.79, 0.85), vec3(0.32, 0.48, 0.66), smoothstep(0.58, 0.98, uv.y));
  float cl = fbm(vec2(uv.x * 4.0 + t * 0.02, uv.y * 6.0));
  sky = mix(sky, vec3(0.95, 0.96, 0.98), smoothstep(0.5, 0.8, cl) * smoothstep(0.6, 0.95, uv.y) * 0.65);
  vec3 col = sky;

  float horizon = 0.60 + fbm(vec2(uv.x * 3.5 + p * 0.08, 1.0)) * 0.08;
  if (uv.y < horizon) {
    float d = 1.0 / max(0.04, horizon - uv.y + 0.03);
    float tx = (uv.x - 0.5) * d * 0.7 + p * 0.25;
    float ty = d * 0.5;
    float grass = fbm(vec2(tx * 4.5, ty * 4.5));
    vec3 golden = mix(vec3(0.32, 0.24, 0.13), vec3(0.68, 0.56, 0.34), grass);
    col = mix(golden, vec3(0.64, 0.66, 0.68), smoothstep(0.38, 0.64, uv.y) * 0.48);
  }
  return col;
}

// =========================================================================
// SCENE 8: GLOWING BLUE MUSHROOM CAVE (1:15 - 1:19)
// =========================================================================
vec3 sceneCave(vec2 uv, float t, float p) {
  vec3 col = vec3(0.01, 0.02, 0.035);
  float rock = fbm(vec2(uv.x * 5.0, uv.y * 5.0));
  col += vec3(0.02, 0.08, 0.12) * smoothstep(0.45, 0.8, rock) * smoothstep(0.2, 0.7, uv.y);
  // Warm torch glow in center
  float torchD = length((uv - vec2(0.53, 0.48)) * vec2(1.7, 1.0));
  col += vec3(1.0, 0.66, 0.28) * exp(-torchD * 5.5) * (0.88 + 0.12 * sin(t * 14.0));
  // Wet reflective cave floor with cyan shimmer
  if (uv.y < 0.32) {
    float rip = sin(uv.x * 95.0 + t * 2.2) * 0.5 + 0.5;
    col += vec3(0.06, 0.32, 0.45) * rip * smoothstep(0.32, 0.12, uv.y) * 0.45;
  }
  return col;
}

// =========================================================================
// SCENE 9: VOLCANIC LAVA FIELDS "POWER" (1:27 - 1:32)
// =========================================================================
vec3 sceneLava(vec2 uv, float t, float p) {
  vec3 col = mix(vec3(0.06, 0.02, 0.02), vec3(0.18, 0.05, 0.04), smoothstep(0.2, 0.75, uv.y));
  // Billowing volcanic smoke backlit by magma
  float sm = fbm(vec2(uv.x * 3.5 - t * 0.08, uv.y * 4.5 - t * 0.16));
  col += vec3(0.75, 0.18, 0.08) * smoothstep(0.35, 0.78, sm) * smoothstep(0.15, 0.65, uv.y) * 0.55;
  // Glowing lava vents & molten cracks on dark basalt ground
  if (uv.y < 0.45) {
    float d = 1.0 / max(0.05, 0.48 - uv.y);
    float n = ridgeFbm(vec2((uv.x - 0.5) * d * 0.7, d * 0.45 - t * 0.25));
    float magma = smoothstep(0.74, 0.94, n);
    vec3 basalt = vec3(0.06, 0.04, 0.04) * (0.6 + 0.4 * n);
    vec3 glow = mix(vec3(0.95, 0.18, 0.02), vec3(1.0, 0.78, 0.22), smoothstep(0.84, 0.96, n));
    col = mix(col, mix(basalt, glow, magma), smoothstep(0.45, 0.34, uv.y));
  }
  return col;
}

// =========================================================================
// SCENE 10: CYAN UNDERGROUND SHRINE (1:35 - 1:43)
// =========================================================================
vec3 sceneShrine(vec2 uv, float t, float p) {
  vec3 col = mix(vec3(0.01, 0.04, 0.07), vec3(0.02, 0.08, 0.12), smoothstep(0.1, 0.85, uv.y));
  // Swirling cyan ground mist
  float m1 = fbm(vec2(uv.x * 3.8 + t * 0.07, uv.y * 6.5 - t * 0.04));
  float m2 = fbm(vec2(uv.x * 7.2 - t * 0.05, uv.y * 9.0));
  float mistBand = smoothstep(0.42, 0.08, uv.y + (m1 - 0.5) * 0.14);
  vec3 mistCol = mix(vec3(0.04, 0.24, 0.34), vec3(0.32, 0.82, 0.96), smoothstep(0.35, 0.82, m1 * 0.65 + m2 * 0.35));
  col = mix(col, mistCol, mistBand * 0.82);
  // Center shrine gate ambient glow
  float gateD = length((uv - vec2(0.5, 0.52)) * vec2(1.4, 1.0));
  col += vec3(0.12, 0.68, 0.88) * exp(-gateD * 4.5) * 0.42;
  return col;
}

// =========================================================================
// SCENE 11: TWILIGHT CLIFF HERO SILHOUETTE (1:43 - 1:47)
// =========================================================================
vec3 sceneTwilightCliff(vec2 uv, float t, float p) {
  vec3 col = mix(vec3(0.56, 0.72, 0.80), vec3(0.18, 0.34, 0.46), smoothstep(0.28, 0.96, uv.y));
  float cl = fbm(vec2(uv.x * 2.6 + t * 0.02, uv.y * 4.5));
  col = mix(col, vec3(0.76, 0.86, 0.90), smoothstep(0.45, 0.82, cl) * 0.32);
  return col;
}

// =========================================================================
// SCENE 12: SKY ISLANDS ABOVE TOWERING CLOUDS (1:51 - 1:59)
// =========================================================================
vec3 sceneSkyIslands(vec2 uv, float t, float p) {
  // Brilliant azure sky + warm sunlit cumulus horizon
  vec3 col = mix(vec3(0.84, 0.86, 0.84), vec3(0.26, 0.52, 0.76), smoothstep(0.22, 0.96, uv.y));
  // Towering sunlit volumetric cumulus cloud sea
  float c1 = fbm(vec2(uv.x * 3.0 + t * 0.02, uv.y * 3.8 - p * 0.06));
  float c2 = fbm(vec2(uv.x * 6.5 - t * 0.015, uv.y * 7.2));
  float cHeight = 0.72 + (c1 - 0.5) * 0.28;
  float inCloud = smoothstep(cHeight + 0.08, cHeight - 0.14, uv.y);
  float lit = smoothstep(0.32, 0.76, c1 * 0.6 + c2 * 0.4 + (uv.y - 0.35) * 0.5);
  vec3 shadowC = vec3(0.36, 0.44, 0.52);
  vec3 brightC = vec3(1.0, 0.95, 0.85);
  col = mix(col, mix(shadowC, brightC, lit), inCloud * 0.88);
  // Warm golden sunbeam streaming from upper-left
  float sunD = length((uv - vec2(0.38, 0.76)) * vec2(1.4, 1.0));
  col += vec3(1.0, 0.92, 0.72) * exp(-sunD * 3.2) * 0.45;
  return col;
}

// =========================================================================
// SCENE 13: TEAL EMERALD TITLE BACKDROP (2:00 - 2:18)
// =========================================================================
vec3 sceneTitle(vec2 uv, float t, float p) {
  vec3 col = vec3(0.008, 0.015, 0.018);
  float glowD = length((uv - vec2(0.5, 0.18)) * vec2(1.1, 1.8));
  float mist = fbm(vec2(uv.x * 3.5 + t * 0.03, uv.y * 4.5 - t * 0.02));
  col += vec3(0.06, 0.32, 0.36) * exp(-glowD * 2.8) * (0.65 + 0.35 * mist) * smoothstep(0.0, 0.25, p);
  // Diagonal soft teal-white aurora beam from top-left
  float diag = exp(-pow((uv.x * 0.6 + uv.y * 0.8 - 0.78) * 5.0, 2.0));
  col += vec3(0.14, 0.38, 0.42) * diag * mist * 0.32 * smoothstep(0.15, 0.5, p);
  return col;
}

void main() {
  vec2 uv = vUv;
  vec3 col = vec3(0.0);

  if (uScene == 1) col = sceneAlpine(uv, uTime, uShotP);
  else if (uScene == 2) col = sceneHyruleField(uv, uTime, uShotP);
  else if (uScene == 3) col = sceneDeepForest(uv, uTime, uShotP);
  else if (uScene == 4) col = sceneWaterfall(uv, uTime, uShotP);
  else if (uScene == 5) col = sceneBloodMoon(uv, uTime, uShotP);
  else if (uScene == 6) col = sceneDarkFire(uv, uTime, uShotP);
  else if (uScene == 7) col = sceneHighlands(uv, uTime, uShotP);
  else if (uScene == 8) col = sceneCave(uv, uTime, uShotP);
  else if (uScene == 9) col = sceneLava(uv, uTime, uShotP);
  else if (uScene == 10) col = sceneShrine(uv, uTime, uShotP);
  else if (uScene == 11) col = sceneTwilightCliff(uv, uTime, uShotP);
  else if (uScene == 12) col = sceneSkyIslands(uv, uTime, uShotP);
  else col = sceneTitle(uv, uTime, uShotP);

  // ACES filmic tone mapping
  col = aces(col * 1.12);

  // Cinema vignette + subtle organic film grain
  float dist = length(uv - 0.5);
  col *= 1.0 - smoothstep(0.34, 0.92, dist) * 0.42;
  float grain = (hash21(uv * 900.0 + fract(uTime * 23.7)) - 0.5) * 0.028;
  col = max(vec3(0.0), col + grain);
  col *= (1.0 - uFade);

  gl_FragColor = vec4(col, 1.0);
}
`;

export class GLBackdrop {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL not available');
    this.gl = gl;

    const vs = this._compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this._compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog));
    }
    this.prog = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.uTime = gl.getUniformLocation(prog, 'uTime');
    this.uShotP = gl.getUniformLocation(prog, 'uShotP');
    this.uScene = gl.getUniformLocation(prog, 'uScene');
    this.uRes = gl.getUniformLocation(prog, 'uRes');
    this.uFade = gl.getUniformLocation(prog, 'uFade');
  }

  _compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render(t, shotP, sceneId, fade) {
    const gl = this.gl;
    gl.uniform1f(this.uTime, t);
    gl.uniform1f(this.uShotP, shotP);
    gl.uniform1i(this.uScene, sceneId);
    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uFade, fade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
