import * as THREE from 'three';

export function makeGlowTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,245,210,0.45)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 60);
  r.addColorStop(0, inner);
  r.addColorStop(0.38, mid);
  r.addColorStop(1, outer);
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function makeAnamorphicFlareTex(core = '#ffffff', tint = '#7cd8ff') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 32, 512, 32);
  hg.addColorStop(0, 'rgba(0,0,0,0)');
  hg.addColorStop(0.28, tint + '44');
  hg.addColorStop(0.5, core);
  hg.addColorStop(0.72, tint + '44');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hg;
  g.fillRect(0, 26, 512, 12);

  const vg = g.createRadialGradient(256, 32, 2, 256, 32, 160);
  vg.addColorStop(0, 'rgba(255,255,255,0.95)');
  vg.addColorStop(0.2, tint + '66');
  vg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = vg;
  g.fillRect(0, 0, 512, 64);
  return new THREE.CanvasTexture(c);
}

export function makeBarkTextures() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 512;
  const bg = bc.getContext('2d');

  g.fillStyle = '#241a13'; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#606060'; bg.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 180; i++) {
    const x = (i / 180) * 512 + (Math.random() - 0.5) * 4;
    const w = 1.5 + Math.random() * 5.2;
    const dark = Math.random() < 0.54;
    g.strokeStyle = dark ? `rgba(10,7,5,${0.48 + Math.random() * 0.44})` : `rgba(82,62,43,${0.25 + Math.random() * 0.42})`;
    g.lineWidth = w;
    bg.strokeStyle = dark ? `rgba(14,14,14,${0.6 + Math.random() * 0.35})` : `rgba(224,224,224,${0.35 + Math.random() * 0.45})`;
    bg.lineWidth = w;
    g.beginPath(); bg.beginPath();
    let y = 0, cx = x;
    g.moveTo(cx, y); bg.moveTo(cx, y);
    while (y < 512) {
      y += 16 + Math.random() * 24;
      cx += (Math.random() - 0.5) * 9;
      g.lineTo(cx, y); bg.lineTo(cx, y);
    }
    g.stroke(); bg.stroke();
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 6 + Math.random() * 16;
    const rot = (Math.random() - 0.5) * 0.35;
    g.strokeStyle = 'rgba(12,8,5,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, y, r, r * 0.32, rot, 0, Math.PI * 2); g.stroke();
    bg.strokeStyle = 'rgba(18,18,18,0.6)'; bg.lineWidth = 2.5;
    bg.beginPath(); bg.ellipse(x, y, r, r * 0.32, rot, 0, Math.PI * 2); bg.stroke();
  }
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 512;
    const y = Math.pow(Math.random(), 0.7) * 512;
    const r = 10 + Math.random() * 34;
    const mg = g.createRadialGradient(x, y, 2, x, y, r);
    mg.addColorStop(0, `rgba(48,92,38,${0.35 + Math.random() * 0.32})`);
    mg.addColorStop(0.6, `rgba(34,66,28,${0.18 + Math.random() * 0.2})`);
    mg.addColorStop(1, 'rgba(34,66,28,0)');
    g.fillStyle = mg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 3);
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping; bumpMap.repeat.set(2, 3);
  return { map, bumpMap };
}

export function makeForestFloorTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0f1b0f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 14 + Math.random() * 54;
    const rg = g.createRadialGradient(x, y, 2, x, y, r);
    const moss = Math.random() < 0.65;
    rg.addColorStop(0, moss ? 'rgba(42,78,32,0.36)' : 'rgba(56,42,24,0.3)');
    rg.addColorStop(1, 'rgba(15,27,15,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 320; i++) {
    g.fillStyle = Math.random() < 0.42 ? 'rgba(104,128,54,0.38)' : 'rgba(78,56,30,0.34)';
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4.5, 1 + Math.random() * 2, Math.random() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 6);
  return tex;
}

export function makeMarbleFloorTextures() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const tiles = 4, s = 512 / tiles;
  for (let ry = 0; ry < tiles; ry++) {
    for (let rx = 0; rx < tiles; rx++) {
      const light = (rx + ry) % 2 === 0;
      g.fillStyle = light ? '#cbc2b2' : '#201e25';
      g.fillRect(rx * s, ry * s, s, s);
      g.save(); g.beginPath(); g.rect(rx * s, ry * s, s, s); g.clip();
      for (let v = 0; v < 8; v++) {
        g.strokeStyle = light ? `rgba(110,104,96,${0.12 + Math.random() * 0.14})` : `rgba(170,162,150,${0.1 + Math.random() * 0.14})`;
        g.lineWidth = 0.8 + Math.random() * 2.1;
        g.beginPath();
        let px = rx * s + Math.random() * s, py = ry * s;
        g.moveTo(px, py);
        while (py < (ry + 1) * s) { py += 18; px += (Math.random() - 0.5) * 26; g.lineTo(px, py); }
        g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(196,162,92,0.42)';
      g.lineWidth = 2;
      g.strokeRect(rx * s + 1, ry * s + 1, s - 2, s - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 8);
  return tex;
}

export function makeStainedGlassTexture(variant = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 768;
  const g = c.getContext('2d');
  g.fillStyle = '#0c0b10'; g.fillRect(0, 0, 256, 768);

  g.save();
  g.beginPath();
  g.moveTo(14, 756); g.lineTo(14, 210);
  g.quadraticCurveTo(18, 70, 128, 16);
  g.quadraticCurveTo(238, 70, 242, 210);
  g.lineTo(242, 756); g.closePath();
  g.clip();

  const bg = g.createLinearGradient(0, 16, 0, 756);
  if (variant === 1) {
    bg.addColorStop(0, '#fff7c4'); bg.addColorStop(0.28, '#f0be56');
    bg.addColorStop(0.62, '#3d74b2'); bg.addColorStop(1, '#1e3556');
  } else {
    bg.addColorStop(0, '#ffeba2'); bg.addColorStop(0.32, '#cf9238');
    bg.addColorStop(0.65, '#2b6182'); bg.addColorStop(1, '#193242');
  }
  g.fillStyle = bg; g.fillRect(0, 0, 256, 768);

  const step = 36;
  const palette = variant === 1
    ? ['rgba(255,236,148,0.48)', 'rgba(226,170,70,0.4)', 'rgba(72,148,224,0.42)', 'rgba(196,64,58,0.34)']
    : ['rgba(255,224,132,0.38)', 'rgba(62,134,198,0.44)', 'rgba(48,154,122,0.38)', 'rgba(222,140,54,0.38)'];
  for (let y = 0; y < 780; y += step) {
    for (let x = 0; x < 280; x += step) {
      g.fillStyle = palette[(x / step + y / step) % palette.length];
      g.beginPath();
      g.moveTo(x, y - step / 2); g.lineTo(x + step / 2, y);
      g.lineTo(x, y + step / 2); g.lineTo(x - step / 2, y); g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(18,16,22,0.68)'; g.lineWidth = 2; g.stroke();
    }
  }

  const rg = g.createRadialGradient(128, 175, 8, 128, 175, 88);
  rg.addColorStop(0, 'rgba(255,252,218,0.98)');
  rg.addColorStop(0.5, 'rgba(252,202,82,0.8)');
  rg.addColorStop(1, 'rgba(252,202,82,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(128, 175, 88, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#18141a'; g.lineWidth = 5;
  g.beginPath(); g.arc(128, 175, 62, 0, Math.PI * 2); g.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.beginPath(); g.moveTo(128, 175);
    g.lineTo(128 + Math.cos(a) * 62, 175 + Math.sin(a) * 62); g.stroke();
  }
  if (variant === 1) {
    g.fillStyle = 'rgba(255,246,178,0.94)';
    g.strokeStyle = '#30220a'; g.lineWidth = 3;
    const drawTri = (cx, cy, s) => {
      g.beginPath(); g.moveTo(cx, cy - s); g.lineTo(cx - s * 0.95, cy + s * 0.72);
      g.lineTo(cx + s * 0.95, cy + s * 0.72); g.closePath(); g.fill(); g.stroke();
    };
    drawTri(128, 340, 26); drawTri(103, 384, 26); drawTri(153, 384, 26);
  }

  g.strokeStyle = '#161318'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(88, 756); g.lineTo(88, 225); g.moveTo(168, 756); g.lineTo(168, 225); g.stroke();
  for (const ty of [250, 440, 610]) {
    g.beginPath(); g.moveTo(14, ty); g.lineTo(242, ty); g.stroke();
  }
  g.restore();

  g.strokeStyle = '#2c2724'; g.lineWidth = 14;
  g.beginPath();
  g.moveTo(14, 756); g.lineTo(14, 210);
  g.quadraticCurveTo(18, 70, 128, 16);
  g.quadraticCurveTo(238, 70, 242, 210);
  g.lineTo(242, 756); g.closePath(); g.stroke();
  return new THREE.CanvasTexture(c);
}

export function makeTriforceBumpTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#d8d8d8'; g.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const r = 24 + i * 18;
    g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke();
  }
  g.strokeStyle = '#404040'; g.lineWidth = 2;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeShrineRuneTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#040a12'; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = '#38e8ff'; g.lineWidth = 3;
  // Geometric Sheikah/Zonai-inspired glowing circuitry
  g.strokeRect(18, 18, 220, 476);
  g.strokeRect(32, 32, 192, 448);
  for (let y = 76; y < 460; y += 64) {
    g.beginPath();
    g.moveTo(32, y); g.lineTo(84, y); g.lineTo(104, y - 20); g.lineTo(152, y - 20); g.lineTo(172, y); g.lineTo(224, y);
    g.stroke();
    g.beginPath(); g.arc(128, y - 20, 10, 0, Math.PI * 2); g.stroke();
  }
  // Central eye / diamond crest
  g.strokeStyle = '#92f8ff'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(128, 180); g.lineTo(188, 256); g.lineTo(128, 332); g.lineTo(68, 256); g.closePath(); g.stroke();
  g.beginPath(); g.arc(128, 256, 26, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#a8fbff'; g.beginPath(); g.arc(128, 256, 10, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}

export function makeProphecyTabletTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0d0606'; g.fillRect(0, 0, 512, 512);
  // Ancient carved stone grain
  for (let i = 0; i < 600; i++) {
    g.fillStyle = `rgba(40,22,20,${Math.random() * 0.28})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 14, 2 + Math.random() * 6);
  }
  // Crimson calamity geometric rings & serpent/flame sigils
  g.strokeStyle = '#e02818'; g.lineWidth = 5;
  g.shadowColor = '#ff2810'; g.shadowBlur = 18;
  g.beginPath(); g.arc(256, 256, 200, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(256, 256, 152, 0, Math.PI * 2); g.stroke();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256 + Math.cos(a) * 152, 256 + Math.sin(a) * 152);
    g.lineTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200);
    g.stroke();
  }
  // Inverted calamity emblem
  g.beginPath();
  g.moveTo(256, 370); g.lineTo(156, 180); g.lineTo(356, 180); g.closePath();
  g.stroke();
  // Glowing twin eyes inside tablet
  g.fillStyle = '#ff3218';
  g.beginPath(); g.ellipse(212, 248, 28, 10, 0.25, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(300, 248, 28, 10, -0.25, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}
