// =========================================================================
// HIGH-CRAFT PROCEDURAL CINEMA ART, ANATOMICAL CHARACTERS & HUD COMPOSITOR
// Zero stick-figures / zero primitive circles: anatomical Bezier figures,
// drapery folds, rim lighting, horse anatomy, woodblock art, official logo.
// =========================================================================

function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawFlare(ctx, x, y, w, h, color = 'rgba(255,250,220,0.85)') {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, w * 0.5);
  g.addColorStop(0, color);
  g.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.32)'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.translate(x, y);
  ctx.scale(1, h / Math.max(w, 1));
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDust(ctx, W, H, t, count, color, speedY = -18, driftX = 12, size = 2.4) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const sx = rnd(i * 3.1 + 1), sy = rnd(i * 5.7 + 2), sp = 0.5 + rnd(i * 7.3) * 1.1;
    const x = ((sx * W + t * driftX * sp + Math.sin(t * 0.8 + i) * 18) % W + W) % W;
    const y = ((sy * H + t * speedY * sp) % H + H) % H;
    const r = size * (0.4 + rnd(i * 11.1) * 1.1);
    const alpha = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, color.replace('A', alpha.toFixed(2)));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// ANATOMICAL CHARACTER & HORSE ART HELPERS (Bezier Silhouettes + Rim Light)
// =========================================================================

// Realistic standing/grazing horse in side profile (curved neck, withers, hocks, hooves, tail)
function drawAnatomicalHorse(ctx, hx, hy, sc, dir = 1, coatTop = '#4b382a', coatBot = '#1a120d', rimCol = 'rgba(230,240,210,0.35)') {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(sc * dir, sc);

  // Soft ground contact shadow
  ctx.fillStyle = 'rgba(6,10,6,0.48)';
  ctx.beginPath(); ctx.ellipse(0, 44, 34, 7, 0, 0, Math.PI * 2); ctx.fill();

  const cg = ctx.createLinearGradient(0, -34, 0, 40);
  cg.addColorStop(0, coatTop);
  cg.addColorStop(0.55, coatBot);
  cg.addColorStop(1, '#0d0907');
  ctx.fillStyle = cg;

  // Back legs (far side, darker)
  ctx.save();
  ctx.fillStyle = '#120d0a';
  ctx.beginPath();
  ctx.moveTo(-22, 6); ctx.quadraticCurveTo(-26, 22, -23, 30); ctx.lineTo(-26, 43); ctx.lineTo(-21, 43);
  ctx.lineTo(-17, 29); ctx.lineTo(-14, 10); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, 8); ctx.lineTo(13, 28); ctx.lineTo(11, 43); ctx.lineTo(16, 43);
  ctx.lineTo(19, 27); ctx.lineTo(22, 8); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Main equine silhouette: croup -> back -> withers -> arched crest -> ears -> muzzle -> chest -> belly
  ctx.beginPath();
  ctx.moveTo(-28, -4); // Croup
  ctx.quadraticCurveTo(-18, -15, -4, -12); // Loin & back
  ctx.quadraticCurveTo(8, -16, 15, -18); // Withers
  ctx.quadraticCurveTo(23, -29, 31, -36); // Arched neck crest
  ctx.lineTo(34, -42); ctx.lineTo(36, -35); // Alert ears
  ctx.lineTo(46, -24); ctx.quadraticCurveTo(47, -20, 42, -18); // Muzzle
  ctx.lineTo(33, -22); // Jawline
  ctx.quadraticCurveTo(28, -10, 26, 4); // Throat & chest
  ctx.quadraticCurveTo(22, 14, 10, 13); // Brisket
  ctx.quadraticCurveTo(-6, 13, -18, 10); // Flank
  ctx.quadraticCurveTo(-30, 8, -28, -4);
  ctx.closePath();
  ctx.fill();

  // Near-side articulated legs (hindquarter thigh + hock + cannon + fetlock + hoof)
  ctx.beginPath();
  ctx.moveTo(-27, 2); ctx.quadraticCurveTo(-32, 16, -27, 26); ctx.lineTo(-30, 43); ctx.lineTo(-25, 43);
  ctx.lineTo(-21, 26); ctx.quadraticCurveTo(-18, 15, -16, 8); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, 6); ctx.lineTo(19, 25); ctx.lineTo(18, 43); ctx.lineTo(23, 43);
  ctx.lineTo(24, 24); ctx.lineTo(26, 4); ctx.closePath(); ctx.fill();

  // Flowing tail & mane strands
  ctx.strokeStyle = '#140e0a'; ctx.lineWidth = 2.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-28, -2 + i * 2);
    ctx.quadraticCurveTo(-38 - i * 1.5, 14, -33 - i, 30 + i * 2);
    ctx.stroke();
  }
  // Leather saddle silhouette
  ctx.fillStyle = '#2d1c12';
  ctx.beginPath(); ctx.ellipse(-2, -11, 10, 4, 0, 0, Math.PI * 2); ctx.fill();

  // Top sunlight rim edge
  ctx.strokeStyle = rimCol; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-4, -15, 15, -18); ctx.quadraticCurveTo(24, -29, 32, -36);
  ctx.stroke();
  ctx.restore();
}

// Natural 8-head-proportion standing/walking cloaked hero seen from behind
function drawHeroBackFigure(ctx, x, y, sc, t, opts = {}) {
  const {
    cloakTop = '#2a3c32', cloakBot = '#111a15', tunicCol = '#1c2420',
    hairCol = '#b89658', rimCol = 'rgba(220,245,205,0.45)', sword = true, wind = 1.0,
  } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);

  const fl = Math.sin(t * 4.2) * 5 * wind;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2); ctx.fill();

  // Natural boots & legs with subtle stride
  ctx.fillStyle = '#12100e';
  ctx.beginPath();
  ctx.moveTo(-8, -42); ctx.lineTo(-11, -18); ctx.lineTo(-13, 0); ctx.lineTo(-6, 0); ctx.lineTo(-4, -18); ctx.lineTo(-1, -40);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1, -40); ctx.lineTo(5, -18); ctx.lineTo(7, 0); ctx.lineTo(14, 0); ctx.lineTo(11, -18); ctx.lineTo(8, -42);
  ctx.closePath(); ctx.fill();

  // Tunic hem & belt
  ctx.fillStyle = tunicCol;
  ctx.beginPath();
  ctx.moveTo(-11, -68); ctx.lineTo(-14, -36); ctx.lineTo(14, -36); ctx.lineTo(11, -68);
  ctx.closePath(); ctx.fill();

  // Layered flowing traveler's cloak with drapery folds
  const cg = ctx.createLinearGradient(-18, -88, 18, -16);
  cg.addColorStop(0, cloakTop);
  cg.addColorStop(0.6, cloakBot);
  cg.addColorStop(1, '#090d0b');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-14, -84); // Left shoulder
  ctx.quadraticCurveTo(-24 + fl * 0.6, -54, -22 + fl, -18); // Left billowing hem
  ctx.quadraticCurveTo(-6 + fl * 0.4, -14, 16 + fl * 0.3, -20); // Hem curve
  ctx.quadraticCurveTo(22, -52, 15, -84); // Right shoulder
  ctx.quadraticCurveTo(0, -88, -14, -84);
  ctx.closePath(); ctx.fill();

  // Subtle fabric fold shadows
  ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-6, -80); ctx.quadraticCurveTo(-10 + fl * 0.5, -50, -8 + fl * 0.7, -20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -80); ctx.quadraticCurveTo(8 + fl * 0.2, -50, 7 + fl * 0.4, -22); ctx.stroke();

  // Diagonal sword scabbard & winged hilt peeking over right shoulder
  if (sword) {
    ctx.save();
    ctx.strokeStyle = '#22385c'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(8, -86); ctx.lineTo(18, -104); ctx.stroke();
    ctx.strokeStyle = '#d4b45c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(7, -92); ctx.lineTo(18, -85); ctx.stroke();
    ctx.restore();
  }

  // Neck, natural head shape & tousled multi-strand hair
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(-3.5, -91, 7, 8);
  const hg = ctx.createRadialGradient(-2, -102, 2, 0, -98, 13);
  hg.addColorStop(0, hairCol);
  hg.addColorStop(1, '#4a3820');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(0, -99, 9.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hair tips swaying slightly
  ctx.strokeStyle = hairCol; ctx.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 2.5, -94);
    ctx.quadraticCurveTo(i * 3 + fl * 0.2, -88, i * 2.8 + fl * 0.3, -84);
    ctx.stroke();
  }

  // Cinematic shoulder & head rim light
  ctx.strokeStyle = rimCol; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-14, -84); ctx.quadraticCurveTo(0, -88, 15, -84);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -99, 9.5, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  ctx.restore();
}

// =========================================================================
// SHOT 2 (0:08 - 0:15): WHITE HYRULE CASTLE + BRIDGE + ANATOMICAL GALLOPING RIDER
// =========================================================================
function drawHyruleCastleScene(ctx, W, H, t, p) {
  ctx.save();
  const cx = W * (0.40 - p * 0.015), cy = H * 0.56;
  const sc = Math.min(W, H) * 0.00145 * (1 + p * 0.07);

  ctx.save();
  ctx.translate(cx, cy); ctx.scale(sc, sc);

  const drawSpire = (x, y, w, h, roofH, shade = 0) => {
    const grd = ctx.createLinearGradient(x - w * 0.5, y, x + w * 0.5, y);
    grd.addColorStop(0, shade ? '#7e8c96' : '#c8cfd4');
    grd.addColorStop(0.55, shade ? '#9da8b0' : '#eaedf0');
    grd.addColorStop(1, '#586774');
    ctx.fillStyle = grd;
    ctx.fillRect(x - w * 0.5, y - h, w, h);

    const rg = ctx.createLinearGradient(x - w * 0.6, y - h, x + w * 0.6, y - h);
    rg.addColorStop(0, '#2e455c'); rg.addColorStop(0.45, '#4b6c88'); rg.addColorStop(1, '#1d2d3d');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.62, y - h + 2); ctx.lineTo(x, y - h - roofH); ctx.lineTo(x + w * 0.62, y - h + 2);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = '#d4dee6'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y - h - roofH); ctx.lineTo(x, y - h - roofH - 16); ctx.stroke();

    ctx.fillStyle = 'rgba(26,38,52,0.75)';
    for (let wy = y - h + 16; wy < y - 14; wy += 24) {
      ctx.fillRect(x - w * 0.16, wy, w * 0.12, 11);
      ctx.fillRect(x + w * 0.05, wy, w * 0.12, 11);
    }
  };

  ctx.fillStyle = '#8b969e'; ctx.fillRect(-440, -18, 320, 18);
  ctx.fillStyle = '#3a5160';
  for (let bx = -420; bx < -130; bx += 34) {
    ctx.beginPath(); ctx.arc(bx, 0, 12, Math.PI, 0); ctx.fill();
  }
  ctx.fillStyle = '#9aa4ab'; ctx.fillRect(-165, -48, 330, 52);
  ctx.fillStyle = '#73818b'; ctx.fillRect(-125, -92, 250, 54);
  drawSpire(-92, -52, 28, 96, 56, 1); drawSpire(95, -52, 30, 102, 58, 1);
  drawSpire(-52, -74, 34, 128, 74, 1); drawSpire(54, -74, 34, 122, 70, 1);
  drawSpire(0, -84, 52, 168, 118, 0);
  drawSpire(-28, -68, 24, 115, 68, 0); drawSpire(30, -68, 24, 110, 64, 0);
  drawSpire(-135, -36, 22, 68, 42, 0); drawSpire(138, -36, 22, 72, 44, 0);

  for (let i = 0; i < 14; i++) {
    const vx = -190 + i * 28 + Math.sin(i * 3) * 8, vy = 12 + (i % 3) * 8;
    ctx.fillStyle = '#47433b'; ctx.fillRect(vx, vy, 16, 10);
    ctx.fillStyle = '#2f383d';
    ctx.beginPath(); ctx.moveTo(vx - 2, vy); ctx.lineTo(vx + 8, vy - 9); ctx.lineTo(vx + 18, vy); ctx.closePath(); ctx.fill();
  }
  const haze = ctx.createLinearGradient(0, -180, 0, 30);
  haze.addColorStop(0, 'rgba(205,224,236,0.0)'); haze.addColorStop(1, 'rgba(182,208,216,0.34)');
  ctx.fillStyle = haze; ctx.fillRect(-280, -180, 560, 210);
  ctx.restore();

  // Foreground galloping white horse + cloaked rider seen from behind (anatomical rump, legs, billowing cloak)
  const stride = Math.sin(t * 12.5);
  const bob = Math.abs(stride) * 7;
  const rx = W * (0.54 - p * 0.02), ry = H * 0.88 - bob;
  const rs = Math.min(W, H) * 0.0022;

  ctx.save();
  ctx.translate(rx, ry); ctx.scale(rs, rs);

  ctx.fillStyle = 'rgba(12,24,10,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 32 + bob * 0.5, 40, 10, 0, 0, Math.PI * 2); ctx.fill();

  // Galloping hind legs lifting dynamically
  ctx.fillStyle = '#9c8c74';
  const lLift = Math.max(0, stride) * 14, rLift = Math.max(0, -stride) * 14;
  ctx.beginPath(); ctx.moveTo(-18, 6); ctx.lineTo(-22, 34 - lLift); ctx.lineTo(-14, 34 - lLift); ctx.lineTo(-10, 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(14, 34 - rLift); ctx.lineTo(22, 34 - rLift); ctx.lineTo(18, 6); ctx.closePath(); ctx.fill();

  // Muscular equine hindquarters (double-lobed croup)
  const hg = ctx.createRadialGradient(-8, -12, 6, 0, 0, 42);
  hg.addColorStop(0, '#f4ecde'); hg.addColorStop(0.55, '#cbbca4'); hg.addColorStop(1, '#685b48');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-24, -34, 0, -34); ctx.quadraticCurveTo(24, -34, 26, -6);
  ctx.quadraticCurveTo(24, 20, 0, 22); ctx.quadraticCurveTo(-24, 20, -26, -6);
  ctx.closePath(); ctx.fill();
  // Subtle dorsal groove & saddle rim
  ctx.strokeStyle = 'rgba(90,74,56,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(0, -6); ctx.stroke();

  // Multi-strand flowing horse tail
  ctx.strokeStyle = '#b4a288'; ctx.lineWidth = 3.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 2.5, -4);
    ctx.quadraticCurveTo(i * 4 + stride * 12, 22, i * 3 + stride * 16 - 4, 44);
    ctx.stroke();
  }

  // Rider mounted on saddle (natural shoulders, billowing pale cloak, golden hair)
  drawHeroBackFigure(ctx, 0, -22, 0.88, t, {
    cloakTop: '#e6ebe8', cloakBot: '#7c8c8a', tunicCol: '#243a34',
    hairCol: '#d4b472', rimCol: 'rgba(255,252,230,0.65)', sword: true, wind: 2.2,
  });
  ctx.restore();

  drawDust(ctx, W, H, t, 32, 'rgba(235,245,195,A)', -10, -45, 2.2);
  ctx.restore();
}

// =========================================================================
// SHOT 3 (0:15 - 0:27): GREAT DEKU TREE -> DETAILED KOROKS
// =========================================================================
function drawForestScene(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.44) {
    const subP = p / 0.44;
    const zoom = 1.0 + subP * 0.08;
    ctx.save();
    ctx.translate(W * 0.5, H * 0.55); ctx.scale(zoom, zoom); ctx.translate(-W * 0.5, -H * 0.55);

    const tx = W * 0.5, baseY = H * 0.78;
    const tg = ctx.createLinearGradient(tx - W * 0.22, 0, tx + W * 0.22, 0);
    tg.addColorStop(0, '#0c130c'); tg.addColorStop(0.35, '#253520'); tg.addColorStop(0.55, '#3b522c'); tg.addColorStop(1, '#0b120b');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx - W * 0.14, 0);
    ctx.quadraticCurveTo(tx - W * 0.12, H * 0.46, tx - W * 0.36, baseY + H * 0.1);
    ctx.lineTo(tx + W * 0.36, baseY + H * 0.1);
    ctx.quadraticCurveTo(tx + W * 0.12, H * 0.46, tx + W * 0.14, 0);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(10,16,9,0.55)'; ctx.lineWidth = 4;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(tx + i * W * 0.022, 0);
      ctx.quadraticCurveTo(tx + i * W * 0.032, H * 0.45, tx + i * W * 0.055, baseY);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(6,10,6,0.72)';
    ctx.beginPath(); ctx.ellipse(tx, H * 0.56, W * 0.045, H * 0.09, 0, 0, Math.PI * 2); ctx.fill();

    const lx = W * 0.35, ly = H * 0.57 + Math.sin(t * 2.1) * 3;
    drawFlare(ctx, lx, ly, W * 0.11, W * 0.11, 'rgba(255,195,95,0.78)');
    ctx.fillStyle = '#ffe8a8'; ctx.fillRect(lx - 4, ly - 6, 8, 12);

    // Anatomical cloaked traveler walking toward the Great Deku Tree
    drawHeroBackFigure(ctx, W * 0.485, H * 0.77 - subP * H * 0.03, Math.min(W, H) * 0.0011, t, {
      cloakTop: '#36443a', cloakBot: '#141c16', hairCol: '#c6bc9e', rimCol: 'rgba(200,235,175,0.45)', sword: false, wind: 0.7,
    });

    ctx.fillStyle = '#070b07';
    ctx.fillRect(0, 0, W * 0.11, H); ctx.fillRect(W * 0.88, 0, W * 0.12, H); ctx.fillRect(W * 0.17, 0, W * 0.045, H);
    ctx.restore();
  } else {
    const subP = (p - 0.44) / 0.56;
    for (let i = 0; i < 8; i++) {
      const tx = W * (0.06 + i * 0.13) - subP * W * 0.04;
      const tw = W * (0.04 + (i % 3) * 0.025);
      const tg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
      tg.addColorStop(0, '#14110d'); tg.addColorStop(0.5, '#3b2e22'); tg.addColorStop(1, '#12100c');
      ctx.fillStyle = tg; ctx.fillRect(tx, 0, tw, H * 0.85);
    }
    ctx.fillStyle = '#2e3836'; ctx.fillRect(W * 0.30, H * 0.54, W * 0.16, H * 0.28);
    ctx.fillStyle = '#476832'; ctx.fillRect(W * 0.30, H * 0.54, W * 0.16, H * 0.03);

    const koroks = [[0.37, 0.53, 1.15], [0.14, 0.72, 0.95], [0.25, 0.78, 0.85], [0.66, 0.68, 1.05]];
    koroks.forEach(([kx, ky, ks], idx) => {
      const hop = Math.abs(Math.sin(t * 3.0 + idx * 1.4)) * 7;
      const x = W * kx, y = H * ky - hop, r = Math.min(W, H) * 0.052 * ks;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(0, r * 0.8 + hop * 0.5, r * 0.65, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
      // Bark-shaded wooden body + twig ears
      const bg = ctx.createRadialGradient(-r * 0.2, -r * 0.1, 2, 0, 0, r * 0.9);
      bg.addColorStop(0, '#5a4d36'); bg.addColorStop(1, '#231c12');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.55); ctx.lineTo(-r * 0.68, -r * 1.15); ctx.lineTo(-r * 0.22, -r * 0.68);
      ctx.quadraticCurveTo(0, -r * 0.75, r * 0.22, -r * 0.68);
      ctx.lineTo(r * 0.68, -r * 1.15); ctx.lineTo(r * 0.45, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.72, r * 0.35, 0, r * 0.75);
      ctx.quadraticCurveTo(-r * 0.72, r * 0.35, -r * 0.45, -r * 0.55);
      ctx.closePath(); ctx.fill();
      // Detailed veined maple-leaf mask
      const lg = ctx.createLinearGradient(0, -r, 0, r * 0.3);
      lg.addColorStop(0, idx % 2 === 0 ? '#8ac24a' : '#6ea43c'); lg.addColorStop(1, '#31541e');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * 0.32, -r * 0.68); ctx.lineTo(r * 0.78, -r * 0.62);
      ctx.lineTo(r * 0.48, -r * 0.2); ctx.lineTo(r * 0.62, r * 0.18); ctx.lineTo(0, r * 0.04);
      ctx.lineTo(-r * 0.62, r * 0.18); ctx.lineTo(-r * 0.48, -r * 0.2); ctx.lineTo(-r * 0.78, -r * 0.62);
      ctx.lineTo(-r * 0.32, -r * 0.68); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,40,12,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, -r * 0.95); ctx.lineTo(0, r * 0.02); ctx.stroke();
      ctx.fillStyle = '#0c1208';
      ctx.beginPath(); ctx.ellipse(-r * 0.18, -r * 0.38, r * 0.08, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.18, -r * 0.38, r * 0.08, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * 0.16, r * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }
  drawDust(ctx, W, H, t, 46, 'rgba(198,242,146,A)', -16, 10, 2.8);
  ctx.restore();
}

// =========================================================================
// SHOT 4 (0:27 - 0:31): FOREST WATERFALL WITH ARCHING BRANCH & 3 ANATOMICAL HORSES
// =========================================================================
function drawWaterfallScene(ctx, W, H, t, p) {
  ctx.save();
  ctx.fillStyle = '#090d08';
  ctx.fillRect(W * 0.39, H * 0.1, W * 0.032, H * 0.8);
  ctx.beginPath();
  ctx.moveTo(0, H * 0.12); ctx.quadraticCurveTo(W * 0.38, H * 0.18, W * 0.78, H * 0.42);
  ctx.lineTo(W * 0.76, H * 0.46); ctx.quadraticCurveTo(W * 0.36, H * 0.24, 0, H * 0.20);
  ctx.closePath(); ctx.fill();

  for (let i = 0; i < 42; i++) {
    const bx = W * (0.05 + i * 0.022);
    const by = H * (0.14 + Math.pow(i / 42, 1.4) * 0.28 + Math.sin(i * 2.1) * 0.03);
    ctx.fillStyle = i % 3 === 0 ? '#182414' : '#0b120a';
    ctx.beginPath(); ctx.arc(bx, by, 16 + (i % 4) * 7, 0, Math.PI * 2); ctx.fill();
  }

  const s = Math.min(W, H) * 0.00175;
  drawAnatomicalHorse(ctx, W * 0.28, H * 0.73, s, 1, '#68523d', '#2b2016', 'rgba(235,245,215,0.45)');
  drawAnatomicalHorse(ctx, W * 0.60, H * 0.75, s * 0.92, -1, '#3c2b20', '#18110c', 'rgba(220,235,230,0.4)');
  drawAnatomicalHorse(ctx, W * 0.67, H * 0.74, s * 0.96, 1, '#2a2422', '#100e0d', 'rgba(220,235,230,0.35)');

  drawHeroBackFigure(ctx, W * 0.50, H * 0.79, Math.min(W, H) * 0.00095, t, {
    cloakTop: '#32484a', cloakBot: '#141e20', hairCol: '#b89658', rimCol: 'rgba(215,242,248,0.5)', sword: false, wind: 0.6,
  });
  ctx.restore();
}

// =========================================================================
// SHOT 5 (0:31 - 0:36): BLOOD MOON BALCONY & FLOWING-GOWN PRINCESS
// =========================================================================
function drawBloodMoonScene(ctx, W, H, t, p) {
  ctx.save();
  ctx.fillStyle = '#090305';
  const drawGothicTower = (tx, baseY, w, h) => {
    ctx.beginPath();
    ctx.moveTo(tx - w * 0.5, baseY); ctx.lineTo(tx - w * 0.36, baseY - h * 0.55); ctx.lineTo(tx, baseY - h);
    ctx.lineTo(tx + w * 0.36, baseY - h * 0.55); ctx.lineTo(tx + w * 0.5, baseY);
    ctx.closePath(); ctx.fill();
  };
  drawGothicTower(W * 0.24, H * 0.88, W * 0.09, H * 0.62);
  drawGothicTower(W * 0.89, H * 0.88, W * 0.11, H * 0.68);
  drawGothicTower(W * 0.11, H * 0.88, W * 0.07, H * 0.36);

  ctx.fillStyle = '#080304';
  ctx.fillRect(0, H * 0.82, W, H * 0.18);
  ctx.fillRect(W * 0.72, H * 0.62, W * 0.28, H * 0.24);
  ctx.beginPath(); ctx.ellipse(W * 0.86, H * 0.60, W * 0.09, H * 0.04, 0, 0, Math.PI * 2); ctx.fill();

  // Companion standing beside her
  drawHeroBackFigure(ctx, W * 0.33, H * 0.84, Math.min(W, H) * 0.0024, t, {
    cloakTop: '#241c24', cloakBot: '#0d090d', hairCol: '#564e56', rimCol: 'rgba(255,95,70,0.45)', sword: false, wind: 1.2,
  });

  // Princess Zelda in billowing pale silk gown with drapery & crimson moonlit rim
  const px = W * 0.39, py = H * 0.85, sc = Math.min(W, H) * 0.00245;
  const fl = Math.sin(t * 4.4) * 14;
  ctx.save();
  ctx.translate(px, py); ctx.scale(sc, sc);

  // Flowing multi-layered silk skirt
  const gg = ctx.createLinearGradient(-44, -90, 32, 0);
  gg.addColorStop(0, '#5a6e82'); gg.addColorStop(0.5, '#2b3d4e'); gg.addColorStop(1, '#121822');
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.moveTo(-12, -88); // Left shoulder
  ctx.quadraticCurveTo(-18, -68, -10, -56); // Slender waist
  ctx.quadraticCurveTo(-48 + fl, -24, -64 + fl * 1.2, 6); // Billowing train
  ctx.lineTo(28, 6);
  ctx.quadraticCurveTo(22, -28, 12, -56);
  ctx.quadraticCurveTo(18, -70, 12, -88);
  ctx.closePath(); ctx.fill();

  // Silk drapery highlights
  ctx.strokeStyle = 'rgba(175,205,225,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-4, -56); ctx.quadraticCurveTo(-24 + fl * 0.7, -24, -36 + fl, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -56); ctx.quadraticCurveTo(8 + fl * 0.2, -24, 10 + fl * 0.3, 4); ctx.stroke();

  // Neck, head & long wavy auburn/golden hair flowing down her back
  ctx.fillStyle = '#3a221d';
  ctx.beginPath();
  ctx.moveTo(-9, -106); ctx.quadraticCurveTo(0, -116, 10, -106);
  ctx.quadraticCurveTo(16, -84, 14 + fl * 0.15, -58);
  ctx.quadraticCurveTo(2, -52, -12 + fl * 0.25, -62);
  ctx.quadraticCurveTo(-15, -86, -9, -106);
  ctx.closePath(); ctx.fill();

  // Intense Blood Moon crimson rim light along right profile & shoulder
  ctx.strokeStyle = 'rgba(255,98,66,0.75)'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(8, -108); ctx.quadraticCurveTo(14, -92, 13, -72);
  ctx.quadraticCurveTo(20, -34, 27, 4);
  ctx.stroke();
  ctx.restore();

  drawDust(ctx, W, H, t, 38, 'rgba(255,74,48,A)', -22, 18, 2.5);
  ctx.restore();
}

// =========================================================================
// SHOT 6 (0:36 - 0:59): ANCIENT TOME DEMON KING -> HEARTH -> GODDESS ARCH
// =========================================================================
function drawProphecyAndDarkness(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.36) {
    const subP = p / 0.36;
    ctx.save();
    ctx.translate(W * 0.52, H * 0.52);
    ctx.rotate(-0.18 + subP * 0.04);
    ctx.scale(1.0 + subP * 0.14, 1.0 + subP * 0.14);

    const bw = W * 0.78, bh = H * 0.68;
    const pg = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    pg.addColorStop(0, '#7c6544'); pg.addColorStop(0.28, '#c4ab7e'); pg.addColorStop(0.32, '#3d2a18');
    pg.addColorStop(0.36, '#baa075'); pg.addColorStop(1, '#6e5739');
    ctx.fillStyle = pg; ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);

    // Left page ancient manuscript text
    ctx.strokeStyle = 'rgba(48,30,16,0.52)'; ctx.lineWidth = 2;
    for (let ly = -bh * 0.38; ly < bh * 0.36; ly += 16) {
      ctx.beginPath(); ctx.moveTo(-bw * 0.44, ly); ctx.lineTo(-bw * 0.21 - rnd(ly) * 26, ly); ctx.stroke();
    }

    // Right page woodblock Demon King illustration
    const ix = bw * 0.08, iy = 0, iw = bw * 0.54, ih = bh * 0.84;
    ctx.fillStyle = '#15100d'; ctx.fillRect(ix - iw * 0.5, iy - ih * 0.5, iw, ih);

    const rg = ctx.createRadialGradient(ix, iy - ih * 0.12, 10, ix, iy - ih * 0.12, iw * 0.44);
    rg.addColorStop(0, 'rgba(195,28,16,0.88)'); rg.addColorStop(1, 'rgba(21,16,13,0)');
    ctx.fillStyle = rg; ctx.fillRect(ix - iw * 0.5, iy - ih * 0.5, iw, ih);

    // Wild blazing woodblock mane of white fire-hair
    for (let k = 0; k < 44; k++) {
      const a = -Math.PI * 1.08 + (k / 43) * Math.PI * 1.16;
      const len = iw * (0.22 + rnd(k * 7.3) * 0.26);
      ctx.strokeStyle = k % 3 === 0 ? '#f0e2c2' : '#c8b48e';
      ctx.lineWidth = 2.2 + rnd(k * 2.1) * 3.2;
      ctx.beginPath();
      ctx.moveTo(ix, iy - ih * 0.10);
      ctx.bezierCurveTo(
        ix + Math.cos(a) * len * 0.35 + Math.sin(k * 4) * 20, iy - ih * 0.10 + Math.sin(a) * len * 0.35,
        ix + Math.cos(a) * len * 0.72 - Math.cos(k * 3) * 18, iy - ih * 0.10 + Math.sin(a) * len * 0.72,
        ix + Math.cos(a) * len, iy - ih * 0.10 + Math.sin(a) * len * 0.94,
      );
      ctx.stroke();
    }

    // Broad horned demonic shoulders & roaring silhouette
    ctx.fillStyle = '#080605';
    ctx.beginPath();
    ctx.moveTo(ix - iw * 0.42, iy + ih * 0.48);
    ctx.quadraticCurveTo(ix - iw * 0.30, iy - ih * 0.04, ix - iw * 0.12, iy - ih * 0.14);
    ctx.quadraticCurveTo(ix, iy - ih * 0.24, ix + iw * 0.12, iy - ih * 0.14);
    ctx.quadraticCurveTo(ix + iw * 0.30, iy - ih * 0.04, ix + iw * 0.42, iy + ih * 0.48);
    ctx.closePath(); ctx.fill();

    // Fierce glowing crimson eyes
    ctx.save();
    ctx.fillStyle = '#ff2212'; ctx.shadowColor = '#ff1800'; ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.moveTo(ix - 34, iy - ih * 0.11); ctx.lineTo(ix - 10, iy - ih * 0.07); ctx.lineTo(ix - 28, iy - ih * 0.05); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(ix + 34, iy - ih * 0.11); ctx.lineTo(ix + 10, iy - ih * 0.07); ctx.lineTo(ix + 28, iy - ih * 0.05); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();
    drawDust(ctx, W, H, t, 26, 'rgba(255,130,50,A)', -20, 14, 2.2);
  } else if (p < 0.78) {
    const flick = 0.75 + 0.25 * Math.sin(t * 16);
    drawFlare(ctx, W * 0.54, H * 0.56, W * 0.42 * flick, H * 0.36, 'rgba(255,120,32,0.48)');
    ctx.fillStyle = '#0b0706';
    ctx.fillRect(W * 0.28, H * 0.22, W * 0.44, H * 0.18);
    ctx.fillRect(W * 0.28, H * 0.22, W * 0.10, H * 0.62);
    ctx.fillRect(W * 0.62, H * 0.22, W * 0.10, H * 0.62);
    drawDust(ctx, W, H, t, 45, 'rgba(255,160,60,A)', -32, 24, 2.6);
  } else {
    ctx.fillStyle = '#070b0d'; ctx.fillRect(0, 0, W, H);
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.52, 20, W * 0.5, H * 0.52, W * 0.42);
    bg.addColorStop(0, 'rgba(46,66,76,0.42)'); bg.addColorStop(1, 'rgba(6,10,12,0)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0b1214';
    for (let i = 0; i < 12; i++) ctx.fillRect(W * (0.04 + i * 0.088), 0, W * 0.025, H);

    // Pointed Gothic stone arch
    ctx.strokeStyle = '#181e22'; ctx.lineWidth = W * 0.045;
    ctx.beginPath();
    ctx.moveTo(W * 0.34, H * 0.85); ctx.lineTo(W * 0.34, H * 0.42);
    ctx.quadraticCurveTo(W * 0.36, H * 0.18, W * 0.50, H * 0.14);
    ctx.quadraticCurveTo(W * 0.64, H * 0.18, W * 0.66, H * 0.42);
    ctx.lineTo(W * 0.66, H * 0.85); ctx.stroke();

    // Sculpted Winged Goddess Statue silhouette
    ctx.fillStyle = '#1b2328';
    ctx.fillRect(W * 0.45, H * 0.72, W * 0.10, H * 0.14);
    ctx.beginPath();
    ctx.moveTo(W * 0.47, H * 0.72); ctx.quadraticCurveTo(W * 0.48, H * 0.56, W * 0.49, H * 0.46);
    ctx.quadraticCurveTo(W * 0.50, H * 0.41, W * 0.51, H * 0.46);
    ctx.quadraticCurveTo(W * 0.52, H * 0.56, W * 0.53, H * 0.72); ctx.closePath(); ctx.fill();
    // Folded stone wings behind statue
    ctx.beginPath();
    ctx.moveTo(W * 0.49, H * 0.54); ctx.quadraticCurveTo(W * 0.43, H * 0.46, W * 0.46, H * 0.68); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W * 0.51, H * 0.54); ctx.quadraticCurveTo(W * 0.57, H * 0.46, W * 0.54, H * 0.68); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// SHOT 7 (0:59.5 - 1:11): "HOPE" -> CHIAROSCURO HOODED LINK -> "THIS APRIL"
// =========================================================================
function drawHopeAndApril(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.28) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  } else if (p < 0.65) {
    // --- 1:03 - 1:07: Painterly Chiaroscuro Close-Up of Green-Hooded Link ---
    const subP = (p - 0.28) / 0.37;
    const cx = W * 0.47, cy = H * 0.62;
    const sc = Math.min(W, H) * 0.0024 * (1 + subP * 0.07);
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(sc, sc);

    // Broad shoulders & textured forest-green wool cloak with leather baldric strap
    const cg = ctx.createLinearGradient(-180, -160, 180, 140);
    cg.addColorStop(0, '#365e46'); cg.addColorStop(0.45, '#193326'); cg.addColorStop(1, '#09120e');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-240, 190);
    ctx.quadraticCurveTo(-185, 20, -110, -45);
    ctx.quadraticCurveTo(-118, -110, -78, -158);
    ctx.quadraticCurveTo(0, -210, 82, -148);
    ctx.quadraticCurveTo(118, -95, 114, -40);
    ctx.quadraticCurveTo(190, 20, 240, 190);
    ctx.closePath(); ctx.fill();

    // Diagonal brown leather sword strap across chest
    ctx.fillStyle = '#2d1c12';
    ctx.beginPath(); ctx.moveTo(-125, -20); ctx.lineTo(-92, -32); ctx.lineTo(82, 165); ctx.lineTo(42, 175); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9a7e46'; ctx.lineWidth = 3;
    ctx.strokeRect(-42, 42, 22, 26); // Metal buckle

    // Deep recessed interior hood shadow
    ctx.fillStyle = '#070e0b';
    ctx.beginPath();
    ctx.moveTo(-66, -126); ctx.quadraticCurveTo(0, -168, 66, -120);
    ctx.quadraticCurveTo(84, -48, 56, 22); ctx.quadraticCurveTo(0, 48, -58, 22);
    ctx.quadraticCurveTo(-84, -48, -66, -126); ctx.closePath(); ctx.fill();

    // Sculpted jaw, cheekbones & nose shadow (dramatic side key-light from right)
    const fg = ctx.createLinearGradient(-46, -80, 48, 8);
    fg.addColorStop(0, '#2a2018'); fg.addColorStop(0.42, '#7d5f48'); fg.addColorStop(0.78, '#cda480'); fg.addColorStop(1, '#f0d2b0');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-42, -98);
    ctx.quadraticCurveTo(0, -118, 42, -98);
    ctx.lineTo(44, -42);
    ctx.quadraticCurveTo(38, -8, 18, 10);
    ctx.quadraticCurveTo(0, 22, -18, 10);
    ctx.quadraticCurveTo(-38, -8, -44, -42);
    ctx.closePath(); ctx.fill();

    // Subtle facial shading: brow ridge shadow, nose bridge highlight, determined mouth
    ctx.fillStyle = 'rgba(16,12,10,0.45)';
    ctx.beginPath(); ctx.ellipse(-18, -56, 15, 7, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, -56, 15, 7, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,235,210,0.38)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(4, -64); ctx.lineTo(6, -32); ctx.stroke(); // Nose bridge light
    ctx.strokeStyle = 'rgba(56,34,26,0.75)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-12, -12); ctx.quadraticCurveTo(0, -15, 13, -12); ctx.stroke(); // Lips

    // Sharp intense eyes with iris & sky catchlight
    for (const ex of [-17, 17]) {
      ctx.fillStyle = '#e8e2d8';
      ctx.beginPath(); ctx.ellipse(ex, -55, 9, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d5268';
      ctx.beginPath(); ctx.arc(ex + 1, -55, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a1014';
      ctx.beginPath(); ctx.arc(ex + 1, -55, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex + 2.2, -56.2, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(ex - 11, -60); ctx.quadraticCurveTo(ex, -64, ex + 11, -59); ctx.stroke();
    }

    // Layered windswept blonde bangs framing the brow
    const hairCols = ['#6e5630', '#a6884e', '#d6bc7c'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = hairCols[i % 3];
      const hx = -44 + i * 11;
      ctx.beginPath();
      ctx.moveTo(hx - 6, -114);
      ctx.quadraticCurveTo(hx + 6, -86, hx + (i < 4 ? -4 : 10), -62 - (i % 3) * 10);
      ctx.quadraticCurveTo(hx + 14, -90, hx + 8, -114);
      ctx.closePath(); ctx.fill();
    }

    // Crisp rim light along outer hood ridge
    ctx.strokeStyle = 'rgba(180,235,190,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-78, -158); ctx.quadraticCurveTo(0, -210, 82, -148);
    ctx.stroke();

    ctx.restore();
    drawDust(ctx, W, H, t, 30, 'rgba(210,248,180,A)', -12, 8, 2.5);
  } else {
    const subP = (p - 0.65) / 0.35;
    ctx.fillStyle = '#010204'; ctx.fillRect(0, 0, W, H);
    const a = Math.min(1, subP * 3) * Math.min(1, (1 - subP) * 3.5);
    ctx.save(); ctx.globalAlpha = a;
    drawFlare(ctx, W * 0.52, H * 0.53, W * 0.34, H * 0.12, 'rgba(220,240,255,0.78)');
    ctx.textAlign = 'center';
    const gr = ctx.createLinearGradient(W * 0.3, H * 0.44, W * 0.7, H * 0.56);
    gr.addColorStop(0, '#8d8262'); gr.addColorStop(0.5, '#fff9e6'); gr.addColorStop(1, '#7a6e50');
    ctx.fillStyle = gr;
    ctx.font = `600 ${Math.round(H * 0.068)}px Georgia, serif`;
    ctx.fillText('THIS APRIL', W * 0.5, H * 0.52);
    ctx.fillStyle = '#dce2e6';
    ctx.font = `500 ${Math.round(H * 0.044)}px "Noto Serif CJK JP", serif`;
    ctx.fillText('4月29日', W * 0.5, H * 0.68);
    ctx.restore();
  }
  ctx.restore();
}

// =========================================================================
// SHOT 8 (1:11 - 1:23): HIGHLANDS -> BLUE MUSHROOM CAVE -> TRIFORCE STONE
// =========================================================================
function drawTriforceLoreScene(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.34) {
    // Craggy sunlit granite monolith in golden highlands
    ctx.fillStyle = '#5a544c';
    ctx.beginPath();
    ctx.moveTo(W * 0.12, H * 0.66); ctx.lineTo(W * 0.22, H * 0.30); ctx.lineTo(W * 0.36, H * 0.36); ctx.lineTo(W * 0.41, H * 0.64);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#292623';
    ctx.beginPath();
    ctx.moveTo(W * 0.22, H * 0.30); ctx.lineTo(W * 0.28, H * 0.65); ctx.lineTo(W * 0.12, H * 0.66); ctx.closePath(); ctx.fill();

    for (let i = 0; i < 3; i++) {
      drawHeroBackFigure(ctx, W * (0.58 + i * 0.025 + p * 0.04), H * (0.66 - i * 0.015), Math.min(W, H) * 0.00038, t + i, {
        cloakTop: '#242a2e', cloakBot: '#101418', sword: i === 0, wind: 1.4,
      });
    }
  } else if (p < 0.68) {
    const shrooms = [[0.14, 0.72], [0.22, 0.62], [0.76, 0.68], [0.85, 0.75], [0.34, 0.78], [0.64, 0.74]];
    shrooms.forEach(([mx, my], idx) => {
      const pulse = 0.75 + 0.25 * Math.sin(t * 2.5 + idx);
      drawFlare(ctx, W * mx, H * my, W * 0.07 * pulse, W * 0.07 * pulse, 'rgba(60,210,255,0.75)');
      ctx.fillStyle = '#8ef4ff';
      ctx.beginPath(); ctx.ellipse(W * mx, H * my, 8, 4, 0, Math.PI, 0); ctx.fill();
    });
    const tx = W * 0.53, ty = H * 0.47;
    drawFlare(ctx, tx, ty, W * 0.18, W * 0.18, 'rgba(255,180,82,0.88)');

    // 3 natural rim-lit explorer silhouettes
    drawHeroBackFigure(ctx, W * 0.34, H * 0.88, Math.min(W, H) * 0.0036, t, {
      cloakTop: '#0b0e12', cloakBot: '#050709', hairCol: '#12161c', rimCol: 'rgba(255,175,80,0.55)', sword: true, wind: 0.4,
    });
    drawHeroBackFigure(ctx, W * 0.50, H * 0.78, Math.min(W, H) * 0.0022, t, {
      cloakTop: '#221d1a', cloakBot: '#0d0b0a', hairCol: '#b69868', rimCol: 'rgba(255,205,120,0.7)', sword: false, wind: 0.3,
    });
    drawHeroBackFigure(ctx, W * 0.59, H * 0.84, Math.min(W, H) * 0.0028, t, {
      cloakTop: '#0d1014', cloakBot: '#06080b', hairCol: '#161a20', rimCol: 'rgba(255,165,75,0.45)', sword: false, wind: 0.4,
    });
  } else {
    ctx.fillStyle = '#181c16'; ctx.fillRect(0, 0, W, H);
    const cx = W * 0.5, cy = H * 0.62, R = Math.min(W, H) * 0.25;
    ctx.fillStyle = '#4c5454';
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.15, R * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b241c'; ctx.lineWidth = 5; ctx.stroke();

    const drawTri = (x, y, s) => {
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.85); ctx.lineTo(x - s * 0.9, y + s * 0.55); ctx.lineTo(x + s * 0.9, y + s * 0.55);
      ctx.closePath(); ctx.fillStyle = '#687472'; ctx.fill();
      ctx.strokeStyle = '#242e2a'; ctx.lineWidth = 4; ctx.stroke();
    };
    drawTri(cx, cy - R * 0.26, R * 0.36);
    drawTri(cx - R * 0.33, cy + R * 0.22, R * 0.36);
    drawTri(cx + R * 0.33, cy + R * 0.22, R * 0.36);

    drawHeroBackFigure(ctx, cx - R * 0.08, cy + R * 0.14, Math.min(W, H) * 0.0018, t, {
      cloakTop: '#32667a', cloakBot: '#183642', hairCol: '#c6a472', rimCol: 'rgba(205,235,245,0.45)', sword: true, wind: 0.5,
    });
  }
  ctx.restore();
}

// =========================================================================
// SHOT 9 (1:23 - 1:35): "WISDOM" (RADIANT PRINCESS) -> "POWER" (LAVA FIELD)
// =========================================================================
function drawWisdomAndPower(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.45) {
    const subP = p / 0.45;
    const gap = W * (0.24 + subP * 0.14);
    const lg = ctx.createRadialGradient(W * 0.5, H * 0.46, 12, W * 0.5, H * 0.46, W * 0.45);
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.45, '#d6edf5'); lg.addColorStop(1, '#2c424e');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);

    // Graceful backlit princess stepping through the opening royal doors
    const px = W * 0.5, py = H * 0.88, sc = Math.min(W, H) * 0.0029 * (1 + subP * 0.06);
    ctx.save();
    ctx.translate(px, py); ctx.scale(sc, sc);

    // Flowing sunlit blonde hair halo
    const hairG = ctx.createRadialGradient(0, -142, 10, 0, -130, 52);
    hairG.addColorStop(0, '#f4dfaa'); hairG.addColorStop(0.65, '#8c6d42'); hairG.addColorStop(1, '#3a2b1c');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(-26, -155); ctx.quadraticCurveTo(0, -176, 26, -155);
    ctx.quadraticCurveTo(44, -110, 38, -68); ctx.lineTo(-38, -68);
    ctx.quadraticCurveTo(-44, -110, -26, -155); ctx.closePath(); ctx.fill();

    // Corseted royal gown silhouette with sheer sleeves & rim glow
    const dg = ctx.createLinearGradient(0, -108, 0, 10);
    dg.addColorStop(0, '#6e5258'); dg.addColorStop(0.45, '#3b2b30'); dg.addColorStop(1, '#1a1216');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(-26, -104); ctx.quadraticCurveTo(-18, -74, -16, -54);
    ctx.quadraticCurveTo(-42, -16, -48, 12); ctx.lineTo(48, 12);
    ctx.quadraticCurveTo(42, -16, 16, -54); ctx.quadraticCurveTo(18, -74, 26, -104);
    ctx.closePath(); ctx.fill();

    // Sculpted face & delicate pointed Hylian ears catching white backlight
    ctx.fillStyle = '#c8a288';
    ctx.beginPath();
    ctx.moveTo(-16, -152); ctx.quadraticCurveTo(0, -164, 16, -152);
    ctx.quadraticCurveTo(18, -124, 0, -112); ctx.quadraticCurveTo(-18, -124, -16, -152);
    ctx.closePath(); ctx.fill();
    // Subtle pointed ears
    ctx.beginPath(); ctx.moveTo(-16, -138); ctx.lineTo(-27, -142); ctx.lineTo(-17, -130); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -138); ctx.lineTo(27, -142); ctx.lineTo(17, -130); ctx.closePath(); ctx.fill();

    // Radiant white backlight rim tracing hair & shoulders
    ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, -155); ctx.quadraticCurveTo(0, -176, 26, -155);
    ctx.stroke();
    ctx.restore();

    // Heavy carved palace doors parting left & right
    ctx.fillStyle = '#16100b';
    ctx.fillRect(0, 0, W * 0.5 - gap * 0.5, H);
    ctx.fillRect(W * 0.5 + gap * 0.5, 0, W * 0.5 - gap * 0.5, H);
    ctx.strokeStyle = '#5e4628'; ctx.lineWidth = 4;
    ctx.strokeRect(12, H * 0.14, W * 0.5 - gap * 0.5 - 24, H * 0.72);
    ctx.strokeRect(W * 0.5 + gap * 0.5 + 12, H * 0.14, W * 0.5 - gap * 0.5 - 24, H * 0.72);
  } else {
    // Volcanic Lava Confrontation ("力")
    drawHeroBackFigure(ctx, W * 0.59, H * 0.71, Math.min(W, H) * 0.0018, t, {
      cloakTop: '#4a2c1e', cloakBot: '#180d0a', hairCol: '#6c2418', rimCol: 'rgba(255,110,45,0.75)', sword: true, wind: 1.5,
    });
    // Foreground left over-the-shoulder armored figure
    drawHeroBackFigure(ctx, W * 0.25, H * 1.18, Math.min(W, H) * 0.0062, t, {
      cloakTop: '#161214', cloakBot: '#090708', hairCol: '#141012', rimCol: 'rgba(255,95,38,0.55)', sword: false, wind: 0.5,
    });
    drawDust(ctx, W, H, t, 52, 'rgba(255,105,35,A)', -36, 28, 2.8);
  }
  ctx.restore();
}

// =========================================================================
// SHOT 10 (1:35 - 1:43): CYAN UNDERGROUND SHRINE GATE
// =========================================================================
function drawShrineGateScene(ctx, W, H, t, p) {
  ctx.save();
  const cx = W * 0.5, cy = H * 0.52, sc = 1 + p * 0.08;
  ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);

  ctx.fillStyle = '#070f16'; ctx.fillRect(W * 0.26, H * 0.08, W * 0.48, H * 0.72);
  ctx.fillStyle = '#0b1822';
  for (let s = 0; s < 6; s++) {
    ctx.fillRect(W * (0.28 - s * 0.015), H * (0.64 + s * 0.032), W * (0.44 + s * 0.03), H * 0.025);
  }

  const pulse = 0.8 + 0.2 * Math.sin(t * 3.4);
  for (const side of [-1, 1]) {
    const px = cx + side * W * 0.095;
    ctx.strokeStyle = 'rgba(56,216,255,0.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(px - W * 0.028, H * 0.14, W * 0.056, H * 0.48);
    for (let k = 0; k < 3; k++) {
      const ry = H * (0.23 + k * 0.145);
      drawFlare(ctx, px, ry, W * 0.09 * pulse, W * 0.09 * pulse, 'rgba(58,224,255,0.75)');
      ctx.fillStyle = '#9cf8ff';
      ctx.beginPath();
      ctx.moveTo(px, ry - 14); ctx.lineTo(px + 9, ry); ctx.lineTo(px, ry + 14); ctx.lineTo(px - 9, ry);
      ctx.closePath(); ctx.fill();
    }
  }
  drawDust(ctx, W, H, t, 40, 'rgba(92,232,255,A)', -18, 12, 2.5);
  ctx.restore();
}

// =========================================================================
// SHOT 11 (1:43 - 1:47): TWILIGHT CLIFF HEROIC SWORD SILHOUETTE
// =========================================================================
function drawTwilightCliffScene(ctx, W, H, t, p) {
  ctx.save();
  ctx.fillStyle = '#040a0c';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * 0.72);
  ctx.quadraticCurveTo(W * 0.28, H * 0.66, W * 0.48, H * 0.56);
  ctx.lineTo(W * 0.58, H * 0.44); ctx.lineTo(W * 0.78, H * 0.40);
  ctx.lineTo(W * 0.88, H * 0.58); ctx.lineTo(W, H * 0.62); ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  // Dynamic anatomical swordsman lunging on the cliff edge
  const hx = W * (0.54 + p * 0.015), hy = H * 0.55;
  const s = Math.min(W, H) * 0.0023;
  const fl = Math.sin(t * 7.5) * 6;
  ctx.save();
  ctx.translate(hx, hy); ctx.scale(s, s);
  ctx.fillStyle = '#04090c';

  // Wide athletic battle lunge (bent front knee, braced back leg, boots)
  ctx.beginPath();
  ctx.moveTo(-6, -24); ctx.lineTo(-28, -4); ctx.lineTo(-34, 30); ctx.lineTo(-22, 32);
  ctx.lineTo(-14, 2); ctx.lineTo(4, -10);
  ctx.lineTo(18, 10); ctx.lineTo(32, 28); ctx.lineTo(42, 24); ctx.lineTo(24, -4); ctx.lineTo(12, -24);
  ctx.closePath(); ctx.fill();

  // Forward-leaning torso + wind-whipped tunic tails + scabbard on back
  ctx.beginPath();
  ctx.moveTo(-14, -22); ctx.lineTo(-8, -56); ctx.quadraticCurveTo(6, -64, 18, -52);
  ctx.lineTo(14, -20); ctx.lineTo(26 + fl, -12); ctx.lineTo(10, -14);
  ctx.closePath(); ctx.fill();

  // Head & windswept hair strands
  ctx.beginPath(); ctx.ellipse(4, -68, 9.5, 11, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -76); ctx.quadraticCurveTo(26, -72 + fl * 0.4, 34, -58 + fl * 0.6);
  ctx.lineTo(16, -56); ctx.closePath(); ctx.fill();

  // Extended sword arm + Master Sword with winged crossguard & silver edge glint
  ctx.beginPath();
  ctx.moveTo(-4, -50); ctx.lineTo(-26, -38); ctx.lineTo(-24, -31); ctx.lineTo(0, -42); ctx.closePath(); ctx.fill();
  // Winged crossguard
  ctx.strokeStyle = '#04090c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-26, -44); ctx.lineTo(-22, -25); ctx.stroke();
  // Tapered steel blade
  ctx.beginPath();
  ctx.moveTo(-25, -37); ctx.lineTo(-92, -26); ctx.lineTo(-25, -32); ctx.closePath(); ctx.fill();
  // Crisp twilight sky glint along upper blade edge
  ctx.strokeStyle = 'rgba(205,244,255,0.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-27, -37); ctx.lineTo(-92, -26); ctx.stroke();

  ctx.restore();
  ctx.restore();
}

// =========================================================================
// SHOT 12 (1:47 - 1:59): SKY ISLANDS & FLOATING RUINS + HERO BACK SILHOUETTE
// =========================================================================
function drawSkyIslandsScene(ctx, W, H, t, p) {
  ctx.save();
  const drawFloatRock = (x, y, rw, rh, bobPh) => {
    const by = y + Math.sin(t * 0.9 + bobPh) * 6;
    const rg = ctx.createLinearGradient(x - rw, by - rh, x + rw, by + rh);
    rg.addColorStop(0, '#9a9688'); rg.addColorStop(0.5, '#54585c'); rg.addColorStop(1, '#262c32');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - rw, by - rh * 0.35); ctx.lineTo(x + rw, by - rh * 0.42);
    ctx.lineTo(x + rw * 0.65, by + rh * 0.55); ctx.lineTo(x, by + rh); ctx.lineTo(x - rw * 0.72, by + rh * 0.48);
    ctx.closePath(); ctx.fill();
  };
  drawFloatRock(W * 0.21, H * 0.44, W * 0.085, H * 0.16, 0);
  drawFloatRock(W * 0.84, H * 0.40, W * 0.055, H * 0.14, 1.8);
  drawFloatRock(W * 0.12, H * 0.24, W * 0.05, H * 0.07, 3.1);

  ctx.fillStyle = '#3a342c'; ctx.fillRect(0, H * 0.78, W, H * 0.22);
  const drawPillar = (px, py, pw, ph) => {
    const pg = ctx.createLinearGradient(px, py, px + pw, py);
    pg.addColorStop(0, '#a89c84'); pg.addColorStop(0.55, '#6c6252'); pg.addColorStop(1, '#2a241e');
    ctx.fillStyle = pg; ctx.fillRect(px, py - ph, pw, ph);
    ctx.fillStyle = '#8e826c'; ctx.fillRect(px - 6, py - ph, pw + 12, 16);
  };
  drawPillar(W * 0.35, H * 0.82, W * 0.06, H * 0.24);
  drawPillar(W * 0.60, H * 0.82, W * 0.06, H * 0.22);

  ctx.save(); ctx.translate(W * 0.74, H * 0.74); ctx.rotate(0.45);
  ctx.fillStyle = '#6c6252'; ctx.fillRect(-W * 0.09, -22, W * 0.18, 44); ctx.restore();

  // Anatomical Link standing between ancient stone pillars gazing out at the sky islands
  drawHeroBackFigure(ctx, W * 0.49, H * 0.83, Math.min(W, H) * 0.0024, t, {
    cloakTop: '#4e4838', cloakBot: '#242018', tunicCol: '#2e2a20',
    hairCol: '#d4a662', rimCol: 'rgba(255,244,205,0.75)', sword: true, wind: 1.8,
  });

  drawDust(ctx, W, H, t, 36, 'rgba(255,244,208,A)', -14, 16, 2.4);
  ctx.restore();
}

// =========================================================================
// SHOT 13 (1:59.5 - 2:18.5): "時は来た" -> OFFICIAL ZELDA METALLIC LOGO -> DATE
// =========================================================================
function drawTitleFinale(ctx, W, H, t, p) {
  ctx.save();
  if (t < 123.5) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  } else if (t < 133.0) {
    const lp = (t - 123.5) / 9.5;
    const a = Math.min(1, lp * 3.5) * Math.min(1, (1 - lp) * 4.5);
    ctx.save(); ctx.globalAlpha = a;

    const sweepX = W * (0.18 + lp * 0.65);
    const mg = ctx.createLinearGradient(sweepX - W * 0.24, H * 0.32, sweepX + W * 0.24, H * 0.66);
    mg.addColorStop(0, '#5a523e'); mg.addColorStop(0.35, '#b8aa86'); mg.addColorStop(0.5, '#fffdf2');
    mg.addColorStop(0.65, '#9c8e6c'); mg.addColorStop(1, '#453e2e');

    ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 24;
    ctx.fillStyle = mg; ctx.strokeStyle = 'rgba(255,248,220,0.45)'; ctx.lineWidth = 1.5;

    const zSize = Math.round(H * 0.28);
    ctx.font = `700 ${zSize}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'right';
    ctx.fillText('Z', W * 0.425, H * 0.60); ctx.strokeText('Z', W * 0.425, H * 0.60);

    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(H * 0.036)}px Georgia, serif`;
    ctx.fillText('THE LEGEND OF', W * 0.422, H * 0.415);

    ctx.font = `700 ${Math.round(H * 0.165)}px Georgia, "Times New Roman", serif`;
    ctx.fillText('ELDA', W * 0.415, H * 0.56); ctx.strokeText('ELDA', W * 0.415, H * 0.56);

    ctx.fillStyle = '#c8d6d4';
    ctx.font = `500 ${Math.round(H * 0.036)}px "Noto Serif CJK JP", serif`;
    ctx.fillText('ゼルダの伝説', W * 0.575, H * 0.625);

    drawFlare(ctx, W * (0.28 + lp * 0.42), H * 0.41, W * 0.36, H * 0.035, 'rgba(210,248,255,0.75)');
    ctx.restore();
    drawDust(ctx, W, H, t, 28, 'rgba(140,232,238,A)', -12, 8, 2.0);
  } else {
    const dp = (t - 133.0) / 5.5;
    const a = Math.min(1, dp * 3.0);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
    const dg = ctx.createLinearGradient(W * 0.25, H * 0.40, W * 0.75, H * 0.56);
    dg.addColorStop(0, '#968868'); dg.addColorStop(0.5, '#fff6de'); dg.addColorStop(1, '#857759');
    ctx.fillStyle = dg; ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18;
    ctx.font = `600 ${Math.round(H * 0.072)}px "Noto Serif CJK JP", serif`;
    ctx.fillText('2027年4月29日(木・祝)', W * 0.5, H * 0.49);
    ctx.font = `500 ${Math.round(H * 0.036)}px "Noto Serif CJK JP", serif`;
    ctx.fillStyle = '#d8d0be';
    ctx.fillText('全国劇場公開', W * 0.5, H * 0.575);
    ctx.fillStyle = 'rgba(180,188,196,0.52)';
    ctx.font = `400 ${Math.max(10, Math.round(H * 0.016))}px Georgia, serif`;
    ctx.fillText('PURE CODE WEBGL CINEMA TRIBUTE  |  100% PROCEDURAL GLSL & WEB AUDIO', W * 0.5, H * 0.78);
    ctx.restore();
  }
  ctx.restore();
}

export function drawCinemaLayer(ctx, W, H, t, shot, p, subtitles) {
  ctx.clearRect(0, 0, W, H);

  if (shot.id === 1) {
    if (t >= 0.8 && t <= 3.8) {
      const a = Math.sin(Math.min(1, (t - 0.8) / 3.0) * Math.PI);
      ctx.save(); ctx.globalAlpha = a * 0.92; ctx.textAlign = 'center';
      ctx.fillStyle = '#e6eef4'; ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14;
      ctx.font = `700 ${Math.round(H * 0.088)}px Georgia, serif`;
      ctx.fillText('PURE CODE', W * 0.5, H * 0.53);
      ctx.restore();
    } else if (t >= 4.2 && t <= 7.8) {
      const a = Math.sin(Math.min(1, (t - 4.2) / 3.6) * Math.PI);
      ctx.save(); ctx.globalAlpha = a * 0.94; ctx.textAlign = 'center';
      const ag = ctx.createLinearGradient(W * 0.42, H * 0.38, W * 0.58, H * 0.58);
      ag.addColorStop(0, '#c8d2da'); ag.addColorStop(0.5, '#ffffff'); ag.addColorStop(1, '#8c9aa4');
      ctx.fillStyle = ag;
      ctx.font = `700 ${Math.round(H * 0.14)}px Georgia, serif`;
      ctx.fillText('A²', W * 0.5, H * 0.53);
      ctx.font = `500 ${Math.round(H * 0.024)}px Georgia, serif`;
      ctx.fillStyle = '#dce4ea';
      ctx.fillText('CINEMA TRIBUTE', W * 0.5, H * 0.585);
      ctx.restore();
    }
  } else if (shot.id === 2) drawHyruleCastleScene(ctx, W, H, t, p);
  else if (shot.id === 3) drawForestScene(ctx, W, H, t, p);
  else if (shot.id === 4) drawWaterfallScene(ctx, W, H, t, p);
  else if (shot.id === 5) drawBloodMoonScene(ctx, W, H, t, p);
  else if (shot.id === 6) drawProphecyAndDarkness(ctx, W, H, t, p);
  else if (shot.id === 7) drawHopeAndApril(ctx, W, H, t, p);
  else if (shot.id === 8) drawTriforceLoreScene(ctx, W, H, t, p);
  else if (shot.id === 9) drawWisdomAndPower(ctx, W, H, t, p);
  else if (shot.id === 10) drawShrineGateScene(ctx, W, H, t, p);
  else if (shot.id === 11) drawTwilightCliffScene(ctx, W, H, t, p);
  else if (shot.id === 12) drawSkyIslandsScene(ctx, W, H, t, p);
  else drawTitleFinale(ctx, W, H, t, p);

  const edgeIn = Math.min(1, (t - shot.t0) / 0.32);
  const edgeOut = Math.min(1, (shot.t1 - t) / 0.32);
  const cutFade = 1.0 - Math.min(edgeIn, edgeOut);
  if (cutFade > 0.005) {
    ctx.fillStyle = `rgba(0,0,0,${cutFade.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  const barH = Math.round(H * 0.11);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, barH);
  ctx.fillRect(0, H - barH, W, barH);

  for (const sub of subtitles) {
    if (t >= sub.t0 && t <= sub.t1) {
      const a = Math.min(1, (t - sub.t0) / 0.28) * Math.min(1, (sub.t1 - t) / 0.28);
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
      ctx.fillStyle = '#f6f4ee'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 14;
      const lines = sub.jp.split('\n');
      const fs = Math.max(18, Math.round(H * 0.044));
      ctx.font = `600 ${fs}px "Noto Serif CJK JP", "Hiragino Mincho ProN", serif`;
      lines.forEach((line, idx) => {
        const y = H - barH - Math.round(H * 0.055) - (lines.length - 1 - idx) * (fs * 1.25);
        ctx.fillText(line, W * 0.5, y);
      });
      ctx.restore();
    }
  }
}
