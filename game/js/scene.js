// scene.js — paints the world: sky by time of day, parallax hills, the
// cross-section water, the pier and angler, and every species' fish body.
// One clear job: how Lanterntide looks. No game rules live here.

export const W = 1280, H = 800, WATER_Y = 336;

// Deterministic pseudo-random from a seed, so scenery is stable frame to frame.
function rnd(seed) { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

export function drawWorld(ctx, spot, phase, t) {
  const night = phase.label === 'Night', dusk = phase.label === 'Dusk' || phase.label === 'Dawn';
  // Sky
  ctx.fillStyle = grad(ctx, 0, 0, 0, WATER_Y + 40,
    [[0, phase.sky[0]], [0.62, phase.sky[1]], [1, phase.sky[2]]]);
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Stars
  if (night || dusk) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = rnd(i) * W, y = rnd(i + 90) * 240;
      ctx.globalAlpha = (night ? 0.85 : 0.3) * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.9 + i)));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun / moon with a soft halo that tints the water below
  const sunX = 1010, sunY = 40 + phase.sunY * 620;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  halo.addColorStop(0, phase.sun); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = phase.glow; ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520); ctx.globalAlpha = 1;
  ctx.fillStyle = phase.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, night ? 30 : 40, 0, Math.PI * 2); ctx.fill();
  if (night) { // crescent shadow + craters
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds drift; birds by day, fireflies by night
  ctx.fillStyle = night ? 'rgba(40,54,92,0.85)' : 'rgba(255,255,255,0.88)';
  for (let i = 0; i < 6; i++) {
    const cx = ((rnd(i + 7) * 1500 + t * (5 + i * 1.6)) % 1500) - 110;
    const cy = 42 + rnd(i + 21) * 130, s = 0.7 + rnd(i + 33) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 5 * s, 36 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38 * s, cy + 4 * s, 40 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!night) {
    ctx.strokeStyle = 'rgba(30,50,70,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((rnd(i + 51) * 1400 + t * 26) % 1400) - 60;
      const by = 70 + rnd(i + 61) * 110 + Math.sin(t * 2 + i * 2) * 5;
      const flap = Math.sin(t * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 13, by - flap); ctx.stroke();
    }
  }
  // Far hills, then near treeline — parallax silhouettes per spot
  hillLayer(ctx, spot.hillFar, 268, 46, 3.1, t * 0);
  treeLine(ctx, spot, night);
  hillLayer(ctx, spot.hill, 318, 30, 7.7, 0);
  spotProps(ctx, spot, t, night);
  drawWater(ctx, spot, phase, t, night);
}

function hillLayer(ctx, color, baseY, amp, seed) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - rnd(Math.floor(x / 32) + seed * 10) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y + 2); ctx.closePath(); ctx.fill();
}

function treeLine(ctx, spot, night) {
  ctx.fillStyle = spot.tree;
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + rnd(i + 3) * 18;
    if (x > W - 10) break;
    const h = 34 + rnd(i + 13) * 44, w = 15 + rnd(i + 23) * 12;
    ctx.beginPath(); // pine: three stacked triangles
    for (let k = 0; k < 3; k++) {
      const yb = WATER_Y - k * h * 0.3, ww = w * (1 - k * 0.26);
      ctx.moveTo(x - ww, yb); ctx.lineTo(x, yb - h * 0.52); ctx.lineTo(x + ww, yb);
    }
    ctx.fill();
    ctx.fillRect(x - 2.5, WATER_Y - 6, 5, 8);
  }
  if (night) { // lit windows in a far shore hut
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(1128, WATER_Y - 26, 9, 11); ctx.fillRect(1150, WATER_Y - 26, 9, 11);
    ctx.fillStyle = spot.tree; ctx.fillRect(1120, WATER_Y - 34, 48, 8);
  }
}

// Signature props so each spot reads at a glance.
function spotProps(ctx, spot, t, night) {
  ctx.save();
  if (spot.id === 'pond') { // great willow leaning over the pier
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(38, WATER_Y); ctx.quadraticCurveTo(58, 210, 118, 128); ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(104, 152); ctx.quadraticCurveTo(168, 108, 232, 118); ctx.stroke();
    for (let i = 0; i < 46; i++) {
      const x = 40 + rnd(i + 200) * 300, len = 90 + rnd(i + 300) * 130;
      const sway = Math.sin(t * 0.8 + i) * 7;
      ctx.strokeStyle = i % 3 ? 'rgba(74,130,84,0.75)' : 'rgba(110,166,102,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, 96 + rnd(i + 400) * 46);
      ctx.quadraticCurveTo(x + sway, 96 + len * 0.6, x + sway * 1.7, 96 + len); ctx.stroke();
    }
  } else if (spot.id === 'river') { // mistfall: a white fall between rocks
    ctx.fillStyle = '#54626e';
    ctx.beginPath(); ctx.moveTo(1080, WATER_Y); ctx.lineTo(1110, 190); ctx.lineTo(1160, 168);
    ctx.lineTo(1210, 196); ctx.lineTo(1246, WATER_Y); ctx.closePath(); ctx.fill();
    const fg = grad(ctx, 0, 180, 0, WATER_Y, [[0, 'rgba(240,250,255,0.95)'], [1, 'rgba(190,228,245,0.55)']]);
    ctx.fillStyle = fg; ctx.fillRect(1148, 182, 30, WATER_Y - 182);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = 1152 + i * 6, off = (t * 130 + i * 37) % 150;
      ctx.beginPath(); ctx.moveTo(x, 186 + off); ctx.lineTo(x, 206 + off); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(1163, WATER_Y - 2, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (spot.id === 'cove') { // striped lighthouse on the point
    const x = 1168;
    ctx.fillStyle = '#5e4a3a';
    ctx.beginPath(); ctx.moveTo(x - 52, WATER_Y); ctx.lineTo(x - 18, WATER_Y - 34);
    ctx.lineTo(x + 44, WATER_Y - 30); ctx.lineTo(x + 66, WATER_Y); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#f2ead8' : '#c6503c';
      const y = WATER_Y - 34 - i * 30, wdt = 30 - i * 3;
      ctx.fillRect(x - wdt / 2, y - 30, wdt, 30);
    }
    ctx.fillStyle = '#33404f'; ctx.fillRect(x - 13, WATER_Y - 172, 26, 18);
    ctx.fillStyle = night ? '#ffe9a3' : '#cfe6ef'; ctx.fillRect(x - 8, WATER_Y - 168, 16, 11);
    if (night) {
      const a = Math.sin(t * 0.45) * 0.5;
      ctx.fillStyle = 'rgba(255,233,163,0.20)';
      ctx.beginPath(); ctx.moveTo(x, WATER_Y - 162);
      ctx.lineTo(x - 330, WATER_Y - 162 + Math.tan(a) * 330 - 34);
      ctx.lineTo(x - 330, WATER_Y - 162 + Math.tan(a) * 330 + 34); ctx.closePath(); ctx.fill();
    }
  } else if (spot.id === 'pier') { // lantern string over deep water
    ctx.strokeStyle = 'rgba(20,26,48,0.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(300, 150); ctx.quadraticCurveTo(760, 236, 1240, 138); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const u = 0.06 + i * 0.11;
      const x = (1 - u) * (1 - u) * 300 + 2 * (1 - u) * u * 760 + u * u * 1240;
      const y = (1 - u) * (1 - u) * 150 + 2 * (1 - u) * u * 236 + u * u * 138;
      const sway = Math.sin(t * 1.4 + i * 1.3) * 3;
      ctx.strokeStyle = 'rgba(20,26,48,0.8)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sway, y + 13); ctx.stroke();
      const lg = ctx.createRadialGradient(x + sway, y + 24, 2, x + sway, y + 24, 30);
      lg.addColorStop(0, 'rgba(255,205,110,0.95)'); lg.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + sway, y + 24, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i % 2 ? '#e4572e' : '#f2b04e';
      ctx.beginPath(); ctx.ellipse(x + sway, y + 24, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWater(ctx, spot, phase, t, night) {
  const [top, deep] = spot.water;
  ctx.fillStyle = grad(ctx, 0, WATER_Y, 0, H, [[0, top], [0.45, deep], [1, '#071e30']]);
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun/moon glitter path
  ctx.fillStyle = phase.sun;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + rnd(i + 500) * 150;
    const spread = 30 + (y - WATER_Y) * 0.55;
    const x = 1010 + (rnd(i + 600) - 0.5) * 2 * spread + Math.sin(t * 2 + i * 2.4) * 7;
    ctx.globalAlpha = 0.10 + 0.16 * Math.abs(Math.sin(t * 1.8 + i * 1.9));
    ctx.fillRect(x, y, 14 + rnd(i + 700) * 30, 2.6);
  }
  ctx.globalAlpha = 1;
  // God rays slanting into the depths
  if (!night) {
    ctx.fillStyle = 'rgba(255,248,210,0.07)';
    for (let i = 0; i < 5; i++) {
      const x = 420 + i * 180 + Math.sin(t * 0.3 + i) * 16;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 64, WATER_Y);
      ctx.lineTo(x + 190, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
    }
  }
  // Sandy bed, rocks, weed
  ctx.fillStyle = spot.sand; ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 26 - rnd(x) * 30);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  for (let i = 0; i < 15; i++) {
    const x = 340 + rnd(i + 800) * 900, y = H - 34 - rnd(i + 900) * 26;
    ctx.strokeStyle = 'rgba(52,140,104,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x + k * 6, y + 26);
      ctx.quadraticCurveTo(x + k * 9 + Math.sin(t * 1.2 + i + k) * 8, y - 18, x + k * 12 + Math.sin(t * 1.2 + i) * 13, y - 44 - rnd(i + k) * 26);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(30,44,56,0.85)';
  for (let i = 0; i < 8; i++) {
    const x = 380 + rnd(i + 1000) * 860, y = H - 30 - rnd(i + 1100) * 16, r = 16 + rnd(i + 1200) * 30;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  // Surface: bright crest line + drifting wavelets
  ctx.strokeStyle = 'rgba(235,250,255,0.85)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.028 + t * 2.2) * 2.4 + Math.sin(x * 0.011 - t * 1.3) * 2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,244,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (rnd(i + 1300) * 1400 + t * (12 + rnd(i) * 14)) % 1400 - 60;
    const y = WATER_Y + 14 + rnd(i + 1400) * 120;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + rnd(i + 1500) * 40, y); ctx.stroke();
  }
  // Reeds at the right bank
  ctx.strokeStyle = '#2f6b4a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = 1218 + rnd(i + 1600) * 54, h = 74 + rnd(i + 1700) * 66;
    const sway = Math.sin(t * 1.1 + i * 1.4) * 6;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y + 16);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - h * 0.55, x + sway, WATER_Y - h); ctx.stroke();
    if (i % 3 === 0) { ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x + sway - 3, WATER_Y - h - 4, 6, 20); }
  }
}

// Pier + angler. `bend` 0..1 bows the rod toward the fish; `swing` -1..1 is
// the cast wind-up. Returns the rod tip so the line can be drawn from it.
export function drawAngler(ctx, bend, swing, t, holding) {
  const deckY = WATER_Y + 4;
  // Pier boards and posts
  ctx.fillStyle = '#7a5a3c';
  for (let i = 0; i < 7; i++) ctx.fillRect(6 + i * 46, deckY, 42, 12);
  ctx.fillStyle = '#5e452c'; ctx.fillRect(0, deckY + 12, 330, 7);
  for (const px of [36, 158, 292]) {
    ctx.fillStyle = '#4e3a24'; ctx.fillRect(px, deckY + 10, 15, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(px, deckY + 44, 15, 4);
  }
  // Lantern post + bucket of the day's catch
  ctx.fillStyle = '#4e3a24'; ctx.fillRect(24, deckY - 118, 8, 118);
  const lg = ctx.createRadialGradient(28, deckY - 128, 2, 28, deckY - 128, 52);
  lg.addColorStop(0, 'rgba(255,214,130,0.95)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(28, deckY - 128, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33404f'; ctx.fillRect(17, deckY - 142, 22, 26);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(21, deckY - 138, 14, 18);
  ctx.fillStyle = '#8a97a5';
  ctx.beginPath(); ctx.moveTo(96, deckY - 34); ctx.lineTo(140, deckY - 34);
  ctx.lineTo(134, deckY); ctx.lineTo(102, deckY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6b78'; ctx.fillRect(94, deckY - 39, 48, 7);

  // Angler: mustard coat, teal scarf, wide hat. Feet planted, leaning in.
  const ax = 218, ay = deckY, lean = bend * 9 + (holding ? 3 : 0);
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax - 16, ay - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 52); ctx.lineTo(ax + 22, ay - 2); ctx.stroke();
  ctx.fillStyle = '#26313d';
  ctx.fillRect(ax - 27, ay - 7, 20, 7); ctx.fillRect(ax + 14, ay - 7, 20, 7);
  ctx.fillStyle = '#e0a83c'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 17 + lean * 0.4, ay - 52); ctx.lineTo(ax - 13 + lean, ay - 108);
  ctx.quadraticCurveTo(ax + 2 + lean, ay - 118, ax + 17 + lean, ay - 106);
  ctx.lineTo(ax + 19 + lean * 0.4, ay - 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98f2a'; ctx.fillRect(ax - 16 + lean * 0.5, ay - 66, 34, 6); // belt
  const hx = ax + 3 + lean, hy = ay - 128;
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2a33'; ctx.beginPath(); ctx.arc(hx + 6, hy - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b87a52'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx + 7, hy + 5, 5, 0.3, 1.7); ctx.stroke();
  ctx.fillStyle = '#2e7d86'; // scarf, fluttering
  const fl = Math.sin(t * 3.2) * 4;
  ctx.beginPath(); ctx.moveTo(hx - 12, hy + 13); ctx.lineTo(hx + 13, hy + 13);
  ctx.lineTo(hx + 10, hy + 22); ctx.lineTo(hx - 26, hy + 26 + fl); ctx.lineTo(hx - 13, hy + 19);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2e'; // hat
  ctx.beginPath(); ctx.ellipse(hx + 1, hy - 11, 26, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx, hy - 16, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.fillRect(hx - 15, hy - 15, 30, 4);

  // Rod: quadratic curve from hands, bowing with bend, swinging on the cast.
  const hand = { x: ax + 24 + lean, y: ay - 88 };
  const baseAng = -0.72 + swing * 0.85 + bend * 0.34;
  const rodLen = 252;
  const tip = { x: hand.x + Math.cos(baseAng) * rodLen, y: hand.y + Math.sin(baseAng) * rodLen + bend * 74 };
  const ctrl = { x: hand.x + Math.cos(baseAng - 0.16) * rodLen * 0.55,
                 y: hand.y + Math.sin(baseAng - 0.16) * rodLen * 0.55 + bend * 16 };
  ctx.strokeStyle = '#e0a83c'; ctx.lineWidth = 10; // arms to the grip
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean, ay - 100); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean, ay - 92); ctx.lineTo(hand.x - 14, hand.y + 13); ctx.stroke();
  ctx.strokeStyle = '#5e452c'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(hand.x - 22, hand.y + 18);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  // Reel
  ctx.fillStyle = '#33404f'; ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d4de'; ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 16, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 6.5, 0, Math.PI * 2); ctx.fill();
  return { hand, tip };
}

// A fish of `len` px centred at (x,y), facing `dir` (+1 right, -1 left).
// opts: wiggle phase, silhouette (shadow fish), alpha, glow for lanternfish.
export function drawFish(ctx, sp, x, y, len, dir = 1, opts = {}) {
  const wig = Math.sin(opts.wiggle ?? 0) * 0.16;
  const hRatio = { slim: 0.30, deep: 0.46, broad: 0.40, ray: 0.20, eel: 0.17 }[sp.shape] ?? 0.34;
  const hgt = len * hRatio;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(opts.tilt ?? 0);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  const body = opts.silhouette ? 'rgba(10,38,54,0.72)' : sp.body;
  const belly = opts.silhouette ? 'rgba(10,38,54,0.72)' : sp.belly;
  const fin = opts.silhouette ? 'rgba(10,38,54,0.72)' : sp.fin;

  const bodyPath = () => {
    ctx.beginPath();
    if (sp.shape === 'ray') {
      ctx.moveTo(len * 0.5, 0);
      ctx.quadraticCurveTo(len * 0.1, -hgt * 1.5, -len * 0.42, -hgt * 0.4 + wig * len * 0.2);
      ctx.quadraticCurveTo(-len * 0.2, hgt * 0.5, len * 0.18, hgt * 0.62);
      ctx.quadraticCurveTo(len * 0.42, hgt * 0.4, len * 0.5, 0);
    } else if (sp.shape === 'eel') {
      const w1 = Math.sin((opts.wiggle ?? 0) - 1) * hgt * 0.9;
      ctx.moveTo(len * 0.5, 0);
      ctx.quadraticCurveTo(len * 0.1, -hgt * 0.8 + w1 * 0.4, -len * 0.5, wig * len * 0.22);
      ctx.quadraticCurveTo(len * 0.05, hgt * 0.9 + w1 * 0.4, len * 0.5, hgt * 0.3);
      ctx.closePath();
    } else {
      ctx.moveTo(len * 0.5, 0); // nose
      ctx.quadraticCurveTo(len * 0.28, -hgt * 0.72, -len * 0.05, -hgt * 0.62);
      ctx.quadraticCurveTo(-len * 0.34, -hgt * 0.5, -len * 0.42, -hgt * 0.16 + wig * len * 0.14);
      ctx.lineTo(-len * 0.42, hgt * 0.16 + wig * len * 0.14);
      ctx.quadraticCurveTo(-len * 0.3, hgt * 0.55, 0, hgt * 0.64);
      ctx.quadraticCurveTo(len * 0.3, hgt * 0.6, len * 0.5, 0);
    }
  };

  // Tail fin (forked, wagging) — rays and eels get a whip instead
  ctx.fillStyle = fin;
  if (sp.shape === 'ray' || sp.shape === 'eel') {
    ctx.strokeStyle = fin; ctx.lineWidth = Math.max(2.4, len * 0.028); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-len * 0.4, wig * len * 0.16);
    ctx.quadraticCurveTo(-len * 0.72, wig * len * 0.4, -len * 0.98, wig * len * 0.7 + hgt * 0.3);
    ctx.stroke();
  } else {
    const tx = -len * 0.4, ty = wig * len * 0.16;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - len * 0.2, ty - hgt * 0.62, tx - len * 0.27, ty - hgt * 0.78);
    ctx.quadraticCurveTo(tx - len * 0.14, ty, tx - len * 0.27, ty + hgt * 0.78);
    ctx.quadraticCurveTo(tx - len * 0.2, ty + hgt * 0.62, tx, ty);
    ctx.fill();
    // Dorsal fin
    ctx.beginPath();
    ctx.moveTo(len * 0.14, -hgt * 0.6);
    ctx.quadraticCurveTo(-len * 0.06, -hgt * 1.18, -len * 0.26, -hgt * 0.52);
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.42, len * 0.14, -hgt * 0.6);
    ctx.fill();
  }
  // Body + belly
  bodyPath(); ctx.fillStyle = body; ctx.fill();
  ctx.save(); bodyPath(); ctx.clip();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(len * 0.06, hgt * 0.62, len * 0.46, hgt * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  if (!opts.silhouette) paintPattern(ctx, sp, len, hgt);
  // Sheen along the back
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(len * 0.08, -hgt * 0.44, len * 0.34, hgt * 0.2, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  bodyPath(); ctx.strokeStyle = opts.silhouette ? 'transparent' : 'rgba(10,34,48,0.35)';
  ctx.lineWidth = 2; ctx.stroke();

  if (!opts.silhouette) {
    // Pectoral fin, gill, eye, mouth
    ctx.fillStyle = fin; ctx.globalAlpha *= 0.92;
    ctx.beginPath();
    ctx.moveTo(len * 0.16, hgt * 0.12);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.62, -len * 0.1, hgt * 0.5 + wig * len * 0.1);
    ctx.quadraticCurveTo(len * 0.04, hgt * 0.18, len * 0.16, hgt * 0.12);
    ctx.fill(); ctx.globalAlpha = opts.alpha ?? 1;
    ctx.strokeStyle = 'rgba(10,34,48,0.4)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.42, -1.15, 1.15); ctx.stroke();
    const ex = len * 0.36, ey = -hgt * 0.18, er = Math.max(3, len * 0.042);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, er * 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16222e'; ctx.beginPath(); ctx.arc(ex + er * 0.3, ey, er * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + er * 0.55, ey - er * 0.3, er * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(10,34,48,0.55)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (opts.mouthOpen) ctx.arc(len * 0.47, hgt * 0.08, len * 0.045, 0, Math.PI * 2);
    else { ctx.moveTo(len * 0.5, hgt * 0.04); ctx.quadraticCurveTo(len * 0.42, hgt * 0.14, len * 0.36, hgt * 0.1); }
    ctx.stroke();
    if (sp.id === 'catfish') { // whiskers
      ctx.strokeStyle = sp.accent; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(len * 0.46, hgt * 0.1 * s);
        ctx.quadraticCurveTo(len * 0.62, hgt * 0.34 * s, len * 0.7, hgt * 0.2 * s + wig * 8); ctx.stroke();
      }
    }
    if (sp.pattern === 'glow') { // lantern lure
      const lx = len * 0.62, ly = -hgt * 0.95;
      ctx.strokeStyle = sp.fin; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(len * 0.34, -hgt * 0.55);
      ctx.quadraticCurveTo(len * 0.55, -hgt * 1.05, lx, ly); ctx.stroke();
      const pulse = 0.75 + 0.25 * Math.sin((opts.wiggle ?? 0) * 1.6);
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, len * 0.24);
      g.addColorStop(0, `rgba(255,225,140,${0.95 * pulse})`); g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, len * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(lx, ly, Math.max(3.4, len * 0.045), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,215,106,0.9)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(len * (0.24 - i * 0.13), hgt * 0.34, Math.max(2, len * 0.022), 0, Math.PI * 2); ctx.fill(); }
    }
  }
  ctx.restore();
}

function paintPattern(ctx, sp, len, hgt) {
  ctx.fillStyle = sp.accent; ctx.strokeStyle = sp.accent;
  if (sp.pattern === 'bars') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
      const x = len * (0.3 - i * 0.16);
      ctx.beginPath(); ctx.ellipse(x, 0, len * 0.035, hgt * 0.66, 0.18, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++) {
      const x = (rnd(i + sp.id.length * 31) - 0.42) * len;
      const y = (rnd(i + 77) - 0.62) * hgt * 1.15;
      ctx.beginPath(); ctx.arc(x, y, 1.4 + rnd(i + 9) * len * 0.013, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'stripe') {
    ctx.globalAlpha = 0.55; ctx.lineWidth = hgt * 0.17;
    ctx.beginPath(); ctx.moveTo(len * 0.48, -hgt * 0.02);
    ctx.quadraticCurveTo(0, -hgt * 0.16, -len * 0.44, 0); ctx.stroke();
  } else if (sp.pattern === 'blotch') {
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 6; i++) {
      const x = (rnd(i + 41) - 0.4) * len, y = (rnd(i + 43) - 0.55) * hgt;
      ctx.beginPath(); ctx.ellipse(x, y, len * (0.07 + rnd(i) * 0.08), hgt * 0.3, rnd(i) * 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha = 0.4; ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      ctx.beginPath();
      ctx.arc(len * (0.36 - c * 0.11) + (r % 2) * len * 0.05, -hgt * 0.42 + r * hgt * 0.28, len * 0.055, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// The line from rod tip to a point, sagging when slack, straight & humming
// when tight. Tension tints it: calm white → amber → red near the snap.
export function drawLine(ctx, tip, x, y, tension, t) {
  const tight = Math.min(1, tension / 90);
  const sag = (1 - tight) * 46;
  const mx = (tip.x + x) / 2, my = (tip.y + y) / 2 + sag;
  const col = tension > 82 ? '#ff6a55' : tension > 62 ? '#ffb35c' : 'rgba(245,250,255,0.92)';
  ctx.strokeStyle = col; ctx.lineWidth = tension > 82 ? 2.6 : 1.9;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const jitter = tension > 78 ? Math.sin(t * 46) * 1.6 : 0;
  ctx.quadraticCurveTo(mx + jitter, my, x, y); ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, t) {
  const bob = Math.sin(t * 2.6) * 2.2 + dip;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 2); ctx.stroke();
  ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(0, -18, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7f3e8'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,56,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  return y + bob;
}
