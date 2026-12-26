import * as THREE from 'three';
import {
  makeGlowTex,
  makeAnamorphicFlareTex,
  makeBarkTextures,
  makeForestFloorTexture,
  makeMarbleFloorTextures,
  makeStainedGlassTexture,
  makeTriforceBumpTexture,
  makeShrineRuneTexture,
  makeProphecyTabletTexture,
} from './textures.js';

// =========================================================================
// PROCEDURAL NOISE & TERRAIN BUILDERS
// =========================================================================
function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}
function valueNoise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
}
function fbm2(x, y, oct = 5) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += a * valueNoise2(x * f, y * f);
    f *= 2.04; a *= 0.5;
  }
  return v;
}
function ridge2(x, y, oct = 5) {
  let v = 0, a = 0.55, f = 1;
  for (let i = 0; i < oct; i++) {
    const n = 1.0 - Math.abs(valueNoise2(x * f, y * f) * 2.0 - 1.0);
    v += a * n * n;
    f *= 2.1; a *= 0.5;
  }
  return v;
}

// High-detail FBM alpine mountain range with slope & altitude snow shading
function createMountainRange({ width = 140, depth = 70, segX = 110, segZ = 56, maxH = 26, snowAlt = 11.5, seed = 0 }) {
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const nx = (x / width) * 2.0; // -1..1
    const nz = (z / depth) * 2.0; // -1..1
    const edgeFalloff = Math.max(0, 1 - Math.pow(nz, 2) * 1.15) * Math.max(0.15, 1 - Math.pow(nx, 4) * 0.85);
    const r = ridge2(x * 0.048 + seed, z * 0.052 + seed * 1.7, 5);
    const detail = fbm2(x * 0.18 + seed * 3, z * 0.18, 3) * 2.2;
    // Create dramatic central pass & flanking peaks
    const pass = 0.58 + 0.42 * Math.min(1, Math.abs(nx) * 2.1);
    const h = Math.max(-1.5, (r * maxH * pass + detail) * edgeFalloff - 1.5);
    pos.setY(i, h);
  }
  geo.computeVertexNormals();

  // Altitude + slope-aware vertex colors (dark slate rock, pine shadow, alpine snow)
  const norm = geo.attributes.normal;
  const cols = new Float32Array(pos.count * 3);
  const cRock = new THREE.Color(0x1e2c3a);
  const cSlate = new THREE.Color(0x36495c);
  const cSnow = new THREE.Color(0xe6eff6);
  const cForest = new THREE.Color(0x1b3022);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const slope = norm.getY(i); // 1 = flat, 0 = vertical cliff
    tmp.copy(cRock).lerp(cSlate, Math.max(0, Math.min(1, (y - 3) / 14)));
    if (y < snowAlt * 0.65 && slope > 0.62) {
      tmp.lerp(cForest, (slope - 0.62) * 1.6);
    }
    const snowFactor = Math.max(0, Math.min(1, (y - snowAlt + (slope - 0.55) * 9.0) / 4.5));
    tmp.lerp(cSnow, snowFactor * 0.94);
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.04 });
  return new THREE.Mesh(geo, mat);
}

// Articulated galloping horse + cloaked rider (no capsule-stack look)
function createDetailedHorseRider({ horseCol = 0x2a1d15, cloakCol = 0x1d4d2c, accentCol = 0xd4af37, hasShield = true }) {
  const grp = new THREE.Group();
  const hMat = new THREE.MeshStandardMaterial({ color: horseCol, roughness: 0.72, metalness: 0.08 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.85 });
  const riderMat = new THREE.MeshStandardMaterial({ color: 0x1e2820, roughness: 0.78 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: cloakCol, roughness: 0.82, side: THREE.DoubleSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: accentCol, metalness: 0.88, roughness: 0.22 });

  // Horse torso (chest + barrel + hindquarters)
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.30, 0.78, 8, 12), hMat);
  barrel.rotation.z = Math.PI * 0.5;
  barrel.position.set(0, 1.08, 0);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.33, 10, 10), hMat);
  chest.position.set(0.42, 1.12, 0);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), hMat);
  rump.position.set(-0.44, 1.10, 0);
  grp.add(barrel, chest, rump);

  // Curved neck + head + ears + mane
  const neckGrp = new THREE.Group();
  neckGrp.position.set(0.56, 1.24, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.72, 10), hMat);
  neck.position.set(0.18, 0.28, 0); neck.rotation.z = -0.58;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 8), hMat);
  head.position.set(0.46, 0.46, 0); head.rotation.z = -2.18;
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.07), maneMat);
  mane.position.set(0.06, 0.34, 0); mane.rotation.z = -0.58;
  for (const ez of [-0.07, 0.07]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), hMat);
    ear.position.set(0.34, 0.68, ez);
    neckGrp.add(ear);
  }
  neckGrp.add(neck, head, mane);
  grp.add(neckGrp);

  // Flowing tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.72, 7), maneMat);
  tail.position.set(-0.84, 0.96, 0);
  tail.rotation.z = 0.78;
  grp.add(tail);

  // 4 Articulated legs (upper + lower pivot)
  const legs = [];
  const legSpecs = [
    [0.44, 0.94, 0.18, 0], [0.44, 0.94, -0.18, 1.2],
    [-0.44, 0.94, 0.18, Math.PI], [-0.44, 0.94, -0.18, Math.PI + 1.2],
  ];
  for (const [lx, ly, lz, ph] of legSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.48, 7), hMat);
    upper.position.y = -0.24;
    const knee = new THREE.Group();
    knee.position.y = -0.46;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.48, 7), hMat);
    lower.position.y = -0.24;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.08, 7), maneMat);
    hoof.position.y = -0.48;
    knee.add(lower, hoof);
    pivot.add(upper, knee);
    grp.add(pivot);
    legs.push({ pivot, knee, ph });
  }

  // Rider (torso, head, windswept layered cloak, sword/shield or bow)
  const riderGrp = new THREE.Group();
  riderGrp.position.set(-0.02, 1.38, 0);
  const rTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.56, 8), riderMat);
  rTorso.position.y = 0.28; rTorso.rotation.z = -0.18;
  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), riderMat);
  rHead.position.set(0.06, 0.68, 0);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 8), cloakMat);
  hood.position.set(-0.06, 0.72, 0); hood.rotation.z = 0.85;
  const cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95, 4, 6), cloakMat);
  cloak.position.set(-0.38, 0.32, 0);
  cloak.rotation.y = Math.PI * 0.5;
  cloak.rotation.x = 0.55;
  riderGrp.add(rTorso, rHead, hood, cloak);

  if (hasShield) {
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0x22467c, metalness: 0.7, roughness: 0.3 }));
    shield.rotation.z = Math.PI * 0.5;
    shield.position.set(-0.14, 0.38, 0.12);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6), goldMat);
    hilt.position.set(-0.12, 0.58, -0.08); hilt.rotation.z = 0.45;
    riderGrp.add(shield, hilt);
  } else {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 6, 14, Math.PI * 1.15), goldMat);
    bow.position.set(-0.14, 0.42, 0.08); bow.rotation.z = 0.4;
    riderGrp.add(bow);
  }
  grp.add(riderGrp);

  grp.userData = { legs, neckGrp, tail, cloak, riderGrp };
  return grp;
}

function animateHorseRider(grp, t, phase = 0) {
  const { legs, neckGrp, tail, cloak } = grp.userData;
  const g = t * 10.5 + phase;
  grp.position.y = Math.abs(Math.sin(g)) * 0.14;
  grp.rotation.z = Math.sin(g) * 0.045;
  neckGrp.rotation.z = Math.sin(g - 0.6) * 0.12;
  tail.rotation.z = 0.85 + Math.sin(g * 1.2) * 0.22;
  cloak.rotation.x = 0.58 + Math.sin(g * 1.5) * 0.18;
  for (const l of legs) {
    const s = Math.sin(g + l.ph);
    l.pivot.rotation.z = s * 0.65;
    l.knee.rotation.z = Math.max(0, -s) * 0.85;
  }
}

// Detailed multi-spire Hyrule Castle silhouette
function createHeroicCastle() {
  const castle = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x455866, roughness: 0.84 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x26394c, roughness: 0.68, metalness: 0.25 });
  const winGlow = new THREE.MeshBasicMaterial({ color: 0xffe299 });

  // Citadel foundation & tiered walls
  const base = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 9), stone);
  base.position.y = 2.25;
  const midKeep = new THREE.Mesh(new THREE.BoxGeometry(9.5, 7.5, 6.5), stone);
  midKeep.position.y = 6.2;
  castle.add(base, midKeep);

  // Main towering spires
  const spires = [
    [0, 16.5, 0, 2.5, 6.8],
    [-4.8, 12.2, 1.2, 1.8, 5.2], [4.8, 12.2, 1.2, 1.8, 5.2],
    [-7.6, 8.6, 2.2, 1.4, 4.0], [7.6, 8.6, 2.2, 1.4, 4.0],
    [-2.8, 14.0, -2.0, 1.5, 4.8], [2.8, 14.0, -2.0, 1.5, 4.8],
  ];
  for (const [x, h, z, w, rh] of spires) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.72, w * 0.84, h, 8), stone);
    t.position.set(x, h * 0.5, z);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(w * 0.92, rh, 8), roof);
    sp.position.set(x, h + rh * 0.5, z);
    castle.add(t, sp);
    // Warm lit window slits
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 1.1), winGlow);
    wl.position.set(x, h * 0.72, z + w * 0.76);
    castle.add(wl);
  }
  return castle;
}

// Intricate Master Sword (beveled blade + fuller ridge + winged blue guard + Triforce jewel)
function createMasterSword(flareTex) {
  const sword = new THREE.Group();

  // Steel blade with central ridge
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.20, 0); bladeShape.lineTo(0.20, 0);
  bladeShape.lineTo(0.15, 4.0); bladeShape.lineTo(0, 4.95); bladeShape.lineTo(-0.15, 4.0);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 3,
  });
  bladeGeo.center();
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f0fa, metalness: 0.98, roughness: 0.09, clearcoat: 1.0, clearcoatRoughness: 0.08,
  });
  const blade = new THREE.Mesh(bladeGeo, steelMat);
  blade.position.y = 1.85;

  // Central fuller & golden Triforce engraving at ricasso
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 3.6, 0.16), steelMat);
  ridge.position.y = 1.55;
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xffd552, metalness: 0.96, roughness: 0.14, clearcoat: 1.0 });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), goldMat);
  gem.scale.set(0.85, 1.35, 0.55);
  gem.position.set(0, -0.58, 0.12);

  // Winged royal-blue crossguard
  const guardMat = new THREE.MeshPhysicalMaterial({ color: 0x264488, metalness: 0.84, roughness: 0.22, clearcoat: 0.8 });
  const guardCore = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.34, 0.24), guardMat);
  guardCore.position.y = -0.60;
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 4), guardMat);
    wing.position.set(side * 0.62, -0.44, 0);
    wing.rotation.z = -side * 1.18;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), guardMat);
    tip.position.set(side * 0.95, -0.18, 0);
    tip.rotation.z = -side * 0.55;
    sword.add(wing, tip);
  }

  // Leather-wrapped grip + golden pommel
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x193828, roughness: 0.72 });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 1.15, 12), gripMat);
  grip.position.y = -1.32;
  for (let i = 0; i < 6; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.018, 6, 12), goldMat);
    wrap.rotation.x = Math.PI * 0.5;
    wrap.position.y = -0.88 - i * 0.17;
    sword.add(wrap);
  }
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), goldMat);
  pommel.scale.set(1, 1.35, 0.85);
  pommel.position.y = -1.96;

  // Anamorphic glint sprite riding up the blade
  const glint = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.75),
    new THREE.MeshBasicMaterial({ map: flareTex, color: 0xb8ecff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  glint.position.set(0.04, 2.2, 0.22);

  sword.add(blade, ridge, guardCore, gem, grip, pommel, glint);
  sword.userData = { glint };
  return sword;
}

// =========================================================================
// BUILD ALL 13 CINEMATIC SCENE GROUPS
// =========================================================================
export function buildWorld(scene) {
  const bokehTex = makeGlowTex();
  const flareTex = makeAnamorphicFlareTex('#ffffff', '#7ad8ff');
  const goldFlareTex = makeAnamorphicFlareTex('#fffbe0', '#ffd260');

  // --- GLSL Volumetric Sky Dome ---
  const skyUniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color(0x0b1622) },
    uMid: { value: new THREE.Color(0x2d4a5d) },
    uBot: { value: new THREE.Color(0x88a4b2) },
    uCloudMix: { value: 0.55 },
    uMoonMix: { value: 0.0 },
    uSunDir: { value: new THREE.Vector3(0.3, 0.28, -0.9).normalize() },
    uSunMix: { value: 0.6 },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(170, 40, 28),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime, uCloudMix, uMoonMix, uSunMix;
        uniform vec3 uTop, uMid, uBot, uSunDir;
        varying vec3 vDir;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
        }
        float fbm(vec2 p){
          float v = 0.0, a = 0.5;
          for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.04; a *= 0.5; }
          return v;
        }
        void main(){
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uBot, uMid, smoothstep(0.32, 0.56, h));
          col = mix(col, uTop, smoothstep(0.56, 0.96, h));

          // Atmospheric sun glow
          float sunD = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.86, 0.62) * pow(sunD, 14.0) * 0.55 * uSunMix;
          col += vec3(1.0, 0.96, 0.85) * smoothstep(0.996, 0.999, sunD) * 1.4 * uSunMix;

          // Multi-layer FBM volumetric clouds
          vec2 uv = vDir.xz / (max(vDir.y, 0.05) + 0.34);
          float cl1 = fbm(uv * 2.0 + vec2(uTime * 0.016, uTime * 0.008));
          float cl2 = fbm(uv * 4.2 - vec2(uTime * 0.01, -uTime * 0.006));
          float cl = cl1 * 0.72 + cl2 * 0.28;
          float cloudAlpha = smoothstep(0.42, 0.78, cl) * uCloudMix * smoothstep(0.35, 0.64, h);
          vec3 cloudCol = mix(vec3(0.88, 0.92, 0.97), vec3(0.92, 0.20, 0.16), uMoonMix);
          cloudCol += vec3(0.25, 0.18, 0.1) * pow(sunD, 6.0) * uSunMix;
          col = mix(col, cloudCol, cloudAlpha * 0.62);

          // Blood Moon disc + crimson corona + craters
          if (uMoonMix > 0.01) {
            vec3 moonDir = normalize(vec3(0.20, 0.23, -0.95));
            float d = dot(normalize(vDir), moonDir);
            float disc = smoothstep(0.985, 0.9875, d);
            float halo = pow(max(d, 0.0), 16.0);
            float corona = pow(max(d, 0.0), 60.0);
            float crater = fbm(vDir.xy * 22.0);
            col += vec3(0.95, 0.16, 0.10) * halo * 0.95 * uMoonMix;
            col += vec3(1.0, 0.48, 0.28) * corona * 0.75 * uMoonMix;
            col = mix(col, vec3(1.0, 0.36, 0.20) * (0.65 + 0.45 * crater), disc * uMoonMix);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  scene.add(skyDome);

  // Lighting rig
  const keyLight = new THREE.DirectionalLight(0xfff1cf, 2.4);
  keyLight.position.set(16, 22, 12);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x78b8ff, 1.4);
  rimLight.position.set(-16, 10, -14);
  scene.add(rimLight);
  const ambLight = new THREE.AmbientLight(0x3a4a5e, 1.05);
  scene.add(ambLight);

  // Ambient floating bokeh particles (2,400)
  const P_COUNT = 2400;
  const pPos = new Float32Array(P_COUNT * 3);
  const pSpd = new Float32Array(P_COUNT);
  for (let i = 0; i < P_COUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 64;
    pPos[i * 3 + 1] = Math.random() * 22 - 1;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 54 - 6;
    pSpd[i] = 0.5 + Math.random() * 1.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.28, map: bokehTex, color: 0xffe8a8, transparent: true, opacity: 0.72,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // Scene Groups
  const grpAlpine = new THREE.Group();
  const grpField = new THREE.Group();
  const grpForest = new THREE.Group();
  const grpBlood = new THREE.Group();
  const grpProphecy = new THREE.Group();
  const grpLake = new THREE.Group();
  const grpTriforce = new THREE.Group();
  const grpHall = new THREE.Group();
  const grpSword = new THREE.Group();
  const grpShrine = new THREE.Group();
  const grpTitle = new THREE.Group();
  const ALL_GRPS = [grpAlpine, grpField, grpForest, grpBlood, grpProphecy, grpLake, grpTriforce, grpHall, grpSword, grpShrine, grpTitle];
  scene.add(...ALL_GRPS);

  // =========================================================================
  // 1. ALPINE PEAKS & SEA OF MIST (FBM Ridge Mountains)
  // =========================================================================
  const alpineRangeFar = createMountainRange({ width: 170, depth: 75, segX: 110, segZ: 56, maxH: 30, snowAlt: 10.5, seed: 1.4 });
  alpineRangeFar.position.set(0, -3.2, -38);
  const alpineRangeMid = createMountainRange({ width: 110, depth: 45, segX: 80, segZ: 40, maxH: 15, snowAlt: 9.2, seed: 7.3 });
  alpineRangeMid.position.set(0, -3.5, -16);
  grpAlpine.add(alpineRangeFar, alpineRangeMid);

  const mistSheets = [];
  for (let i = 0; i < 9; i++) {
    const mp = new THREE.Mesh(
      new THREE.PlaneGeometry(85, 18),
      new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xc8dae8, transparent: true, opacity: 0.24, depthWrite: false }),
    );
    mp.position.set((i % 2 === 0 ? -12 : 12), 0.5 + i * 1.1, -8 - i * 4.4);
    grpAlpine.add(mp);
    mistSheets.push(mp);
  }

  // =========================================================================
  // 2. HYRULE FIELD (Instanced Wind Grass + Heroic Castle + Galloping Riders)
  // =========================================================================
  const fieldGeo = new THREE.PlaneGeometry(150, 130, 72, 72);
  fieldGeo.rotateX(-Math.PI * 0.5);
  const fPos = fieldGeo.attributes.position;
  const fHeight = (x, z) => Math.sin(x * 0.065) * Math.cos(z * 0.06) * 2.1 + fbm2(x * 0.04, z * 0.04, 3) * 2.4 - 1.2;
  for (let i = 0; i < fPos.count; i++) {
    fPos.setY(i, fHeight(fPos.getX(i), fPos.getZ(i)));
  }
  fieldGeo.computeVertexNormals();
  const fieldGround = new THREE.Mesh(fieldGeo, new THREE.MeshStandardMaterial({ color: 0x355c28, roughness: 0.92 }));
  grpField.add(fieldGround);

  // 2,600 Instanced grass blades swaying in the breeze
  const GRASS_N = 2600;
  const bladeGeo = new THREE.ConeGeometry(0.055, 0.72, 3);
  bladeGeo.translate(0, 0.36, 0);
  const grassInst = new THREE.InstancedMesh(
    bladeGeo,
    new THREE.MeshStandardMaterial({ color: 0x5d8d3b, roughness: 0.78 }),
    GRASS_N,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < GRASS_N; i++) {
    const gx = (Math.random() - 0.5) * 44;
    const gz = -Math.random() * 44 + 6;
    const gy = fHeight(gx, gz);
    dummy.position.set(gx, gy - 0.05, gz);
    dummy.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3);
    dummy.scale.set(1, 0.65 + Math.random() * 0.9, 1);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
  }
  grpField.add(grassInst);

  const hyruleCastle = createHeroicCastle();
  hyruleCastle.position.set(-14, 0.6, -46);
  hyruleCastle.scale.setScalar(1.25);
  grpField.add(hyruleCastle);

  const fieldBackdrop = createMountainRange({ width: 180, depth: 55, segX: 70, segZ: 30, maxH: 20, snowAlt: 13, seed: 4.2 });
  fieldBackdrop.position.set(0, -1.5, -62);
  grpField.add(fieldBackdrop);

  const fieldRiders = new THREE.Group();
  const riderLink = createDetailedHorseRider({ horseCol: 0x3a2417, cloakCol: 0x1c5c32, accentCol: 0xe6c35c, hasShield: true });
  riderLink.rotation.y = Math.PI * 0.5;
  riderLink.position.set(-0.9, 0, 0);
  const riderZelda = createDetailedHorseRider({ horseCol: 0xdcd6cc, cloakCol: 0x264b86, accentCol: 0xf4d87c, hasShield: false });
  riderZelda.rotation.y = Math.PI * 0.5;
  riderZelda.position.set(1.1, 0, -1.8);
  fieldRiders.add(riderLink, riderZelda);
  grpField.add(fieldRiders);

  // =========================================================================
  // 3. DEEP DEKU FOREST (Procedural Bark, Ferns, Moss Arch, GLSL God Rays)
  // =========================================================================
  const { map: barkMap, bumpMap: barkBump } = makeBarkTextures();
  const forestFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 82),
    new THREE.MeshStandardMaterial({ map: makeForestFloorTexture(), roughness: 0.94 }),
  );
  forestFloor.rotation.x = -Math.PI * 0.5;
  grpForest.add(forestFloor);

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkMap, bumpMap: barkBump, bumpScale: 0.22, roughness: 0.92, color: 0xb6a492,
  });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x152c13, roughness: 0.88, side: THREE.DoubleSide });
  const mossStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4938, bumpMap: barkBump, bumpScale: 0.1, roughness: 0.9 });

  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2 + (i % 3) * 0.08;
    const dist = 5.4 + (i % 4) * 4.1;
    const tx = Math.cos(ang) * dist * 1.45;
    const tz = Math.sin(ang) * dist * 0.92 - 9.5;
    const h = 15.5 + (i % 5) * 2.3;
    const rBot = 0.58 + (i % 3) * 0.24;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(rBot * 0.54, rBot * 1.18, h, 12), trunkMat);
    tr.position.set(tx, h * 0.48, tz);
    tr.rotation.z = Math.sin(i * 1.7) * 0.06;
    tr.rotation.x = Math.cos(i * 1.3) * 0.04;
    grpForest.add(tr);

    if (dist < 14) {
      for (let k = 0; k < 3; k++) {
        const ra = ang + k * 2.1 + 0.5;
        const root = new THREE.Mesh(new THREE.ConeGeometry(rBot * 0.46, 2.7, 7), trunkMat);
        root.position.set(tx + Math.cos(ra) * (rBot * 0.8), 0.38, tz + Math.sin(ra) * (rBot * 0.8));
        root.rotation.z = -Math.cos(ra) * 0.95;
        root.rotation.x = Math.sin(ra) * 0.95;
        grpForest.add(root);
      }
    }
    if (i % 2 === 0) {
      const side = i % 4 === 0 ? 1 : -1;
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 5.2, 7), trunkMat);
      limb.position.set(tx + side * 1.9, h * 0.62, tz);
      limb.rotation.z = -side * 0.85;
      grpForest.add(limb);

      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4 + (i % 3) * 0.9, 1), canopyMat);
      bush.scale.set(1.5, 0.65, 1.3);
      bush.position.set(tx + side * 2.2, h * 0.72, tz);
      grpForest.add(bush);
    }
  }

  // Instanced lush forest ferns on ground
  const FERN_N = 420;
  const fernGeo = new THREE.ConeGeometry(0.45, 0.65, 5);
  fernGeo.translate(0, 0.25, 0);
  const fernInst = new THREE.InstancedMesh(fernGeo, new THREE.MeshStandardMaterial({ color: 0x2a5422, roughness: 0.85 }), FERN_N);
  for (let i = 0; i < FERN_N; i++) {
    const fx = (Math.random() - 0.5) * 32;
    const fz = -Math.random() * 24 + 4;
    if (Math.abs(fx) < 2.2 && fz > -6 && fz < 2) continue;
    dummy.position.set(fx, 0, fz);
    dummy.rotation.set(0.35, Math.random() * Math.PI * 2, 0.2);
    dummy.scale.set(0.7 + Math.random() * 0.9, 0.5 + Math.random() * 0.7, 0.7 + Math.random() * 0.9);
    dummy.updateMatrix();
    fernInst.setMatrixAt(i, dummy.matrix);
  }
  grpForest.add(fernInst);

  // Ancient mossy stone arch & glowing rune pedestal
  const archGrp = new THREE.Group();
  archGrp.position.set(0, 0, -7.8);
  for (const ax of [-2.4, 2.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.2, 0.95), mossStoneMat);
    pillar.position.set(ax, 2.6, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), mossStoneMat);
    cap.position.set(ax, 5.3, 0);
    archGrp.add(pillar, cap);
  }
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.44, 8, 22, Math.PI), mossStoneMat);
  archTop.position.set(0, 5.2, 0);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.55, 0.55, 16), mossStoneMat);
  pedestal.position.set(0, 0.25, 1.2);
  const runeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.18, 32),
    new THREE.MeshBasicMaterial({ color: 0x9ef58e, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  runeRing.rotation.x = -Math.PI * 0.5; runeRing.position.set(0, 0.55, 1.2);
  archGrp.add(archTop, pedestal, runeRing);
  grpForest.add(archGrp);

  // Soft volumetric GLSL god rays
  const forestRayUniforms = { uTime: { value: 0 } };
  const godRayMat = new THREE.ShaderMaterial({
    uniforms: forestRayUniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; varying vec2 vUv;
      void main(){
        float horiz = pow(sin(vUv.x * 3.14159265), 2.4);
        float vert = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float stria = 0.72 + 0.28 * sin(vUv.x * 26.0 + uTime * 0.55) * cos(vUv.y * 8.0 - uTime * 0.4);
        float dust = 0.85 + 0.15 * sin(vUv.y * 42.0 - uTime * 1.4 + vUv.x * 11.0);
        float a = horiz * vert * stria * dust * 0.17;
        vec3 col = mix(vec3(0.72, 0.96, 0.62), vec3(1.0, 0.97, 0.74), vUv.y);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const forestRays = [];
  for (let i = 0; i < 8; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.4 + (i % 3) * 1.3, 21), godRayMat);
    plane.position.set(-11 + i * 3.2, 8.6, -5.5 - (i % 3) * 2.8);
    plane.rotation.z = -0.34 + (i % 2) * 0.04;
    plane.rotation.y = (i % 3 - 1) * 0.22;
    grpForest.add(plane);
    forestRays.push(plane);
  }

  // Korok-inspired forest spirits with leaf masks & twig antlers
  const spirits = new THREE.Group();
  const spiritMat = new THREE.MeshStandardMaterial({ color: 0x4b5c34, roughness: 0.82 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x7bc244, roughness: 0.56, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.46, 6, 8), spiritMat);
    body.position.y = 0.52;
    const mask = new THREE.Mesh(new THREE.CircleGeometry(0.31, 7), leafMat);
    mask.position.set(0, 0.74, 0.25);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0c1408 });
    const eL = new THREE.Mesh(new THREE.CircleGeometry(0.045, 6), eyeMat); eL.position.set(-0.09, 0.77, 0.26);
    const eR = new THREE.Mesh(new THREE.CircleGeometry(0.045, 6), eyeMat); eR.position.set(0.09, 0.77, 0.26);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xc2ff98, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    glow.position.set(0, 0.72, 0.2);
    sp.add(body, mask, eL, eR, glow);
    sp.position.set(-3.4 + i * 1.7, 0, -3.5 - (i % 2) * 1.4);
    spirits.add(sp);
  }
  grpForest.add(spirits);
  const forestSun = new THREE.PointLight(0xdef5a8, 22, 32);
  forestSun.position.set(-2, 7.5, -5);
  grpForest.add(forestSun);

  // =========================================================================
  // 4. BLOOD MOON SPIRE & GLOOM VORTEX
  // =========================================================================
  const bloodSpireMat = new THREE.MeshStandardMaterial({ color: 0x0d0608, roughness: 0.85 });
  const bloodCastle = createHeroicCastle();
  bloodCastle.traverse((o) => { if (o.isMesh) o.material = bloodSpireMat; });
  bloodCastle.position.set(1.5, -1.5, -24);
  bloodCastle.scale.setScalar(1.35);
  grpBlood.add(bloodCastle);

  // Balcony & stone balustrade
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 6), bloodSpireMat);
  balcony.position.set(0, 0.2, -3);
  grpBlood.add(balcony);
  for (let i = -8; i <= 8; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 1.1, 6), bloodSpireMat);
    post.position.set(i * 1.1, 1.2, -5.6);
    grpBlood.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(19, 0.18, 0.35), bloodSpireMat);
  rail.position.set(0, 1.78, -5.6);
  grpBlood.add(rail);

  // Princess watcher silhouette with windswept cloak
  const watcher = new THREE.Group();
  watcher.position.set(-1.6, 0.8, -3.2);
  const wGown = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.1, 12), new THREE.MeshStandardMaterial({ color: 0x627894, roughness: 0.65 }));
  wGown.position.y = 1.05;
  const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), new THREE.MeshStandardMaterial({ color: 0xdcc4a8, roughness: 0.7 }));
  wHead.position.y = 2.22;
  const wHair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xd4b262, roughness: 0.6 }));
  wHair.position.set(-0.08, 2.0, 0.12); wHair.rotation.x = 0.3;
  watcher.add(wGown, wHead, wHair);
  grpBlood.add(watcher);

  // Swirling crimson gloom tendrils rising toward the Blood Moon
  const gloomRings = [];
  for (let i = 0; i < 6; i++) {
    const gr = new THREE.Mesh(
      new THREE.TorusGeometry(3.2 + i * 1.1, 0.08, 6, 36),
      new THREE.MeshBasicMaterial({ color: 0xe62018, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    gr.position.set(1.5, 3 + i * 2.2, -20);
    gr.rotation.x = Math.PI * 0.44;
    grpBlood.add(gr);
    gloomRings.push(gr);
  }
  const bloodLightning = new THREE.PointLight(0xff3824, 0, 70);
  bloodLightning.position.set(4, 14, -14);
  grpBlood.add(bloodLightning);

  // =========================================================================
  // 5 & 6. PROPHECY TABLET, CALAMITY DARKNESS & SPARK OF HOPE
  // =========================================================================
  const tablet = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 7.2, 0.45),
    new THREE.MeshStandardMaterial({
      map: makeProphecyTabletTexture(),
      emissive: 0xff2814,
      emissiveMap: makeProphecyTabletTexture(),
      emissiveIntensity: 0.9,
      roughness: 0.7,
    }),
  );
  tablet.position.set(0, 2.2, -4.5);
  grpProphecy.add(tablet);

  const hopeOrb = new THREE.Group();
  hopeOrb.position.set(0, 2.2, -2.5);
  const orbCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff5c0 }),
  );
  const orbHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 5.5),
    new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xffd258, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  const orbFlare = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 1.2),
    new THREE.MeshBasicMaterial({ map: goldFlareTex, color: 0xffe48c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  const orbLight = new THREE.PointLight(0xffd268, 30, 30);
  hopeOrb.add(orbCore, orbHalo, orbFlare, orbLight);
  grpProphecy.add(hopeOrb);

  // =========================================================================
  // 7. LAKE CROSSING VISTA (FBM Mountains + GLSL Reflection + Galloping Riders)
  // =========================================================================
  const waterUniforms = { uTime: { value: 0 } };
  const lakeWater = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 130, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime; varying vec2 vUv;
        float ridgeProfile(float x) {
          float p1 = exp(-pow((x - 0.28) * 6.2, 2.0)) * 0.28;
          float p2 = exp(-pow((x - 0.44) * 7.6, 2.0)) * 0.22;
          float p3 = exp(-pow((x - 0.62) * 5.8, 2.0)) * 0.33;
          float p4 = exp(-pow((x - 0.78) * 6.8, 2.0)) * 0.25;
          return p1 + p2 + p3 + p4 + 0.04 * sin(x * 38.0);
        }
        void main(){
          float dRip = sin(vUv.y * 115.0 - uTime * 2.5 + vUv.x * 24.0) * 0.0055
                     + sin(vUv.x * 80.0 + uTime * 1.9 - vUv.y * 44.0) * 0.004;
          vec2 ruv = vec2(vUv.x + dRip, vUv.y);

          float fresnel = smoothstep(0.05, 0.96, vUv.y);
          vec3 deepCol = vec3(0.05, 0.15, 0.25);
          vec3 skyRef = mix(vec3(0.72, 0.83, 0.90), vec3(0.18, 0.40, 0.66), smoothstep(0.15, 0.95, vUv.y));
          vec3 col = mix(deepCol, skyRef, fresnel * 0.84);

          float mH = ridgeProfile(ruv.x);
          float refY = 1.0 - vUv.y;
          float inMtn = smoothstep(mH + 0.02, mH - 0.01, refY - 0.05);
          float snowLine = smoothstep(mH * 0.54, mH * 0.78, refY - 0.05);
          vec3 mtnRefCol = mix(vec3(0.10, 0.18, 0.27), vec3(0.80, 0.88, 0.94), snowLine * 0.88);
          col = mix(col, mtnRefCol, inMtn * 0.65 * smoothstep(0.0, 0.55, 1.0 - vUv.y));

          float w = sin(vUv.x * 74.0 + uTime * 2.5) * 0.5 + sin(vUv.y * 108.0 - uTime * 1.8) * 0.5;
          float sunTrack = exp(-pow((vUv.x - 0.52) * 5.0, 2.0));
          col += vec3(1.0, 0.94, 0.82) * smoothstep(0.56, 0.98, w) * sunTrack * 0.46;
          col += vec3(0.34, 0.50, 0.64) * smoothstep(0.62, 1.0, w) * 0.20;

          float foamWave = sin(vUv.x * 46.0 + uTime * 1.4) * 0.008;
          float foam = smoothstep(0.495 + foamWave, 0.525 + foamWave, vUv.y) * smoothstep(0.56, 0.528, vUv.y);
          col = mix(col, vec3(0.88, 0.94, 0.97), foam * 0.56);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  lakeWater.rotation.x = -Math.PI * 0.5;
  lakeWater.position.y = -0.2;
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 14),
    new THREE.MeshStandardMaterial({ color: 0xa49678, roughness: 0.94 }),
  );
  beach.rotation.x = -Math.PI * 0.5;
  beach.position.set(0, 0.0, -7.8);
  grpLake.add(lakeWater, beach);

  const lakeMtns = createMountainRange({ width: 165, depth: 52, segX: 96, segZ: 40, maxH: 25, snowAlt: 9.8, seed: 2.9 });
  lakeMtns.position.set(0, -1.6, -42);
  grpLake.add(lakeMtns);

  const boulderMat = new THREE.MeshStandardMaterial({ color: 0x5c5b56, roughness: 0.92 });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x5c6e3b, roughness: 0.8, side: THREE.DoubleSide });
  for (const [bx, bz, bs] of [[-13, -3.4, 0.95], [-6.5, -2.8, 0.68], [7.8, -3.2, 0.88], [14, -4.0, 1.15]]) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(bs, 0), boulderMat);
    rock.scale.set(1.4, 0.68, 1.1);
    rock.position.set(bx, bs * 0.25, bz);
    grpLake.add(rock);
  }
  const lakeReeds = [];
  for (let i = 0; i < 28; i++) {
    const reed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95 + (i % 3) * 0.35, 0.04), reedMat);
    const rx = (i < 14 ? -12.5 + i * 0.52 : 6.2 + (i - 14) * 0.52);
    reed.position.set(rx, 0.42, -2.8 - (i % 3) * 0.45);
    grpLake.add(reed);
    lakeReeds.push(reed);
  }

  const lakeRiders = new THREE.Group();
  const lRider1 = createDetailedHorseRider({ horseCol: 0x3a2417, cloakCol: 0x1c5c32, accentCol: 0xe6c35c, hasShield: true });
  lRider1.position.set(0, 0, 0);
  const lRider2 = createDetailedHorseRider({ horseCol: 0xdcd6cc, cloakCol: 0x264b86, accentCol: 0xf4d87c, hasShield: false });
  lRider2.position.set(-2.4, 0, -1.3);
  lakeRiders.add(lRider1, lRider2);
  lakeRiders.position.set(-10, 0.05, -6.8);
  grpLake.add(lakeRiders);

  // =========================================================================
  // 8. RADIANT GOLDEN TRIFORCE (Engraved Bump + Converging Pieces + Halo)
  // =========================================================================
  const triforce = new THREE.Group();
  const triMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd858, metalness: 0.98, roughness: 0.11, clearcoat: 1.0,
    bumpMap: makeTriforceBumpTexture(), bumpScale: 0.04,
    emissive: 0xffa400, emissiveIntensity: 0.72,
  });
  const triShape = new THREE.Shape();
  triShape.moveTo(0, 1.05); triShape.lineTo(-1.12, -0.9); triShape.lineTo(1.12, -0.9); triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.065, bevelSegments: 4 });
  triGeo.center();
  const tTop = new THREE.Mesh(triGeo, triMat); tTop.position.set(0, 1.02, 0);
  const tL = new THREE.Mesh(triGeo, triMat); tL.position.set(-1.12, -0.94, 0);
  const tR = new THREE.Mesh(triGeo, triMat); tR.position.set(1.12, -0.94, 0);
  const triGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xffd970, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  triGlow.position.z = -0.45;
  const triFlare = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 1.4),
    new THREE.MeshBasicMaterial({ map: goldFlareTex, color: 0xffe89c, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  triFlare.position.z = -0.35;
  const triRing = new THREE.Mesh(
    new THREE.RingGeometry(2.75, 2.92, 48),
    new THREE.MeshBasicMaterial({ color: 0xffe288, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  triRing.position.z = -0.5;
  const triLight = new THREE.PointLight(0xffcf58, 36, 30);
  triLight.position.set(0, 0.5, 2.2);
  triforce.add(triGlow, triFlare, triRing, triLight, tTop, tL, tR);
  grpTriforce.add(triforce);

  // =========================================================================
  // 9. GRAND CASTLE THRONE HALL (Marble, Stained Glass, Chandeliers, Throne)
  // =========================================================================
  const hallFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 42),
    new THREE.MeshStandardMaterial({ map: makeMarbleFloorTextures(), roughness: 0.16, metalness: 0.18 }),
  );
  hallFloor.rotation.x = -Math.PI * 0.5;
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.05, 36), new THREE.MeshStandardMaterial({ color: 0x7b1820, roughness: 0.78 }));
  carpet.position.set(0, 0.03, -6);
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd9b258, metalness: 0.9, roughness: 0.2 });
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 36), goldTrimMat); trimL.position.set(-1.58, 0.035, -6);
  const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 36), goldTrimMat); trimR.position.set(1.58, 0.035, -6);
  grpHall.add(hallFloor, carpet, trimL, trimR);

  const hallStoneMat = new THREE.MeshStandardMaterial({ color: 0x46413c, roughness: 0.74 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 17), new THREE.MeshStandardMaterial({ color: 0x262220, roughness: 0.88 }));
  backWall.position.set(0, 8.5, -20.6);
  grpHall.add(backWall);

  // Royal Dais & Golden Throne at far end
  const dais = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.7, 4.2), hallStoneMat);
  dais.position.set(0, 0.35, -17.2);
  const throneBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.6, 0.35), goldTrimMat);
  throneBack.position.set(0, 2.5, -18.1);
  const throneSeat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 1.4), new THREE.MeshStandardMaterial({ color: 0x6b141a, roughness: 0.75 }));
  throneSeat.position.set(0, 1.1, -17.4);
  grpHall.add(dais, throneBack, throneSeat);

  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x7c1b22, roughness: 0.82, side: THREE.DoubleSide });
  const hallFlames = [];
  for (let i = 0; i < 6; i++) {
    const z = -i * 4.5 + 4;
    for (const sx of [-7.8, 7.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 14.5, 12), hallStoneMat);
      col.position.set(sx, 7.25, z);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 1.7), hallStoneMat);
      plinth.position.set(sx, 0.4, z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 1.6), hallStoneMat);
      cap.position.set(sx, 14.3, z);
      grpHall.add(col, plinth, cap);

      if (i % 2 === 1) {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 4.2), bannerMat);
        b.position.set(sx + (sx < 0 ? 0.72 : -0.72), 9.2, z);
        b.rotation.y = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        const bRod = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.28), goldTrimMat);
        bRod.position.set(sx + (sx < 0 ? 0.72 : -0.72), 11.35, z);
        grpHall.add(b, bRod);
      }
      if (i % 2 === 0) {
        const tx = sx + (sx < 0 ? 0.78 : -0.78);
        const bowl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 8), goldTrimMat);
        bowl.rotation.x = Math.PI; bowl.position.set(tx, 4.4, z);
        const flame = new THREE.Mesh(
          new THREE.PlaneGeometry(0.82, 1.15),
          new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xffb347, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        flame.position.set(tx, 4.92, z);
        grpHall.add(bowl, flame);
        hallFlames.push({ mesh: flame, base: 4.92, phase: i * 1.7 + (sx > 0 ? 2 : 0) });
      }
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.28, 8, 28, Math.PI), hallStoneMat);
    arch.position.set(0, 12.2, z);
    grpHall.add(arch);
  }

  const sgSideTex = makeStainedGlassTexture(0);
  const sgCenterTex = makeStainedGlassTexture(1);
  for (const [wx, tex, wScale] of [[-4.8, sgSideTex, 2.8], [0, sgCenterTex, 3.6], [4.8, sgSideTex, 2.8]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(wScale, 12.8), new THREE.MeshBasicMaterial({ map: tex }));
    win.position.set(wx, 7.6, -20.1);
    grpHall.add(win);

    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(wScale * 1.2, 18),
      new THREE.MeshBasicMaterial({
        color: wx === 0 ? 0xffdf88 : 0x8cb8e8,
        transparent: true, opacity: wx === 0 ? 0.16 : 0.1,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    shaft.position.set(wx * 0.72, 4.2, -13.5);
    shaft.rotation.x = -0.78;
    grpHall.add(shaft);
  }

  const hallChandeliers = [];
  for (const cz of [0.5, -6.5, -13.5]) {
    const ch = new THREE.Group();
    ch.position.set(0, 9.8, cz);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 6), goldTrimMat);
    chain.position.y = 2.6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.10, 8, 24), goldTrimMat);
    ring.rotation.x = Math.PI * 0.5;
    const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldTrimMat);
    ch.add(chain, ring, hub);

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const cx = Math.cos(a) * 1.55, czOff = Math.sin(a) * 1.55;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 5), goldTrimMat);
      spoke.position.set(cx * 0.5, 0, czOff * 0.5);
      spoke.rotation.z = Math.PI * 0.5; spoke.rotation.y = -a;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 6), new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.7 }));
      candle.position.set(cx, 0.24, czOff);
      const cFlame = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.48),
        new THREE.MeshBasicMaterial({ map: bokehTex, color: 0xffd27a, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      cFlame.position.set(cx, 0.56, czOff);
      ch.add(spoke, candle, cFlame);
      hallFlames.push({ mesh: cFlame, base: 0.56, phase: k * 0.9 + cz });
    }
    const chLight = new THREE.PointLight(0xffb85c, 26, 22);
    chLight.position.y = -0.5;
    ch.add(chLight);
    grpHall.add(ch);
    hallChandeliers.push({ grp: ch, light: chLight, phase: cz });
  }

  const hallCrest = new THREE.Group();
  [tTop, tL, tR].forEach((m) => hallCrest.add(m.clone()));
  hallCrest.scale.setScalar(0.55);
  hallCrest.position.set(0, 6.4, -18.5);
  grpHall.add(hallCrest);

  // =========================================================================
  // 10. COURAGE & THE GLEAMING MASTER SWORD
  // =========================================================================
  const swordGrp = createMasterSword(flareTex);
  const swordRim = new THREE.PointLight(0x88d4ff, 28, 20);
  swordRim.position.set(-2, 2.8, 2.5);
  grpSword.add(swordGrp, swordRim);

  // =========================================================================
  // 11. CYAN UNDERGROUND SHRINE (Glowing Circuit Monoliths + 3-Ring Core)
  // =========================================================================
  const shFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({ color: 0x09131e, roughness: 0.14, metalness: 0.45 }),
  );
  shFloor.rotation.x = -Math.PI * 0.5;
  grpShrine.add(shFloor);

  const runeTex = makeShrineRuneTexture();
  const monoMat = new THREE.MeshStandardMaterial({
    color: 0x102232, map: runeTex, emissive: 0x26d8ff, emissiveMap: runeTex, emissiveIntensity: 1.4, roughness: 0.4,
  });
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -6 - Math.floor(i / 2) * 5.2;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11, 0.5), monoMat);
    panel.position.set(side * 5.4, 5.5, z);
    panel.rotation.y = -side * 0.25;
    grpShrine.add(panel);
  }

  // Central floating energy core + 3 counter-rotating rune rings
  const shrineCore = new THREE.Group();
  shrineCore.position.set(0, 4.4, -12.5);
  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshPhysicalMaterial({ color: 0x8cf4ff, emissive: 0x1ec8ff, emissiveIntensity: 1.8, roughness: 0.1, metalness: 0.2 }),
  );
  const sRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.06, 8, 42), new THREE.MeshBasicMaterial({ color: 0x4ae8ff }));
  const sRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.05, 8, 42), new THREE.MeshBasicMaterial({ color: 0x8ef5ff }));
  const sRing3 = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.04, 8, 42), new THREE.MeshBasicMaterial({ color: 0x28b8e8 }));
  const coreLight = new THREE.PointLight(0x38d8ff, 44, 34);
  shrineCore.add(coreCrystal, sRing1, sRing2, sRing3, coreLight);
  grpShrine.add(shrineCore);

  const shrineMist = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 13),
    new THREE.MeshBasicMaterial({ map: bokehTex, color: 0x4ca8cc, transparent: true, opacity: 0.26, depthWrite: false }),
  );
  shrineMist.position.set(0, 1.5, -8);
  grpShrine.add(shrineMist);

  // =========================================================================
  // 13. 3D METALLIC TITLE BACKDROP (3D Triforce + Sword + Aurora Flare)
  // =========================================================================
  const titleSpot = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 28),
    new THREE.MeshBasicMaterial({ map: bokehTex, color: 0x1c5c6a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  titleSpot.position.set(0, 0, -14);
  const titleTri = new THREE.Group();
  [tTop, tL, tR].forEach((m) => titleTri.add(m.clone()));
  titleTri.scale.setScalar(1.35);
  titleTri.position.set(0, 0.2, -9.5);
  const titleSword = createMasterSword(goldFlareTex);
  titleSword.scale.setScalar(1.1);
  titleSword.position.set(0, -1.2, -10.8);
  const titleFlare = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 1.6),
    new THREE.MeshBasicMaterial({ map: goldFlareTex, color: 0x8ce8f2, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  titleFlare.position.set(0, 0.1, -8.5);
  grpTitle.add(titleSpot, titleTri, titleSword, titleFlare);

  // =========================================================================
  // PER-FRAME CINEMATIC UPDATE
  // =========================================================================
  function updateWorld(t, s, p, camera, bloomPass, gradeUniforms) {
    ALL_GRPS.forEach((g) => { g.visible = false; });

    skyUniforms.uTime.value = t;
    skyUniforms.uMoonMix.value = s.id === 4 || (s.id === 12 && t < 115.5) ? 1.0 : 0.0;
    skyUniforms.uCloudMix.value = s.id === 5 || s.id === 6 || s.id === 13 ? 0.15 : 0.72;
    skyUniforms.uSunMix.value = (s.id === 1 || s.id === 2 || s.id === 7) ? 0.85 : 0.0;

    // Ambient floating particles
    const pa = pGeo.attributes.position.array;
    for (let i = 0; i < P_COUNT; i++) {
      pa[i * 3 + 1] += 0.009 * pSpd[i];
      if (pa[i * 3 + 1] > 20) pa[i * 3 + 1] = -0.5;
    }
    pGeo.attributes.position.needsUpdate = true;
    particles.visible = true;
    pMat.color.setHex(
      s.id === 3 ? 0xc2f299
        : (s.id === 4 || s.id === 5 ? 0xff4c30
          : (s.id === 11 ? 0x52e0ff : 0xffe49e)),
    );

    // Subtle organic handheld camera breathing
    const shakeX = Math.sin(t * 1.7) * 0.04;
    const shakeY = Math.cos(t * 2.1) * 0.03;

    // Defaults for post-processing
    bloomPass.strength = 0.48;
    bloomPass.threshold = 0.72;
    gradeUniforms.uTint.value.set(1.0, 1.0, 1.0);
    gradeUniforms.uChroma.value = 0.0014;

    if (s.id === 1) {
      grpAlpine.visible = true;
      skyUniforms.uTop.value.setHex(0x16293a); skyUniforms.uMid.value.setHex(0x4b6d82); skyUniforms.uBot.value.setHex(0xb4cad6);
      scene.fog.color.setHex(0x708b99); scene.fog.density = 0.017;
      mistSheets.forEach((m, i) => { m.position.x = Math.sin(t * 0.22 + i) * 7.5; });
      camera.position.set(Math.sin(t * 0.16) * 3.8 + shakeX, 5.2 + p * 1.8 + shakeY, 13 - p * 5.2);
      camera.lookAt(0, 6.0, -32);
      bloomPass.strength = 0.36;
    } else if (s.id === 2) {
      grpField.visible = true;
      skyUniforms.uTop.value.setHex(0x2f649c); skyUniforms.uMid.value.setHex(0x88b8d0); skyUniforms.uBot.value.setHex(0xdce8c8);
      scene.fog.color.setHex(0x98b8b6); scene.fog.density = 0.01;
      animateHorseRider(riderLink, t, 0);
      animateHorseRider(riderZelda, t, 1.4);
      const rz = -1 - p * 18;
      fieldRiders.position.set(0, fHeight(0, rz) + 0.05, rz);
      camera.position.set(3.2 - p * 1.8 + shakeX, 3.0 + shakeY, 6.2 - p * 15.5);
      camera.lookAt(-6, 3.2, -36);
      bloomPass.strength = 0.42;
    } else if (s.id === 3) {
      grpForest.visible = true;
      forestRayUniforms.uTime.value = t;
      skyUniforms.uTop.value.setHex(0x0a180e); skyUniforms.uMid.value.setHex(0x1e361e); skyUniforms.uBot.value.setHex(0x142214);
      scene.fog.color.setHex(0x142416); scene.fog.density = 0.032;
      spirits.children.forEach((sp, i) => {
        sp.position.y = Math.abs(Math.sin(t * 2.2 + i)) * 0.26;
        sp.rotation.z = Math.sin(t * 2.6 + i) * 0.08;
      });
      forestRays.forEach((r, i) => { r.rotation.z = -0.34 + Math.sin(t * 0.4 + i) * 0.025; });
      camera.position.set(-2.2 + p * 4.8 + shakeX, 2.3 + shakeY, 6.6 - p * 3.9);
      camera.lookAt(0, 2.3, -9);
      bloomPass.strength = 0.58; bloomPass.threshold = 0.62;
      gradeUniforms.uTint.value.set(0.96, 1.04, 0.94);
    } else if (s.id === 4) {
      grpBlood.visible = true;
      skyUniforms.uTop.value.setHex(0x100305); skyUniforms.uMid.value.setHex(0x4c0e10); skyUniforms.uBot.value.setHex(0x1a0407);
      scene.fog.color.setHex(0x28080a); scene.fog.density = 0.022;
      gloomRings.forEach((gr, i) => { gr.rotation.z = t * (0.4 + i * 0.12); gr.position.y = 2 + ((i * 2.2 + t * 0.9) % 13); });
      bloodLightning.intensity = Math.sin(t * 17) > 0.92 ? 95 : 4;
      camera.position.set(-1.6 + p * 2.4 + shakeX, 2.6 + shakeY, 5.2 - p * 1.5);
      camera.lookAt(2.2, 4.8, -18);
      bloomPass.strength = 0.78; bloomPass.threshold = 0.54;
      gradeUniforms.uTint.value.set(1.12, 0.88, 0.88);
      gradeUniforms.uChroma.value = 0.0028;
    } else if (s.id === 5 || s.id === 6) {
      grpProphecy.visible = true;
      skyUniforms.uTop.value.setHex(0x020204); skyUniforms.uMid.value.setHex(0x050408); skyUniforms.uBot.value.setHex(0x020204);
      scene.fog.color.setHex(0x030204); scene.fog.density = 0.036;
      const isHope = s.id === 6 && p > 0.45;
      tablet.visible = !isHope;
      hopeOrb.visible = isHope;
      tablet.rotation.y = Math.sin(t * 0.4) * 0.18;
      if (isHope) {
        const hp = (p - 0.45) / 0.55;
        hopeOrb.scale.setScalar(0.35 + hp * 1.15);
        orbFlare.rotation.z = Math.sin(t * 0.8) * 0.08;
        bloomPass.strength = 0.95; bloomPass.threshold = 0.45;
      } else {
        bloomPass.strength = 0.72; bloomPass.threshold = 0.52;
      }
      camera.position.set(shakeX, 2.2 + shakeY, 8.2 - p * 2.2);
      camera.lookAt(0, 2.2, -4.5);
    } else if (s.id === 7) {
      grpLake.visible = true;
      waterUniforms.uTime.value = t;
      skyUniforms.uTop.value.setHex(0x245282); skyUniforms.uMid.value.setHex(0x7aa2be); skyUniforms.uBot.value.setHex(0xd2dee6);
      scene.fog.color.setHex(0x88a8bc); scene.fog.density = 0.0095;
      animateHorseRider(lRider1, t, 0);
      animateHorseRider(lRider2, t, 1.3);
      lakeRiders.position.x = -13 + p * 25;
      lakeReeds.forEach((rd, i) => { rd.rotation.z = Math.sin(t * 2.1 + i * 0.7) * 0.12; });
      camera.position.set(-2.5 + p * 5 + shakeX, 2.7 + shakeY, 12.2);
      camera.lookAt(lakeRiders.position.x * 0.45, 2.0, -14);
      bloomPass.strength = 0.44;
    } else if (s.id === 8) {
      grpTriforce.visible = true;
      skyUniforms.uTop.value.setHex(0x07060a); skyUniforms.uMid.value.setHex(0x1d140c); skyUniforms.uBot.value.setHex(0x070503);
      scene.fog.color.setHex(0x100c08); scene.fog.density = 0.022;
      const spread = Math.max(0, 1 - p * 2.2) * 1.1;
      tTop.position.set(0, 1.02 + spread, 0);
      tL.position.set(-1.12 - spread, -0.94 - spread * 0.6, 0);
      tR.position.set(1.12 + spread, -0.94 - spread * 0.6, 0);
      triforce.rotation.y = Math.sin(t * 0.85) * 0.62;
      triforce.position.y = 0.25 + Math.sin(t * 1.8) * 0.18;
      triRing.rotation.z = t * 0.35;
      camera.position.set(shakeX, 0.35 + shakeY, 9.0 - p * 2.2);
      camera.lookAt(0, 0.2, 0);
      bloomPass.strength = 0.92; bloomPass.threshold = 0.48;
      gradeUniforms.uTint.value.set(1.06, 1.0, 0.9);
    } else if (s.id === 9) {
      grpHall.visible = true;
      skyUniforms.uTop.value.setHex(0x181614); skyUniforms.uMid.value.setHex(0x3a322c); skyUniforms.uBot.value.setHex(0x141210);
      scene.fog.color.setHex(0x26201c); scene.fog.density = 0.02;
      hallFlames.forEach((f) => {
        const fl = 0.85 + Math.sin(t * 14.0 + f.phase) * 0.15 + Math.cos(t * 23.0 + f.phase) * 0.08;
        f.mesh.scale.set(fl, 0.9 + fl * 0.25, 1);
      });
      hallChandeliers.forEach((c) => {
        c.grp.rotation.z = Math.sin(t * 0.65 + c.phase) * 0.015;
        c.light.intensity = 24 + Math.sin(t * 11.0 + c.phase) * 3.8;
      });
      camera.position.set(shakeX, 3.6 + shakeY, 10.2 - p * 6.4);
      camera.lookAt(0, 3.8, -18);
      bloomPass.strength = 0.64; bloomPass.threshold = 0.58;
    } else if (s.id === 10) {
      grpSword.visible = true;
      skyUniforms.uTop.value.setHex(0x1d3246); skyUniforms.uMid.value.setHex(0x526d82); skyUniforms.uBot.value.setHex(0x18222a);
      scene.fog.color.setHex(0x344858); scene.fog.density = 0.016;
      swordGrp.rotation.z = -0.62 + p * 0.52;
      swordGrp.rotation.y = -0.55 + p * 1.1;
      swordGrp.userData.glint.position.y = -0.2 + p * 4.2;
      swordGrp.userData.glint.material.opacity = Math.sin(p * Math.PI) * 0.95;
      camera.position.set(1.4 - p * 1.1 + shakeX, 1.3 + shakeY, 7.0 - p * 2.1);
      camera.lookAt(0, 1.6, 0);
      bloomPass.strength = 0.88; bloomPass.threshold = 0.52;
      gradeUniforms.uChroma.value = 0.0024;
    } else if (s.id === 11) {
      grpShrine.visible = true;
      skyUniforms.uTop.value.setHex(0x030c16); skyUniforms.uMid.value.setHex(0x0a2234); skyUniforms.uBot.value.setHex(0x030b14);
      scene.fog.color.setHex(0x071928); scene.fog.density = 0.026;
      coreCrystal.rotation.y = t * 1.1;
      sRing1.rotation.x = t * 0.9; sRing1.rotation.y = t * 0.6;
      sRing2.rotation.y = -t * 0.7; sRing2.rotation.z = t * 0.5;
      sRing3.rotation.x = -t * 0.4; sRing3.rotation.z = -t * 0.8;
      camera.position.set(Math.sin(t * 0.55) * 2.8 + shakeX, 3.5 + shakeY, 8.4 - p * 5.0);
      camera.lookAt(0, 4.3, -12.5);
      bloomPass.strength = 0.96; bloomPass.threshold = 0.44;
      gradeUniforms.uTint.value.set(0.88, 1.02, 1.12);
    } else if (s.id === 12) {
      const showSword = t >= 115.5 && t < 119.0;
      grpBlood.visible = t < 115.5;
      grpSword.visible = showSword;
      skyUniforms.uTop.value.setHex(0x020306); skyUniforms.uMid.value.setHex(0x0b1218); skyUniforms.uBot.value.setHex(0x020306);
      scene.fog.color.setHex(0x04060a); scene.fog.density = 0.03;
      if (showSword) {
        swordGrp.rotation.y = (t - 115.5) * 0.45;
        swordGrp.rotation.z = -0.18;
      } else {
        bloodLightning.intensity = Math.sin(t * 22) > 0.85 ? 110 : 8;
      }
      camera.position.set(shakeX, 2.2 + shakeY, 8.4 - p * 2.2);
      camera.lookAt(0, 2.2, -10);
      bloomPass.strength = 0.84; bloomPass.threshold = 0.5;
    } else {
      grpTitle.visible = true;
      skyUniforms.uTop.value.setHex(0x020608); skyUniforms.uMid.value.setHex(0x061920); skyUniforms.uBot.value.setHex(0x010304);
      scene.fog.color.setHex(0x02080a); scene.fog.density = 0.022;
      titleTri.rotation.y = Math.sin(t * 0.5) * 0.35;
      titleFlare.position.x = -6 + p * 12;
      titleFlare.material.opacity = Math.sin(p * Math.PI) * 0.85;
      camera.position.set(0, 0.1, 10.5 - p * 1.4);
      camera.lookAt(0, 0.1, -10);
      bloomPass.strength = 0.88; bloomPass.threshold = 0.48;
    }
  }

  return { updateWorld };
}
