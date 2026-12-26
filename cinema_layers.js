// =========================================================================
// HIGH-CRAFT PROCEDURAL CINEMA FOREGROUND, ARCHITECTURE, SILHOUETTE & HUD
// Shot-for-shot artistic recreation of the 2:19 official trailer (Pure Code)
// =========================================================================

// Deterministic pseudo-random helper
function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// --- Shared soft glow & lens flare helper ---
function drawFlare(ctx, x, y, w, h, color = 'rgba(255,250,220,0.85)') {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, w * 0.5);
  g.addColorStop(0, color);
  g.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.35)'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, h / Math.max(w, 1));
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// --- Floating cinema embers / spores / dust ---
function drawDust(ctx, W, H, t, count, color, speedY = -18, driftX = 12, size = 2.4) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const sx = rnd(i * 3.1 + 1);
    const sy = rnd(i * 5.7 + 2);
    const sp = 0.5 + rnd(i * 7.3) * 1.1;
    const x = ((sx * W + t * driftX * sp + Math.sin(t * 0.8 + i) * 18) % W + W) % W;
    const y = ((sy * H + t * speedY * sp) % H + H) % H;
    const r = size * (0.4 + rnd(i * 11.1) * 1.1);
    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, color.replace('A', alpha.toFixed(2)));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// SHOT 2 (0:08 - 0:15): WHITE HYRULE CASTLE + ARCH BRIDGE + WHITE HORSE RIDER
// =========================================================================
function drawHyruleCastleScene(ctx, W, H, t, p) {
  ctx.save();
  const cx = W * (0.40 - p * 0.015);
  const cy = H * 0.56;
  const sc = Math.min(W, H) * 0.00145 * (1 + p * 0.07);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);

  // Atmospheric sunlit white-stone & blue-slate-roof palette
  const drawSpire = (x, y, w, h, roofH, shade = 0) => {
    const grd = ctx.createLinearGradient(x - w * 0.5, y, x + w * 0.5, y);
    grd.addColorStop(0, shade ? '#7e8c96' : '#c8cfd4');
    grd.addColorStop(0.55, shade ? '#9da8b0' : '#eaedf0');
    grd.addColorStop(1, '#586774');
    ctx.fillStyle = grd;
    ctx.fillRect(x - w * 0.5, y - h, w, h);

    // Tall pointed slate-blue Gothic spire roof
    const rg = ctx.createLinearGradient(x - w * 0.6, y - h, x + w * 0.6, y - h);
    rg.addColorStop(0, '#2e455c');
    rg.addColorStop(0.45, '#4b6c88');
    rg.addColorStop(1, '#1d2d3d');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.62, y - h + 2);
    ctx.lineTo(x, y - h - roofH);
    ctx.lineTo(x + w * 0.62, y - h + 2);
    ctx.closePath();
    ctx.fill();

    // Finial needle
    ctx.strokeStyle = '#d4dee6';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y - h - roofH); ctx.lineTo(x, y - h - roofH - 16); ctx.stroke();

    // Fine Gothic arched windows
    ctx.fillStyle = 'rgba(26,38,52,0.75)';
    for (let wy = y - h + 16; wy < y - 14; wy += 24) {
      ctx.fillRect(x - w * 0.16, wy, w * 0.12, 11);
      ctx.fillRect(x + w * 0.05, wy, w * 0.12, 11);
    }
  };

  // Long stone viaduct bridge stretching left across the lake
  ctx.fillStyle = '#8b969e';
  ctx.fillRect(-440, -18, 320, 18);
  ctx.fillStyle = '#3a5160';
  for (let bx = -420; bx < -130; bx += 34) {
    ctx.beginPath(); ctx.arc(bx, 0, 12, Math.PI, 0); ctx.fill();
  }

  // Outer curtain walls & lower castle town rooftops
  ctx.fillStyle = '#9aa4ab';
  ctx.fillRect(-165, -48, 330, 52);
  ctx.fillStyle = '#73818b';
  ctx.fillRect(-125, -92, 250, 54);

  // Back spires
  drawSpire(-92, -52, 28, 96, 56, 1);
  drawSpire(95, -52, 30, 102, 58, 1);
  drawSpire(-52, -74, 34, 128, 74, 1);
  drawSpire(54, -74, 34, 122, 70, 1);

  // Central iconic Keep & tallest pinnacle
  drawSpire(0, -84, 52, 168, 118, 0);
  drawSpire(-28, -68, 24, 115, 68, 0);
  drawSpire(30, -68, 24, 110, 64, 0);
  drawSpire(-135, -36, 22, 68, 42, 0);
  drawSpire(138, -36, 22, 72, 44, 0);

  // Village roofs in foreground foothills
  ctx.fillStyle = '#3b4a3e';
  for (let i = 0; i < 14; i++) {
    const vx = -190 + i * 28 + Math.sin(i * 3) * 8;
    const vy = 12 + (i % 3) * 8;
    ctx.fillStyle = '#47433b';
    ctx.fillRect(vx, vy, 16, 10);
    ctx.fillStyle = '#2f383d';
    ctx.beginPath(); ctx.moveTo(vx - 2, vy); ctx.lineTo(vx + 8, vy - 9); ctx.lineTo(vx + 18, vy); ctx.closePath(); ctx.fill();
  }

  // Soft sunlit aerial haze over base of castle
  const haze = ctx.createLinearGradient(0, -180, 0, 30);
  haze.addColorStop(0, 'rgba(205,224,236,0.0)');
  haze.addColorStop(1, 'rgba(182,208,216,0.34)');
  ctx.fillStyle = haze;
  ctx.fillRect(-280, -180, 560, 210);
  ctx.restore();

  // Foreground galloping white horse + cloaked rider seen from behind (heading toward castle)
  const bob = Math.abs(Math.sin(t * 11.5)) * 8;
  const rx = W * (0.54 - p * 0.02);
  const ry = H * 0.87 - bob;
  const rs = Math.min(W, H) * 0.0021;

  ctx.save();
  ctx.translate(rx, ry);
  ctx.scale(rs, rs);

  // Ground shadow under horse
  ctx.fillStyle = 'rgba(12,24,10,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 36 + bob * 0.5, 42, 11, 0, 0, Math.PI * 2); ctx.fill();

  // Horse hindquarters (creamy pale palomino/white)
  const hg = ctx.createRadialGradient(-8, -8, 6, 0, 0, 44);
  hg.addColorStop(0, '#eee4d2');
  hg.addColorStop(0.6, '#c8b89e');
  hg.addColorStop(1, '#6e604c');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 38, 0, 0, Math.PI * 2); ctx.fill();

  // Flowing dark-cream tail
  ctx.fillStyle = '#a8967c';
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.quadraticCurveTo(Math.sin(t * 11.5) * 14, 34, Math.sin(t * 11.5) * 10 - 6, 52);
  ctx.quadraticCurveTo(10, 32, 6, 6);
  ctx.closePath(); ctx.fill();

  // Rider's windswept pale-silver cloak & dark tunic + blonde hair
  const flutter = Math.sin(t * 14) * 9;
  const cg = ctx.createLinearGradient(-34, -82, 26, 2);
  cg.addColorStop(0, '#e2e6e4');
  cg.addColorStop(0.5, '#adb8b6');
  cg.addColorStop(1, '#586866');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-14, -76);
  ctx.quadraticCurveTo(-48 + flutter, -34, -32 + flutter * 0.6, 12);
  ctx.lineTo(18, 6);
  ctx.quadraticCurveTo(28, -38, 14, -76);
  ctx.closePath(); ctx.fill();

  // Rider head & golden-brown hair
  ctx.fillStyle = '#c8a86b';
  ctx.beginPath(); ctx.arc(2, -88, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  drawDust(ctx, W, H, t, 32, 'rgba(235,245,195,A)', -10, -45, 2.2);
  ctx.restore();
}

// =========================================================================
// SHOT 3 (0:15 - 0:27): GREAT DEKU TREE -> KOROKS -> FOREST VILLAGE
// =========================================================================
function drawForestScene(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.44) {
    // --- 0:15 - 0:20: Colossal Mossy Great Deku Tree + Lantern + Lone Traveler ---
    const subP = p / 0.44;
    const zoom = 1.0 + subP * 0.08;
    ctx.save();
    ctx.translate(W * 0.5, H * 0.55);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.55);

    // Colossal ancient trunk & gnarled spreading roots
    const tx = W * 0.5, baseY = H * 0.78;
    const tg = ctx.createLinearGradient(tx - W * 0.22, 0, tx + W * 0.22, 0);
    tg.addColorStop(0, '#0c130c');
    tg.addColorStop(0.35, '#253520');
    tg.addColorStop(0.55, '#3b522c');
    tg.addColorStop(1, '#0b120b');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx - W * 0.14, 0);
    ctx.quadraticCurveTo(tx - W * 0.12, H * 0.46, tx - W * 0.36, baseY + H * 0.1);
    ctx.lineTo(tx + W * 0.36, baseY + H * 0.1);
    ctx.quadraticCurveTo(tx + W * 0.12, H * 0.46, tx + W * 0.14, 0);
    ctx.closePath();
    ctx.fill();

    // Mossy bark ridges & ancient face hollow
    ctx.strokeStyle = 'rgba(10,16,9,0.55)';
    ctx.lineWidth = 4;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(tx + i * W * 0.022, 0);
      ctx.quadraticCurveTo(tx + i * W * 0.032, H * 0.45, tx + i * W * 0.055, baseY);
      ctx.stroke();
    }
    // Deep ancient hollow / spirit eyes hint
    ctx.fillStyle = 'rgba(6,10,6,0.72)';
    ctx.beginPath(); ctx.ellipse(tx, H * 0.56, W * 0.045, H * 0.09, 0, 0, Math.PI * 2); ctx.fill();

    // Glowing hanging warm lantern on left root
    const lx = W * 0.35, ly = H * 0.57 + Math.sin(t * 2.1) * 3;
    drawFlare(ctx, lx, ly, W * 0.11, W * 0.11, 'rgba(255,195,95,0.75)');
    ctx.fillStyle = '#ffe8a8';
    ctx.fillRect(lx - 4, ly - 6, 8, 12);

    // Lone cloaked traveler walking toward the Great Tree
    const px = W * 0.485, py = H * 0.74 - subP * H * 0.03;
    ctx.fillStyle = '#252e27';
    ctx.beginPath();
    ctx.moveTo(px - 10, py - 42);
    ctx.lineTo(px - 22, py + 12);
    ctx.lineTo(px + 20, py + 12);
    ctx.lineTo(px + 10, py - 42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c4baa6';
    ctx.beginPath(); ctx.arc(px, py - 50, 8, 0, Math.PI * 2); ctx.fill();

    // Dark foreground framing tree trunks
    ctx.fillStyle = '#070b07';
    ctx.fillRect(0, 0, W * 0.11, H);
    ctx.fillRect(W * 0.88, 0, W * 0.12, H);
    ctx.fillRect(W * 0.17, 0, W * 0.045, H);
    ctx.restore();
  } else {
    // --- 0:20 - 0:27: Korok Forest Spirits on Mossy Stone + Glowing Spores ---
    const subP = (p - 0.44) / 0.56;
    // Background forest trunks
    for (let i = 0; i < 8; i++) {
      const tx = W * (0.06 + i * 0.13) - subP * W * 0.04;
      const tw = W * (0.04 + (i % 3) * 0.025);
      const tg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
      tg.addColorStop(0, '#14110d'); tg.addColorStop(0.5, '#3b2e22'); tg.addColorStop(1, '#12100c');
      ctx.fillStyle = tg;
      ctx.fillRect(tx, 0, tw, H * 0.85);
    }
    // Mossy stone pedestal
    ctx.fillStyle = '#2e3836';
    ctx.fillRect(W * 0.30, H * 0.54, W * 0.16, H * 0.28);
    ctx.fillStyle = '#476832';
    ctx.fillRect(W * 0.30, H * 0.54, W * 0.16, H * 0.03);

    // 4 Charming Korok forest spirits with maple-leaf masks
    const koroks = [
      [0.37, 0.53, 1.15], [0.14, 0.72, 0.95], [0.25, 0.78, 0.85], [0.66, 0.68, 1.05],
    ];
    koroks.forEach(([kx, ky, ks], idx) => {
      const hop = Math.abs(Math.sin(t * 3.2 + idx * 1.4)) * 10;
      const x = W * kx, y = H * ky - hop, r = Math.min(W, H) * 0.055 * ks;
      ctx.save(); ctx.translate(x, y);
      // Wooden pear body
      ctx.fillStyle = '#3b3324';
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      // Leaf mask
      ctx.fillStyle = idx % 2 === 0 ? '#5c8a36' : '#76a442';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.55, r * 0.55, r * 0.18);
      ctx.lineTo(0, r * 0.05);
      ctx.lineTo(-r * 0.55, r * 0.18);
      ctx.quadraticCurveTo(-r * 0.85, -r * 0.55, 0, -r * 1.05);
      ctx.closePath(); ctx.fill();
      // Cute dark eye holes & mouth
      ctx.fillStyle = '#0c1208';
      ctx.beginPath(); ctx.arc(-r * 0.18, -r * 0.36, r * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.18, -r * 0.36, r * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * 0.16, r * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }
  drawDust(ctx, W, H, t, 46, 'rgba(198,242,146,A)', -16, 10, 2.8);
  ctx.restore();
}

// =========================================================================
// SHOT 4 (0:27 - 0:31): FOREST WATERFALL WITH ARCHING BRANCH & 3 HORSES
// =========================================================================
function drawWaterfallScene(ctx, W, H, t, p) {
  ctx.save();
  // Silhouetted framing tree trunk on left + sprawling dark bough across top
  ctx.fillStyle = '#090d08';
  ctx.fillRect(W * 0.39, H * 0.1, W * 0.032, H * 0.8);
  ctx.beginPath();
  ctx.moveTo(0, H * 0.12);
  ctx.quadraticCurveTo(W * 0.38, H * 0.18, W * 0.78, H * 0.42);
  ctx.lineTo(W * 0.76, H * 0.46);
  ctx.quadraticCurveTo(W * 0.36, H * 0.24, 0, H * 0.20);
  ctx.closePath(); ctx.fill();

  // Foliage clusters hanging from arching branch
  for (let i = 0; i < 42; i++) {
    const bx = W * (0.05 + i * 0.022);
    const by = H * (0.14 + Math.pow(i / 42, 1.4) * 0.28 + Math.sin(i * 2.1) * 0.03);
    ctx.fillStyle = i % 3 === 0 ? '#182414' : '#0b120a';
    ctx.beginPath(); ctx.arc(bx, by, 16 + (i % 4) * 7, 0, Math.PI * 2); ctx.fill();
  }

  // Helper for realistic standing horse silhouette
  const drawHorse = (hx, hy, sc, dir = 1, col = '#2a1f18') => {
    ctx.save(); ctx.translate(hx, hy); ctx.scale(sc * dir, sc);
    ctx.fillStyle = col;
    // Torso
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
    // Neck & head
    ctx.beginPath();
    ctx.moveTo(16, -6); ctx.lineTo(30, -28); ctx.lineTo(42, -20); ctx.lineTo(36, -12); ctx.lineTo(24, 4);
    ctx.closePath(); ctx.fill();
    // 4 slender legs
    ctx.fillRect(-20, 8, 5, 30); ctx.fillRect(-10, 8, 5, 30);
    ctx.fillRect(10, 8, 5, 30); ctx.fillRect(19, 8, 5, 30);
    // Tail
    ctx.beginPath(); ctx.moveTo(-24, -4); ctx.quadraticCurveTo(-36, 12, -30, 28); ctx.lineTo(-24, 18); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  const s = Math.min(W, H) * 0.0017;
  drawHorse(W * 0.28, H * 0.72, s, 1, '#584432');
  drawHorse(W * 0.60, H * 0.74, s * 0.92, -1, '#2c1e16');
  drawHorse(W * 0.66, H * 0.73, s * 0.96, 1, '#1c1816');

  // Standing cloaked figure gazing at the waterfall
  ctx.fillStyle = '#243234';
  ctx.fillRect(W * 0.50, H * 0.67, 12, 42);
  ctx.beginPath(); ctx.arc(W * 0.506, H * 0.66, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// =========================================================================
// SHOT 5 (0:31 - 0:36): BLOOD MOON BALCONY & PRINCESS WATCHING
// =========================================================================
function drawBloodMoonScene(ctx, W, H, t, p) {
  ctx.save();
  // Dark Gothic castle spires flanking the Blood Moon
  ctx.fillStyle = '#090305';
  const drawGothicTower = (tx, baseY, w, h) => {
    ctx.beginPath();
    ctx.moveTo(tx - w * 0.5, baseY);
    ctx.lineTo(tx - w * 0.36, baseY - h * 0.55);
    ctx.lineTo(tx, baseY - h);
    ctx.lineTo(tx + w * 0.36, baseY - h * 0.55);
    ctx.lineTo(tx + w * 0.5, baseY);
    ctx.closePath(); ctx.fill();
  };
  drawGothicTower(W * 0.24, H * 0.88, W * 0.09, H * 0.62);
  drawGothicTower(W * 0.89, H * 0.88, W * 0.11, H * 0.68);
  drawGothicTower(W * 0.11, H * 0.88, W * 0.07, H * 0.36);

  // Foreground balcony parapet & stone brazier on right
  ctx.fillStyle = '#080304';
  ctx.fillRect(0, H * 0.82, W, H * 0.18);
  ctx.fillRect(W * 0.72, H * 0.62, W * 0.28, H * 0.24);
  ctx.beginPath(); ctx.ellipse(W * 0.86, H * 0.60, W * 0.09, H * 0.04, 0, 0, Math.PI * 2); ctx.fill();

  // Princess Zelda in billowing pale-blue gown + companion watching the Blood Moon
  const flutter = Math.sin(t * 4.5) * 12;
  const px = W * 0.37, py = H * 0.84;

  // Companion silhouette slightly left
  ctx.fillStyle = '#18141c';
  ctx.beginPath();
  ctx.moveTo(px - 44, py);
  ctx.lineTo(px - 36, py - H * 0.24);
  ctx.lineTo(px - 16, py - H * 0.24);
  ctx.lineTo(px - 10, py);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(px - 26, py - H * 0.27, 13, 0, Math.PI * 2); ctx.fill();

  // Princess flowing gown catching subtle moonlit crimson rim
  const gg = ctx.createLinearGradient(px - 50, py - H * 0.26, px + 40, py);
  gg.addColorStop(0, '#44586a');
  gg.addColorStop(0.55, '#2b3d4c');
  gg.addColorStop(1, '#121822');
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.moveTo(px + 2, py - H * 0.24);
  ctx.quadraticCurveTo(px - 45 + flutter, py - H * 0.08, px - 62 + flutter, py + 8);
  ctx.lineTo(px + 42, py + 8);
  ctx.quadraticCurveTo(px + 36, py - H * 0.12, px + 22, py - H * 0.24);
  ctx.closePath(); ctx.fill();

  // Long dark-red/auburn hair flowing down her back
  ctx.fillStyle = '#241010';
  ctx.beginPath();
  ctx.ellipse(px + 12, py - H * 0.25, 16, 28, 0.1, 0, Math.PI * 2);
  ctx.fill();
  // Rim light along right shoulder facing the Blood Moon
  ctx.strokeStyle = 'rgba(255,96,68,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(px + 22, py - H * 0.26);
  ctx.quadraticCurveTo(px + 34, py - H * 0.12, px + 40, py);
  ctx.stroke();

  drawDust(ctx, W, H, t, 38, 'rgba(255,74,48,A)', -22, 18, 2.5);
  ctx.restore();
}

// =========================================================================
// SHOT 6 (0:36 - 0:59): ANCIENT PROPHECY BOOK -> DARKNESS -> MOSSY GODDESS ARCH
// =========================================================================
function drawProphecyAndDarkness(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.36) {
    // --- 0:36 - 0:44: Open Ancient Tome with Woodblock Demon King Illustration ---
    const subP = p / 0.36;
    ctx.save();
    ctx.translate(W * 0.52, H * 0.52);
    ctx.rotate(-0.18 + subP * 0.04);
    ctx.scale(1.0 + subP * 0.14, 1.0 + subP * 0.14);

    // Parchment book spread
    const bw = W * 0.78, bh = H * 0.68;
    const pg = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    pg.addColorStop(0, '#8d7552');
    pg.addColorStop(0.28, '#bfa67a');
    pg.addColorStop(0.32, '#4a3520');
    pg.addColorStop(0.36, '#b89f74');
    pg.addColorStop(1, '#7a6242');
    ctx.fillStyle = pg;
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);

    // Left page ancient script lines
    ctx.strokeStyle = 'rgba(54,36,20,0.55)';
    ctx.lineWidth = 2;
    for (let ly = -bh * 0.38; ly < bh * 0.36; ly += 18) {
      ctx.beginPath(); ctx.moveTo(-bw * 0.44, ly); ctx.lineTo(-bw * 0.22, ly); ctx.stroke();
    }

    // Right page dark woodblock plate: Demon King with blazing white wild hair & glowing red eyes
    const ix = bw * 0.08, iy = 0, iw = bw * 0.54, ih = bh * 0.84;
    ctx.fillStyle = '#181310';
    ctx.fillRect(ix - iw * 0.5, iy - ih * 0.5, iw, ih);

    // Crimson calamity backdrop stain
    const rg = ctx.createRadialGradient(ix, iy - ih * 0.12, 10, ix, iy - ih * 0.12, iw * 0.42);
    rg.addColorStop(0, 'rgba(175,26,18,0.85)');
    rg.addColorStop(1, 'rgba(24,19,16,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(ix - iw * 0.5, iy - ih * 0.5, iw, ih);

    // Wild flame-like white woodblock hair rays
    ctx.strokeStyle = '#d8caa8';
    ctx.lineWidth = 4;
    for (let k = 0; k < 28; k++) {
      const a = -Math.PI + (k / 27) * Math.PI;
      const len = iw * (0.24 + rnd(k * 7) * 0.22);
      ctx.beginPath();
      ctx.moveTo(ix, iy - ih * 0.08);
      ctx.quadraticCurveTo(
        ix + Math.cos(a) * len * 0.6 + Math.sin(k * 3) * 18,
        iy - ih * 0.08 + Math.sin(a) * len * 0.6,
        ix + Math.cos(a) * len,
        iy - ih * 0.08 + Math.sin(a) * len * 0.92,
      );
      ctx.stroke();
    }

    // Looming black monstrous torso & arms
    ctx.fillStyle = '#090706';
    ctx.beginPath();
    ctx.moveTo(ix - iw * 0.38, iy + ih * 0.48);
    ctx.quadraticCurveTo(ix - iw * 0.25, iy - ih * 0.08, ix, iy - ih * 0.14);
    ctx.quadraticCurveTo(ix + iw * 0.25, iy - ih * 0.08, ix + iw * 0.38, iy + ih * 0.48);
    ctx.closePath(); ctx.fill();

    // Glowing fierce crimson eyes
    ctx.save();
    ctx.fillStyle = '#ff2212';
    ctx.shadowColor = '#ff1800'; ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.ellipse(ix - 20, iy - ih * 0.08, 13, 5, 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ix + 20, iy - ih * 0.08, 13, 5, -0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.restore();
    drawDust(ctx, W, H, t, 26, 'rgba(255,130,50,A)', -20, 14, 2.2);
  } else if (p < 0.78) {
    // --- 0:44 - 0:54: Tense Hearth Ambush / Firelight Flash ---
    const flick = 0.75 + 0.25 * Math.sin(t * 16);
    drawFlare(ctx, W * 0.54, H * 0.56, W * 0.42 * flick, H * 0.36, 'rgba(255,120,32,0.45)');
    // Stone hearth silhouette & heroic blonde rim-lit figure
    ctx.fillStyle = '#0c0807';
    ctx.fillRect(W * 0.28, H * 0.22, W * 0.44, H * 0.18);
    ctx.fillRect(W * 0.28, H * 0.22, W * 0.10, H * 0.62);
    ctx.fillRect(W * 0.62, H * 0.22, W * 0.10, H * 0.62);
    drawDust(ctx, W, H, t, 45, 'rgba(255,160,60,A)', -32, 24, 2.6);
  } else {
    // --- 0:55 - 0:59: Ruined Gothic Stone Arch & Goddess Statue in Dark Forest ---
    ctx.fillStyle = '#070b0d';
    ctx.fillRect(0, 0, W, H);
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.52, 20, W * 0.5, H * 0.52, W * 0.42);
    bg.addColorStop(0, 'rgba(46,66,76,0.42)');
    bg.addColorStop(1, 'rgba(6,10,12,0)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Forest silhouettes behind arch
    ctx.fillStyle = '#0b1214';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(W * (0.04 + i * 0.088), 0, W * 0.025, H);
    }

    // Pointed Gothic ruined stone arch
    ctx.strokeStyle = '#181e22';
    ctx.lineWidth = W * 0.045;
    ctx.beginPath();
    ctx.moveTo(W * 0.34, H * 0.85);
    ctx.lineTo(W * 0.34, H * 0.42);
    ctx.quadraticCurveTo(W * 0.36, H * 0.18, W * 0.50, H * 0.14);
    ctx.quadraticCurveTo(W * 0.64, H * 0.18, W * 0.66, H * 0.42);
    ctx.lineTo(W * 0.66, H * 0.85);
    ctx.stroke();

    // Central Goddess Statue silhouette
    ctx.fillStyle = '#1c2428';
    ctx.fillRect(W * 0.46, H * 0.72, W * 0.08, H * 0.14);
    ctx.beginPath();
    ctx.moveTo(W * 0.47, H * 0.72);
    ctx.lineTo(W * 0.485, H * 0.48);
    ctx.lineTo(W * 0.515, H * 0.48);
    ctx.lineTo(W * 0.53, H * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(W * 0.50, H * 0.45, W * 0.015, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// SHOT 7 (1:00 - 1:11): "HOPE" -> GREEN-HOODED LINK -> "THIS APRIL"
// =========================================================================
function drawHopeAndApril(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.28) {
    // Pure black dramatic pause for "だが 希望は消えない"
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
  } else if (p < 0.65) {
    // --- 1:03 - 1:07: Close-up of Green-Hooded Link in Sunlit Forest ---
    const subP = (p - 0.28) / 0.37;
    const cx = W * 0.46, cy = H * 0.62;
    const sc = Math.min(W, H) * 0.0022 * (1 + subP * 0.08);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    // Cloak shoulders & deep forest-green textured hood
    const hg = ctx.createLinearGradient(-150, -140, 140, 120);
    hg.addColorStop(0, '#2a4d3a');
    hg.addColorStop(0.45, '#193226');
    hg.addColorStop(1, '#0c1812');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-210, 180);
    ctx.quadraticCurveTo(-160, -20, -92, -135);
    ctx.quadraticCurveTo(0, -195, 88, -125);
    ctx.quadraticCurveTo(155, -10, 210, 180);
    ctx.closePath(); ctx.fill();

    // Inner hood shadow & lit face silhouette
    ctx.fillStyle = '#0a120e';
    ctx.beginPath(); ctx.ellipse(-4, -52, 68, 86, 0, 0, Math.PI * 2); ctx.fill();

    // Rim-lit face + determined gaze
    const fg = ctx.createLinearGradient(-56, -90, 48, 12);
    fg.addColorStop(0, '#6a523e');
    fg.addColorStop(0.55, '#c49d78');
    fg.addColorStop(1, '#e8c8a2');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(2, -46, 46, 62, 0, 0, Math.PI * 2); ctx.fill();

    // Blonde hair strands across brow
    ctx.fillStyle = '#9e8450';
    ctx.beginPath();
    ctx.moveTo(-42, -88); ctx.lineTo(-10, -56); ctx.lineTo(14, -78); ctx.lineTo(42, -52); ctx.lineTo(36, -105);
    ctx.closePath(); ctx.fill();

    // Intense eyes catching forest light
    ctx.fillStyle = '#182420';
    ctx.beginPath(); ctx.ellipse(-16, -48, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, -48, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8f0ff';
    ctx.beginPath(); ctx.arc(-14, -49, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -49, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawDust(ctx, W, H, t, 30, 'rgba(210,248,180,A)', -12, 8, 2.5);
  } else {
    // --- 1:07 - 1:11: "THIS APRIL / 4月29日" Metallic Title Card ---
    const subP = (p - 0.65) / 0.35;
    ctx.fillStyle = '#010204';
    ctx.fillRect(0, 0, W, H);
    const a = Math.min(1, subP * 3) * Math.min(1, (1 - subP) * 3.5);
    ctx.save();
    ctx.globalAlpha = a;
    drawFlare(ctx, W * 0.52, H * 0.53, W * 0.34, H * 0.12, 'rgba(220,240,255,0.75)');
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
// SHOT 8 (1:11 - 1:23): HIGHLANDS -> BLUE MUSHROOM CAVE -> TRIFORCE STONE FLOOR
// =========================================================================
function drawTriforceLoreScene(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.34) {
    // --- 1:11 - 1:15: Giant Craggy Boulders in Golden Highlands + 3 Running Figures ---
    ctx.fillStyle = '#4f4a44';
    ctx.beginPath();
    ctx.moveTo(W * 0.12, H * 0.66); ctx.lineTo(W * 0.22, H * 0.30); ctx.lineTo(W * 0.36, H * 0.36);
    ctx.lineTo(W * 0.41, H * 0.64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2926';
    ctx.beginPath();
    ctx.moveTo(W * 0.22, H * 0.30); ctx.lineTo(W * 0.28, H * 0.65); ctx.lineTo(W * 0.12, H * 0.66); ctx.closePath(); ctx.fill();

    // 3 tiny adventurers running across the highland grass
    for (let i = 0; i < 3; i++) {
      const fx = W * (0.58 + i * 0.022 + p * 0.04);
      const fy = H * (0.64 - i * 0.015);
      ctx.fillStyle = '#181c20';
      ctx.fillRect(fx, fy - 16, 6, 16);
      ctx.beginPath(); ctx.arc(fx + 3, fy - 19, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (p < 0.68) {
    // --- 1:15 - 1:19: Glowing Blue Mushroom Cave + Torch + 3 Silhouettes ---
    const shrooms = [[0.14, 0.72], [0.22, 0.62], [0.76, 0.68], [0.85, 0.75], [0.34, 0.78], [0.64, 0.74]];
    shrooms.forEach(([mx, my], idx) => {
      const pulse = 0.75 + 0.25 * Math.sin(t * 2.5 + idx);
      drawFlare(ctx, W * mx, H * my, W * 0.07 * pulse, W * 0.07 * pulse, 'rgba(60,210,255,0.75)');
      ctx.fillStyle = '#8ef4ff';
      ctx.beginPath(); ctx.ellipse(W * mx, H * my, 8, 4, 0, Math.PI, 0); ctx.fill();
    });
    // Torch flame & 3 explorer silhouettes
    const tx = W * 0.53, ty = H * 0.48;
    drawFlare(ctx, tx, ty, W * 0.16, W * 0.16, 'rgba(255,180,82,0.85)');
    ctx.fillStyle = '#07090c';
    // Foreground left tall silhouette with sword
    ctx.fillRect(W * 0.30, H * 0.34, W * 0.08, H * 0.54);
    ctx.beginPath(); ctx.arc(W * 0.34, H * 0.30, W * 0.032, 0, Math.PI * 2); ctx.fill();
    // Center princess holding torch
    ctx.beginPath();
    ctx.moveTo(W * 0.48, H * 0.46); ctx.lineTo(W * 0.44, H * 0.78); ctx.lineTo(W * 0.54, H * 0.78); ctx.lineTo(W * 0.51, H * 0.46);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(W * 0.495, H * 0.43, W * 0.018, 0, Math.PI * 2); ctx.fill();
    // Right companion silhouette
    ctx.fillRect(W * 0.56, H * 0.38, W * 0.055, H * 0.46);
    ctx.beginPath(); ctx.arc(W * 0.588, H * 0.35, W * 0.022, 0, Math.PI * 2); ctx.fill();
  } else {
    // --- 1:19 - 1:23: Top-Down Mossy Stone Triforce Mosaic + Blue-Cloaked Figure ---
    ctx.fillStyle = '#181c16';
    ctx.fillRect(0, 0, W, H);
    const cx = W * 0.5, cy = H * 0.62, R = Math.min(W, H) * 0.25;
    // Circular ancient stone slab
    ctx.fillStyle = '#4c5454';
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.15, R * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b241c'; ctx.lineWidth = 5;
    ctx.stroke();

    // Carved glowing-hint Triforce emblem on stone floor
    const drawTri = (x, y, s) => {
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.85);
      ctx.lineTo(x - s * 0.9, y + s * 0.55);
      ctx.lineTo(x + s * 0.9, y + s * 0.55);
      ctx.closePath();
      ctx.fillStyle = '#687472'; ctx.fill();
      ctx.strokeStyle = '#242e2a'; ctx.lineWidth = 4; ctx.stroke();
    };
    drawTri(cx, cy - R * 0.26, R * 0.36);
    drawTri(cx - R * 0.33, cy + R * 0.22, R * 0.36);
    drawTri(cx + R * 0.33, cy + R * 0.22, R * 0.36);

    // Blue-cloaked figure standing atop the emblem
    ctx.fillStyle = '#2c5b6e';
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - R * 0.72);
    ctx.lineTo(cx - 42, cy + R * 0.12);
    ctx.lineTo(cx + 12, cy + R * 0.12);
    ctx.lineTo(cx + 4, cy - R * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8a678';
    ctx.beginPath(); ctx.arc(cx - 12, cy - R * 0.82, 14, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// SHOT 9 (1:23 - 1:32): "WISDOM" (OPENING DOORS) -> "POWER" (LAVA WARRIOR)
// =========================================================================
function drawWisdomAndPower(ctx, W, H, t, p) {
  ctx.save();
  if (p < 0.45) {
    // --- 1:23 - 1:27: "知恵" Heavy Castle Doors Opening to Radiant Princess ---
    const subP = p / 0.45;
    const gap = W * (0.22 + subP * 0.14);
    // Brilliant white daylight streaming through open doorway
    const lg = ctx.createRadialGradient(W * 0.5, H * 0.48, 10, W * 0.5, H * 0.48, W * 0.45);
    lg.addColorStop(0, '#ffffff');
    lg.addColorStop(0.45, '#d6edf5');
    lg.addColorStop(1, '#324854');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);

    // Princess silhouette stepping forward in radiant backlight
    const px = W * 0.5, py = H * 0.86;
    ctx.fillStyle = '#3a2c30';
    ctx.beginPath();
    ctx.moveTo(px - 42, py); ctx.lineTo(px - 28, H * 0.48); ctx.lineTo(px + 28, H * 0.48); ctx.lineTo(px + 42, py);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8b498';
    ctx.beginPath(); ctx.ellipse(px, H * 0.36, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c4a46c';
    ctx.beginPath(); ctx.arc(px, H * 0.33, 28, Math.PI, 0); ctx.fill();

    // Heavy dark carved castle doors parting left & right
    ctx.fillStyle = '#18110c';
    ctx.fillRect(0, 0, W * 0.5 - gap * 0.5, H);
    ctx.fillRect(W * 0.5 + gap * 0.5, 0, W * 0.5 - gap * 0.5, H);
    ctx.strokeStyle = '#5e4628'; ctx.lineWidth = 4;
    ctx.strokeRect(12, H * 0.14, W * 0.5 - gap * 0.5 - 24, H * 0.72);
    ctx.strokeRect(W * 0.5 + gap * 0.5 + 12, H * 0.14, W * 0.5 - gap * 0.5 - 24, H * 0.72);
  } else {
    // --- 1:27 - 1:32: "力" Volcanic Lava Field Confrontation ---
    // Distant warrior silhouette amid glowing lava mist
    const wx = W * 0.59, wy = H * 0.68;
    ctx.fillStyle = '#241410';
    ctx.beginPath();
    ctx.moveTo(wx - 16, wy); ctx.lineTo(wx - 11, wy - H * 0.22); ctx.lineTo(wx + 11, wy - H * 0.22); ctx.lineTo(wx + 16, wy);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(wx, wy - H * 0.25, 9, 0, Math.PI * 2); ctx.fill();
    // Foreground left over-the-shoulder armored figure
    ctx.fillStyle = '#0e0b0c';
    ctx.beginPath();
    ctx.moveTo(W * 0.16, H); ctx.lineTo(W * 0.20, H * 0.34); ctx.lineTo(W * 0.36, H * 0.38); ctx.lineTo(W * 0.34, H);
    ctx.closePath(); ctx.fill();
    drawDust(ctx, W, H, t, 52, 'rgba(255,105,35,A)', -36, 28, 2.8);
  }
  ctx.restore();
}

// =========================================================================
// SHOT 10 (1:35 - 1:43): CYAN UNDERGROUND SHRINE GATE + GLOWING RUNE DIAMONDS
// =========================================================================
function drawShrineGateScene(ctx, W, H, t, p) {
  ctx.save();
  const cx = W * 0.5, cy = H * 0.52;
  const sc = 1 + p * 0.08;
  ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);

  // Monumental dark obsidian temple facade & steps
  ctx.fillStyle = '#070f16';
  ctx.fillRect(W * 0.26, H * 0.08, W * 0.48, H * 0.72);
  ctx.fillStyle = '#0b1822';
  for (let s = 0; s < 6; s++) {
    ctx.fillRect(W * (0.28 - s * 0.015), H * (0.64 + s * 0.032), W * (0.44 + s * 0.03), H * 0.025);
  }

  // Twin vertical columns of glowing cyan diamond runes flanking the central gate
  const pulse = 0.8 + 0.2 * Math.sin(t * 3.4);
  for (const side of [-1, 1]) {
    const px = cx + side * W * 0.095;
    ctx.strokeStyle = 'rgba(56,216,255,0.45)';
    ctx.lineWidth = 2;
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
// SHOT 11 (1:43 - 1:47): TWILIGHT CLIFF HERO SILHOUETTE WITH SWORD
// =========================================================================
function drawTwilightCliffScene(ctx, W, H, t, p) {
  ctx.save();
  // Craggy cliff ridge & boulder outcrop on right
  ctx.fillStyle = '#040a0c';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.72);
  ctx.quadraticCurveTo(W * 0.28, H * 0.66, W * 0.48, H * 0.56);
  ctx.lineTo(W * 0.58, H * 0.44);
  ctx.lineTo(W * 0.78, H * 0.40);
  ctx.lineTo(W * 0.88, H * 0.58);
  ctx.lineTo(W, H * 0.62);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  // Iconic backlit hero silhouette lunging forward with sword drawn
  const hx = W * (0.54 + p * 0.02), hy = H * 0.55;
  const s = Math.min(W, H) * 0.0021;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(s, s);
  ctx.fillStyle = '#04090c';
  // Wide heroic stance legs
  ctx.beginPath();
  ctx.moveTo(-4, -20); ctx.lineTo(-28, 32); ctx.lineTo(-18, 34); ctx.lineTo(4, -6);
  ctx.lineTo(24, 30); ctx.lineTo(34, 28); ctx.lineTo(12, -20);
  ctx.closePath(); ctx.fill();
  // Leaning torso & windswept tunic/hair
  ctx.beginPath();
  ctx.moveTo(-12, -18); ctx.lineTo(-4, -56); ctx.lineTo(18, -54); ctx.lineTo(12, -18);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -68, 11, 0, Math.PI * 2); ctx.fill();
  // Hair streaming left in wind
  ctx.beginPath(); ctx.moveTo(12, -74); ctx.lineTo(30, -56); ctx.lineTo(16, -48); ctx.closePath(); ctx.fill();
  // Extended arm & drawn sword pointing left
  ctx.strokeStyle = '#04090c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-2, -46); ctx.lineTo(-26, -34); ctx.stroke();
  ctx.strokeStyle = '#0a1418'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(-82, -24); ctx.stroke();
  // Subtle silver glint along blade edge
  ctx.strokeStyle = 'rgba(180,235,255,0.65)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-28, -35); ctx.lineTo(-82, -25); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// =========================================================================
// SHOT 12 (1:47 - 1:59): SKY ISLANDS & FLOATING RUINS OVER CLOUD SEA
// =========================================================================
function drawSkyIslandsScene(ctx, W, H, t, p) {
  ctx.save();
  // Floating colossal stone islands suspended in the sky
  const drawFloatRock = (x, y, rw, rh, bobPh) => {
    const by = y + Math.sin(t * 0.9 + bobPh) * 6;
    const rg = ctx.createLinearGradient(x - rw, by - rh, x + rw, by + rh);
    rg.addColorStop(0, '#9a9688');
    rg.addColorStop(0.5, '#54585c');
    rg.addColorStop(1, '#262c32');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - rw, by - rh * 0.35);
    ctx.lineTo(x + rw, by - rh * 0.42);
    ctx.lineTo(x + rw * 0.65, by + rh * 0.55);
    ctx.lineTo(x, by + rh);
    ctx.lineTo(x - rw * 0.72, by + rh * 0.48);
    ctx.closePath(); ctx.fill();
  };
  drawFloatRock(W * 0.21, H * 0.44, W * 0.085, H * 0.16, 0);
  drawFloatRock(W * 0.84, H * 0.40, W * 0.055, H * 0.14, 1.8);
  drawFloatRock(W * 0.12, H * 0.24, W * 0.05, H * 0.07, 3.1);

  // Foreground ruined ancient stone plaza & broken pillars
  ctx.fillStyle = '#3a342c';
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
  const drawPillar = (px, py, pw, ph) => {
    const pg = ctx.createLinearGradient(px, py, px + pw, py);
    pg.addColorStop(0, '#a89c84'); pg.addColorStop(0.55, '#6c6252'); pg.addColorStop(1, '#2a241e');
    ctx.fillStyle = pg;
    ctx.fillRect(px, py - ph, pw, ph);
    ctx.fillStyle = '#8e826c';
    ctx.fillRect(px - 6, py - ph, pw + 12, 16);
  };
  drawPillar(W * 0.35, H * 0.82, W * 0.06, H * 0.24);
  drawPillar(W * 0.60, H * 0.82, W * 0.06, H * 0.22);

  // Fallen broken column on right
  ctx.save();
  ctx.translate(W * 0.74, H * 0.74);
  ctx.rotate(0.45);
  ctx.fillStyle = '#6c6252';
  ctx.fillRect(-W * 0.09, -22, W * 0.18, 44);
  ctx.restore();

  // Hero standing between the ancient pillars gazing out at the endless sky
  const lx = W * 0.49, ly = H * 0.80;
  ctx.fillStyle = '#1c1814';
  ctx.fillRect(lx - 14, ly - 58, 10, 58);
  ctx.fillRect(lx + 4, ly - 58, 10, 58);
  ctx.fillStyle = '#363228';
  ctx.beginPath();
  ctx.moveTo(lx - 22, ly - 118); ctx.lineTo(lx - 18, ly - 48); ctx.lineTo(lx + 18, ly - 48); ctx.lineTo(lx + 22, ly - 118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c49658';
  ctx.beginPath(); ctx.arc(lx, ly - 130, 14, 0, Math.PI * 2); ctx.fill();

  drawDust(ctx, W, H, t, 36, 'rgba(255,244,208,A)', -14, 16, 2.4);
  ctx.restore();
}

// =========================================================================
// SHOT 13 (2:00 - 2:18): "時は来た" -> OFFICIAL ZELDA METALLIC LOGO -> DATE
// =========================================================================
function drawTitleFinale(ctx, W, H, t, p) {
  ctx.save();
  if (t < 123.5) {
    // 2:00 - 2:03.5: "時は来た" on black
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
  } else if (t < 133.0) {
    // 2:03.5 - 2:13: Official-style Metallic "THE LEGEND OF ZELDA" with iconic oversized Z & Sword flare
    const lp = (t - 123.5) / 9.5;
    const a = Math.min(1, lp * 3.5) * Math.min(1, (1 - lp) * 4.5);
    ctx.save();
    ctx.globalAlpha = a;

    // Metallic gradient sweeping across the logo
    const sweepX = W * (0.18 + lp * 0.65);
    const mg = ctx.createLinearGradient(sweepX - W * 0.24, H * 0.32, sweepX + W * 0.24, H * 0.66);
    mg.addColorStop(0, '#5a523e');
    mg.addColorStop(0.35, '#b8aa86');
    mg.addColorStop(0.5, '#fffdf2');
    mg.addColorStop(0.65, '#9c8e6c');
    mg.addColorStop(1, '#453e2e');

    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = mg;
    ctx.strokeStyle = 'rgba(255,248,220,0.45)';
    ctx.lineWidth = 1.5;

    // Iconic oversized ornate "Z" on the left
    const zSize = Math.round(H * 0.28);
    ctx.font = `700 ${zSize}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'right';
    ctx.fillText('Z', W * 0.425, H * 0.60);
    ctx.strokeText('Z', W * 0.425, H * 0.60);

    // "THE LEGEND OF" above ELDA
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(H * 0.036)}px Georgia, serif`;
    ctx.fillText('THE LEGEND OF', W * 0.422, H * 0.415);

    // "ELDA" beside the giant Z
    ctx.font = `700 ${Math.round(H * 0.165)}px Georgia, "Times New Roman", serif`;
    ctx.fillText('ELDA', W * 0.415, H * 0.56);
    ctx.strokeText('ELDA', W * 0.415, H * 0.56);

    // Japanese subtitle "ゼルダの伝説" bottom-right under ELDA
    ctx.fillStyle = '#c8d6d4';
    ctx.font = `500 ${Math.round(H * 0.036)}px "Noto Serif CJK JP", serif`;
    ctx.fillText('ゼルダの伝説', W * 0.575, H * 0.625);

    // Horizontal anamorphic gleam sweeping across top serif of Z
    drawFlare(ctx, W * (0.28 + lp * 0.42), H * 0.41, W * 0.36, H * 0.035, 'rgba(210,248,255,0.75)');
    ctx.restore();
    drawDust(ctx, W, H, t, 28, 'rgba(140,232,238,A)', -12, 8, 2.0);
  } else {
    // 2:13 - 2:18.5: Release date card "2027年4月29日(木・祝) 全国劇場公開"
    const dp = (t - 133.0) / 5.5;
    const a = Math.min(1, dp * 3.0);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    const dg = ctx.createLinearGradient(W * 0.25, H * 0.40, W * 0.75, H * 0.56);
    dg.addColorStop(0, '#968868'); dg.addColorStop(0.5, '#fff6de'); dg.addColorStop(1, '#857759');
    ctx.fillStyle = dg;
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18;
    ctx.font = `600 ${Math.round(H * 0.072)}px "Noto Serif CJK JP", serif`;
    ctx.fillText('2027年4月29日(木・祝)', W * 0.5, H * 0.49);
    ctx.font = `500 ${Math.round(H * 0.036)}px "Noto Serif CJK JP", serif`;
    ctx.fillStyle = '#d8d0be';
    ctx.fillText('全国劇場公開', W * 0.5, H * 0.575);

    // Subtle bottom cinema billing line
    ctx.fillStyle = 'rgba(180,188,196,0.52)';
    ctx.font = `400 ${Math.max(10, Math.round(H * 0.016))}px Georgia, serif`;
    ctx.fillText('PURE CODE WEBGL CINEMA TRIBUTE  |  100% PROCEDURAL GLSL & WEB AUDIO', W * 0.5, H * 0.78);
    ctx.restore();
  }
  ctx.restore();
}

// =========================================================================
// MAIN FOREGROUND + CINEMA LETTERBOX + OFFICIAL SUBTITLES COMPOSITOR
// =========================================================================
export function drawCinemaLayer(ctx, W, H, t, shot, p, subtitles) {
  ctx.clearRect(0, 0, W, H);

  if (shot.id === 1) {
    // Opening studio credit cards over the Alpine Sea of Clouds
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
  } else if (shot.id === 2) {
    drawHyruleCastleScene(ctx, W, H, t, p);
  } else if (shot.id === 3) {
    drawForestScene(ctx, W, H, t, p);
  } else if (shot.id === 4) {
    drawWaterfallScene(ctx, W, H, t, p);
  } else if (shot.id === 5) {
    drawBloodMoonScene(ctx, W, H, t, p);
  } else if (shot.id === 6) {
    drawProphecyAndDarkness(ctx, W, H, t, p);
  } else if (shot.id === 7) {
    drawHopeAndApril(ctx, W, H, t, p);
  } else if (shot.id === 8) {
    drawTriforceLoreScene(ctx, W, H, t, p);
  } else if (shot.id === 9) {
    drawWisdomAndPower(ctx, W, H, t, p);
  } else if (shot.id === 10) {
    drawShrineGateScene(ctx, W, H, t, p);
  } else if (shot.id === 11) {
    drawTwilightCliffScene(ctx, W, H, t, p);
  } else if (shot.id === 12) {
    drawSkyIslandsScene(ctx, W, H, t, p);
  } else {
    drawTitleFinale(ctx, W, H, t, p);
  }

  // Smooth fade-to-black between cuts
  const edgeIn = Math.min(1, (t - shot.t0) / 0.32);
  const edgeOut = Math.min(1, (shot.t1 - t) / 0.32);
  const cutFade = 1.0 - Math.min(edgeIn, edgeOut);
  if (cutFade > 0.005) {
    ctx.fillStyle = `rgba(0,0,0,${cutFade.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // 2.39:1 Anamorphic CinemaScope letterbox bars
  const barH = Math.round(H * 0.11);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, barH);
  ctx.fillRect(0, H - barH, W, barH);

  // Official Japanese trailer subtitles (positioned just above bottom bar)
  for (const sub of subtitles) {
    if (t >= sub.t0 && t <= sub.t1) {
      const a = Math.min(1, (t - sub.t0) / 0.28) * Math.min(1, (sub.t1 - t) / 0.28);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f6f4ee';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 14;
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
