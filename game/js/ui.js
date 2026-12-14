// ui.js — every panel and meter: HUD, power & tension bars, title, the
// landed-catch card with the day's log, map, shop, collection and help.
// One clear job: interface drawing + clickable button registry.

import { SPECIES, RARITY, SPOTS, GEAR, HELP_LINES, PHASES } from './data.js';
import { drawFish, W, H } from './scene.js';

export const buttons = [];
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const INK = '#f7f1de', DIM = '#b9cdd6', ACCENT = '#ffd76a', TEAL = '#2e7d86';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = `rgba(13,38,52,${alpha})`; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,215,106,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size = 20, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function button(ctx, x, y, w, h, label, action, opts = {}) {
  const hot = opts.primary;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = opts.disabled ? 'rgba(90,110,120,0.55)' : hot ? '#e8a83c' : 'rgba(46,125,134,0.92)';
  ctx.fill();
  ctx.strokeStyle = hot ? '#ffe2a0' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 20, hot ? '#3a2a10' : '#ffffff', 'center', 800);
  if (!opts.disabled) buttons.push({ x, y, w, h, action });
}

function bar(ctx, x, y, w, h, frac, fill, track = 'rgba(255,255,255,0.16)') {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = track; ctx.fill();
  if (frac > 0.005) { rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fillStyle = fill; ctx.fill(); }
}

export function clockLabel(clock) {
  const h = Math.floor(clock), m = Math.floor((clock - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ---- HUD --------------------------------------------------------------------
export function drawHUD(ctx, g, muted) {
  ctx.save();
  rr(ctx, 14, 12, 1252, 58, 16);
  ctx.fillStyle = 'rgba(10,32,46,0.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '🏮 Lanterntide', 34, 42, 25, ACCENT, 'left', 900);
  text(ctx, `Day ${g.day} · ${clockLabel(g.clock)} ${PHASES[g.phase].label}`, 252, 42, 21, INK);
  // Day progress sun-path
  bar(ctx, 252, 62, 196, 5, (g.clock - 6) / 16, ACCENT);
  text(ctx, `📍 ${g.spotDef.name}`, 478, 42, 21, INK);
  text(ctx, `🪙 ${g.coins}`, 726, 42, 23, ACCENT, 'left', 900);
  text(ctx, `🧺 ${g.creel.length} fish · ${g.creelWorth} coins`, 826, 42, 20, INK);
  // Panel chips live under the bar's right end (drawPanelChips).
  ctx.restore();
  drawPanelChips(ctx, g, muted);
}

function drawPanelChips(ctx, g, muted) {
  const chips = [['🗺 Map', 'map'], ['🛒 Shop', 'shop'], ['📖 Log', 'log'], [muted ? '🔇' : '🔊', 'mute']];
  chips.forEach(([label, act], i) => {
    const x = 1036 + (i % 2) * 112, y = 84 + Math.floor(i / 2) * 46;
    rr(ctx, x, y, 104, 38, 11);
    ctx.fillStyle = g.overlay === act ? '#e8a83c' : 'rgba(10,32,46,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, label, x + 52, y + 20, 18, g.overlay === act ? '#3a2a10' : INK, 'center', 800);
    buttons.push({ x, y, w: 104, h: 38, action: act });
  });
  // Quest tracker, left under the bar
  if (g.mode !== 'title') {
    panel(ctx, 14, 80, 302, 30 + g.quests.length * 25, 0.78);
    text(ctx, "Today's quests", 30, 96, 16.5, ACCENT, 'left', 900);
    g.quests.forEach((q, i) => {
      const prog = Math.min(g.metric(q.metric), q.goal);
      text(ctx, q.done ? '✓' : '○', 30, 121 + i * 25, 16, q.done ? '#8fd0a8' : DIM);
      text(ctx, `${q.text}  ${prog}/${q.goal}`, 52, 121 + i * 25, 16, q.done ? '#8fd0a8' : INK, 'left', 600);
      text(ctx, `+${q.reward}`, 300, 121 + i * 25, 15.5, ACCENT, 'right', 800);
    });
  }
  // Gear summary, bottom-left
  if (g.mode !== 'title') {
    panel(ctx, 916, H - 52, 350, 40, 0.72);
    text(ctx, `🎣 ${g.rod.name} · ${g.lure.name}`, 1091, H - 31, 16.5, DIM, 'center', 700);
  }
}

export function drawBanner(ctx, g) {
  if (!g.banner || g.bannerT <= 0) return;
  const a = Math.min(1, g.bannerT / 0.35);
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a));
  panel(ctx, 390, 86, 500, g.banner.sub ? 84 : 56, 0.88);
  text(ctx, g.banner.text, 640, g.banner.sub ? 114 : 114, 30, ACCENT, 'center', 900);
  if (g.banner.sub) text(ctx, g.banner.sub, 640, 146, 17.5, INK, 'center', 600);
  ctx.restore();
}

export function drawPrompt(ctx, g, t) {
  const prompts = {
    aim: 'Move mouse to aim · HOLD space / mouse to charge the cast',
    charge: 'Release to cast — land the marker in the gold!',
    wait: 'Nibbles are lies. Strike only on the big splash…',
    bite: 'NOW! Press SPACE!',
    fight: 'HOLD to reel · RELEASE on the run · tension in the green',
    landed: 'Click or press SPACE to keep fishing',
  };
  const p = prompts[g.mode];
  if (!p || g.overlay) return;
  ctx.save();
  const pulse = g.mode === 'bite' ? 1 + Math.sin(t * 18) * 0.04 : 1;
  ctx.translate(592, H - 34); ctx.scale(pulse, pulse);
  rr(ctx, -316, -24, 632, 46, 14);
  ctx.fillStyle = g.mode === 'bite' ? 'rgba(180,60,30,0.92)' : 'rgba(10,32,46,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, p, 0, 0, g.mode === 'bite' ? 27 : 18, g.mode === 'bite' ? '#fff' : INK, 'center', 800);
  ctx.restore();
}

// Aim reticle + the charge bar with its gold sweet-spot for the reticle.
export function drawAimAndPower(ctx, g, t) {
  if (g.overlay || (g.mode !== 'aim' && g.mode !== 'charge')) return;
  const x = Math.min(g.aimX, g.maxCastX);
  const deep = (x - 400) / 790;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 7]); ctx.lineDashOffset = -t * 26;
  ctx.beginPath(); ctx.ellipse(x, 340, 44, 12, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x, 306); ctx.lineTo(x, 326); ctx.stroke();
  const label = deep > 0.78 ? 'DEEP · rare' : deep > 0.45 ? 'MID WATER' : 'SHALLOWS';
  rr(ctx, x - 62, 268, 124, 30, 9); ctx.fillStyle = 'rgba(10,32,46,0.85)'; ctx.fill();
  text(ctx, label, x, 284, 16, ACCENT, 'center', 900);
  if (g.mode === 'charge') {
    const bx = 390, bw = 500, by = 640;
    panel(ctx, bx - 18, by - 44, bw + 36, 96, 0.9);
    text(ctx, 'CAST POWER', bx, by - 22, 18, ACCENT, 'left', 900);
    const need = ((x - 400) / (g.maxCastX - 400)) * 100;
    bar(ctx, bx, by, bw, 26, 1, 'rgba(255,255,255,0.14)');
    // gold zone around the power that lands on the reticle
    rr(ctx, bx + bw * (need - 6) / 100, by, bw * 0.12, 26, 8);
    ctx.fillStyle = 'rgba(255,215,106,0.75)'; ctx.fill();
    bar(ctx, bx, by, bw, 26, g.power / 100, g.power > need + 14 ? '#e4572e' : '#57b8a2');
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + bw * need / 100 - 2, by - 6, 4, 38);
    text(ctx, `${Math.round(g.power)}%`, bx + bw, by - 22, 20, INK, 'right', 900);
  }
  ctx.restore();
}

// The fight meter: tension with its green band and snap zone, fish stamina,
// and distance to the pier. This is the heart of the game — make it big.
export function drawFightUI(ctx, g) {
  if (g.mode !== 'fight' || !g.fight) return;
  const f = g.fight, snap = g.line.snap;
  const bx = 330, bw = 620, by = 636;
  panel(ctx, bx - 22, by - 58, bw + 44, 140, 0.92);
  const stateLabel = { calm: 'It\u2019s calm — reel!', run: '⚠ IT\u2019S RUNNING — let go!',
    jump: '⚠ IT JUMPS — let go!', tired: 'It\u2019s tiring — reel it in!' }[f.state];
  const stateCol = f.state === 'run' || f.state === 'jump' ? '#ff9a7a' : '#8fd0a8';
  text(ctx, `${f.sp.name} · ~${f.kg.toFixed(1)} kg`, bx, by - 36, 21, INK, 'left', 900);
  text(ctx, stateLabel, bx + bw, by - 36, 21, stateCol, 'right', 900);
  // Tension track: green band 34–78, amber to snap, red past it
  const scale = bw / (snap * 1.08);
  rr(ctx, bx, by - 16, bw, 30, 10); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.fillStyle = 'rgba(87,184,120,0.85)';
  ctx.fillRect(bx + 34 * scale, by - 16, (78 - 34) * scale, 30);
  ctx.fillStyle = 'rgba(255,179,92,0.8)';
  ctx.fillRect(bx + 78 * scale, by - 16, (snap - 78) * scale, 30);
  ctx.fillStyle = 'rgba(228,87,46,0.95)';
  ctx.fillRect(bx + snap * scale, by - 16, bw - snap * scale, 30);
  const tx = bx + Math.min(f.tension, snap * 1.08) * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(tx, by - 24); ctx.lineTo(tx - 9, by - 40); ctx.lineTo(tx + 9, by - 40);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2.5, by - 16, 5, 30);
  text(ctx, 'TENSION', bx + 4, by - 1, 15, '#0d2634', 'left', 900);
  text(ctx, 'SNAP!', bx + bw - 6, by - 1, 15, '#ffffff', 'right', 900);
  if (f.slackT > 0.7) text(ctx, '⚠ SLACK LINE — the hook is working loose!', 640, by + 30, 18, '#ffb35c', 'center', 900);
  // Stamina + distance
  text(ctx, 'Fish stamina', bx, by + 34, 16, DIM, 'left', 700);
  bar(ctx, bx + 118, by + 26, 240, 15, Math.max(0, f.stamina) / 100, '#57b8a2');
  text(ctx, 'Distance', bx + 386, by + 34, 16, DIM, 'left', 700);
  bar(ctx, bx + 466, by + 26, 154, 15, 1 - f.distance / 46, ACCENT);
  text(ctx, `${Math.max(0, f.distance).toFixed(0)} m`, bx + bw, by + 58, 15, DIM, 'right', 700);
}

// ---- Title --------------------------------------------------------------------
export function drawTitle(ctx, g, t) {
  ctx.save();
  const vg = ctx.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(6,24,38,0.42)'); vg.addColorStop(0.55, 'rgba(6,24,38,0.08)');
  vg.addColorStop(1, 'rgba(6,24,38,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(8,34,48,0.8)';
  ctx.strokeText('LANTERNTIDE', 640, 168);
  const tg = ctx.createLinearGradient(0, 110, 0, 200);
  tg.addColorStop(0, '#ffe9a3'); tg.addColorStop(1, '#e8a83c');
  ctx.fillStyle = tg; ctx.fillText('LANTERNTIDE', 640, 168);
  text(ctx, 'One day, four waters, twelve species. Read the fish, feather the line.', 640, 216, 24, '#ffffff', 'center', 700);
  panel(ctx, 336, 248, 608, 196, 0.9);
  const rows = [
    ['🎯 Aim & cast', 'mouse aims, hold + release sets power'],
    ['👀 Watch', 'nibbles lie — strike on the big splash'],
    ['🎣 Fight', 'reel the calm, release the run, mind tension'],
    ['🛒 Grow', 'sell the creel, buy gear, chase legends'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 372, 284 + i * 40, 20, ACCENT, 'left', 900);
    text(ctx, b, 548, 284 + i * 40, 18, INK, 'left', 600);
  });
  button(ctx, 490, 472, 300, 64, '▶  Start fishing', 'start', { primary: true, size: 27 });
  text(ctx, `Collection ${g.collection.size}/12 species · M map · B shop · L log · H help`, 640, 566, 18, DIM, 'center', 600);
  ctx.restore();
}

// ---- Landed card + the day's log ----------------------------------------------
export function drawLanded(ctx, g, t) {
  if (g.mode !== 'landed' || !g.landed) return;
  const c = g.landed, pop = Math.min(1, (g.landedT || 0) * 3.2);
  ctx.save();
  ctx.fillStyle = 'rgba(6,24,38,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.translate(640, 400); ctx.scale(0.86 + pop * 0.14, 0.86 + pop * 0.14); ctx.translate(-640, -400);
  panel(ctx, 168, 128, 944, 520, 0.96);
  text(ctx, c.perfect ? '✦ PERFECT CATCH! ✦' : '🎣 CAUGHT!', 440, 164, 37, ACCENT, 'center', 900);
  // The fish, big, in a sunlit pool disc
  const disc = ctx.createRadialGradient(440, 344, 20, 440, 344, 168);
  disc.addColorStop(0, '#bfe8f2'); disc.addColorStop(1, '#2e7d86');
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(440, 344, 152, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = RARITY[c.sp.rarity].color; ctx.lineWidth = 5; ctx.stroke();
  drawFish(ctx, c.sp, 440, 344 + Math.sin(t * 2.4) * 7, 264, 1, { wiggle: t * 6, mouthOpen: true });
  text(ctx, c.sp.name, 440, 536, 38, INK, 'center', 900);
  text(ctx, `${RARITY[c.sp.rarity].label} · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`, 440, 578, 22, RARITY[c.sp.rarity].color, 'center', 800);
  if (c.isNew) {
    rr(ctx, 356, 202, 168, 34, 17); ctx.fillStyle = '#e4572e'; ctx.fill();
    text(ctx, 'NEW SPECIES!', 440, 220, 18, '#fff', 'center', 900);
  }
  // Right: the day's log so far — what the day is worth
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(688, 160); ctx.lineTo(688, 612); ctx.stroke();
  text(ctx, `📖 Today's log — Day ${g.day}`, 716, 176, 25, ACCENT, 'left', 900);
  const rows = g.creel.slice(-7);
  rows.forEach((r, i) => {
    const y = 222 + i * 44;
    drawFish(ctx, r.sp, 752, y, 64, 1, { wiggle: t * 5 + i });
    text(ctx, r.sp.name, 800, y - 9, 19, INK, 'left', 800);
    text(ctx, `${r.kg.toFixed(2)} kg`, 800, y + 13, 15.5, DIM, 'left', 600);
    text(ctx, `${r.value} 🪙`, 1084, y, 19, ACCENT, 'right', 900);
  });
  if (!rows.length) text(ctx, 'The creel is empty…', 716, 230, 19, DIM);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(716, 540); ctx.lineTo(1084, 540); ctx.stroke();
  text(ctx, `${g.creel.length} fish in the creel`, 716, 568, 20, INK, 'left', 800);
  text(ctx, `worth ${g.creelWorth} coins`, 1084, 568, 22, ACCENT, 'right', 900);
  text(ctx, `Collection ${g.collection.size}/12 · sell in the shop (B)`, 716, 602, 16.5, DIM, 'left', 600);
  ctx.restore();
  button(ctx, 800, 664, 300, 56, 'Keep fishing  ▶', 'continue', { primary: true, size: 23 });
}

// ---- Panels: map / shop / log / help / day end --------------------------------
function panelShell(ctx, title, sub) {
  ctx.fillStyle = 'rgba(6,24,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 118, 96, 1044, 608, 0.97);
  text(ctx, title, 158, 142, 38, ACCENT, 'left', 900);
  if (sub) text(ctx, sub, 158, 180, 19, DIM, 'left', 600);
  button(ctx, 1058, 118, 64, 48, '✕', 'close', { size: 24 });
}

export function drawMap(ctx, g, t) {
  panelShell(ctx, '🗺 Choose your water', `Travelling takes 30 minutes · now ${clockLabel(g.clock)} (${PHASES[g.phase].label}) · different fish bite at dawn, noon, dusk and night`);
  SPOTS.forEach((s, i) => {
    const x = 158 + (i % 2) * 508, y = 212 + Math.floor(i / 2) * 216, w = 476, h = 192;
    const here = i === g.spot;
    rr(ctx, x, y, w, h, 16);
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, s.hillFar); grad.addColorStop(0.52, s.hill);
    grad.addColorStop(0.54, s.water[0]); grad.addColorStop(1, s.water[1]);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = here ? ACCENT : 'rgba(255,255,255,0.35)'; ctx.lineWidth = here ? 4 : 1.8; ctx.stroke();
    // mini fish silhouettes of what bites here now
    const pool = SPECIES.filter(sp => sp.spots.includes(s.id) && sp.times.includes(g.phase));
    pool.slice(0, 3).forEach((sp, k) =>
      drawFish(ctx, sp, x + 92 + k * 132, y + 126 + (k % 2) * 20, 86, k % 2 ? -1 : 1, { wiggle: t * 5 + k * 2 }));
    text(ctx, s.name, x + 22, y + 34, 28, '#ffffff', 'left', 900);
    text(ctx, here ? '● you are here' : `press ${i + 1} / click to travel`, x + w - 20, y + 34, 17, here ? ACCENT : '#eaf4f8', 'right', 800);
    // wrap blurb by hand: two lines max
    text(ctx, s.blurb, x + 22, y + 70, 16.5, 'rgba(255,255,255,0.92)', 'left', 600);
    text(ctx, pool.length ? `Biting now: ${pool.map(p => p.name).join(' · ')}` : 'Quiet right now…',
      x + 22, y + h - 18, 15.5, '#ffe9a3', 'left', 700);
    if (!here) buttons.push({ x, y, w, h, action: `travel:${i}` });
  });
  const phases = ['dawn', 'morning', 'noon', 'dusk', 'night'];
  phases.forEach((p, i) => {
    const x = 300 + i * 148;
    rr(ctx, x, 652, 132, 36, 18);
    ctx.fillStyle = p === g.phase ? '#e8a83c' : 'rgba(255,255,255,0.12)'; ctx.fill();
    text(ctx, `${['🌅', '☀', '🌞', '🌇', '🌙'][i]} ${PHASES[p].label}`, x + 66, 671, 17,
      p === g.phase ? '#3a2a10' : INK, 'center', 800);
  });
}

export function drawShop(ctx, g, t) {
  panelShell(ctx, '🛒 The Tackle Shop', `Coins ${g.coins} · creel ${g.creel.length} fish worth ${g.creelWorth} · gear changes the cast, the snap limit and what bites`);
  button(ctx, 742, 118, 300, 52, g.creel.length ? `Sell creel for ${g.creelWorth} 🪙` : 'Creel is empty',
    'sell', { primary: !!g.creel.length, disabled: !g.creel.length, size: 21 });
  const kinds = [['rod', '🎣 Rod', 'cast reach + tension control'],
                 ['line', '🧵 Line', 'how much tension before it snaps'],
                 ['lure', '✨ Lure', 'bite speed + rare-fish pull']];
  kinds.forEach(([kind, title, sub], col) => {
    const x = 158 + col * 344, w = 312;
    text(ctx, title, x, 226, 26, INK, 'left', 900);
    text(ctx, sub, x, 256, 15.5, DIM, 'left', 600);
    GEAR[kind].forEach((item, tier) => {
      const y = 282 + tier * 96, owned = tier <= g.gear[kind], current = tier === g.gear[kind];
      const next = tier === g.gear[kind] + 1;
      rr(ctx, x, y, w, 84, 14);
      ctx.fillStyle = current ? 'rgba(232,168,60,0.24)' : 'rgba(255,255,255,0.07)'; ctx.fill();
      ctx.strokeStyle = current ? ACCENT : 'rgba(255,255,255,0.2)'; ctx.lineWidth = current ? 2.6 : 1.4; ctx.stroke();
      text(ctx, item.name, x + 18, y + 24, 21, current ? ACCENT : INK, 'left', 900);
      text(ctx, item.note, x + 18, y + 54, 15, DIM, 'left', 600);
      if (current) text(ctx, 'EQUIPPED', x + w - 16, y + 24, 15, ACCENT, 'right', 900);
      else if (owned) text(ctx, 'owned', x + w - 16, y + 24, 15, DIM, 'right', 700);
      else if (next) {
        const afford = g.coins >= item.cost;
        button(ctx, x + w - 118, y + 12, 102, 40, `${item.cost} 🪙`, `buy:${kind}`,
          { primary: afford, disabled: !afford, size: 19 });
      } else text(ctx, `${item.cost} 🪙`, x + w - 16, y + 24, 17, DIM, 'right', 800);
    });
  });
}

export function drawLog(ctx, g, t) {
  panelShell(ctx, "📖 Angler's Log", `Day ${g.day} · ${g.creel.length} fish in the creel worth ${g.creelWorth} coins · ${g.totalCaught} landed all-time · collection ${g.collection.size}/12`);
  // Left: today's catches
  text(ctx, "Today's catch", 158, 224, 24, ACCENT, 'left', 900);
  if (!g.creel.length) text(ctx, 'Nothing yet. The water is waiting.', 158, 262, 18, DIM, 'left', 600);
  g.creel.slice(-8).forEach((r, i) => {
    const y = 262 + i * 46;
    drawFish(ctx, r.sp, 200, y, 70, 1, { wiggle: t * 5 + i });
    text(ctx, r.sp.name, 252, y - 9, 19, INK, 'left', 800);
    text(ctx, `${r.kg.toFixed(2)} kg · ${r.spot}`, 252, y + 13, 15, DIM, 'left', 600);
    text(ctx, `${r.value} 🪙`, 560, y, 19, ACCENT, 'right', 900);
  });
  if (g.creel.length) {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(158, 640); ctx.lineTo(560, 640); ctx.stroke();
    text(ctx, 'Day\u2019s worth', 158, 666, 21, INK, 'left', 900);
    text(ctx, `${g.creelWorth} coins`, 560, 666, 24, ACCENT, 'right', 900);
  }
  // Right: species collection
  text(ctx, 'Species collection', 620, 224, 24, ACCENT, 'left', 900);
  SPECIES.forEach((sp, i) => {
    const x = 620 + (i % 3) * 176, y = 252 + Math.floor(i / 3) * 112;
    const found = g.collection.has(sp.id);
    rr(ctx, x, y, 162, 98, 13);
    ctx.fillStyle = found ? 'rgba(46,125,134,0.4)' : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = found ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.8; ctx.stroke();
    drawFish(ctx, sp, x + 81, y + 36, 104, 1, { wiggle: t * 4 + i, silhouette: !found });
    text(ctx, found ? sp.name : '???', x + 81, y + 74, 15.5, found ? INK : DIM, 'center', 800);
    if (found) text(ctx, `best ${g.best[sp.id].toFixed(2)} kg`, x + 81, y + 90, 13, RARITY[sp.rarity].color, 'center', 700);
  });
}

export function drawHelp(ctx) {
  panelShell(ctx, '🎣 How to fish', 'Keyboard and mouse both work. Sound starts on your first click; 🔊 toggles it.');
  HELP_LINES.forEach(([a, b], i) => {
    const y = 244 + i * 58;
    rr(ctx, 158, y - 24, 964, 48, 12);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(46,125,134,0.28)'; ctx.fill();
    text(ctx, a, 182, y, 21, ACCENT, 'left', 900);
    text(ctx, b, 330, y, 19, INK, 'left', 600);
  });
}

export function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(6,24,38,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 130, 600, 500, 0.97);
  text(ctx, `🌙 Day ${g.day} is done`, 640, 196, 42, ACCENT, 'center', 900);
  const worth = g.creelWorth + (g.soldToday || 0);
  const rows = [
    ['Fish landed today', `${g.creel.length + (g.soldCount || 0)}`],
    ['Still in the creel', `${g.creel.length} fish · ${g.creelWorth} coins`],
    ['The day was worth', `${worth} coins`],
    ['Coins in pocket', `${g.coins}`],
    ['Species collection', `${g.collection.size} / 12`],
    ['Quests finished', `${g.quests.filter(q => q.done).length} / ${g.quests.length}`],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 412, 262 + i * 48, 21, DIM, 'left', 700);
    text(ctx, b, 868, 262 + i * 48, 22, INK, 'right', 900);
  });
  text(ctx, 'The creel sells itself overnight. Gear and collection carry on.', 640, 566, 17, DIM, 'center', 600);
  button(ctx, 490, 584, 300, 58, `▶  Start Day ${g.day + 1}`, 'nextday', { primary: true, size: 24 });
}

export function drawOverlay(ctx, g, t) {
  if (g.overlay === 'map') drawMap(ctx, g, t);
  else if (g.overlay === 'shop') drawShop(ctx, g, t);
  else if (g.overlay === 'log') drawLog(ctx, g, t);
  else if (g.overlay === 'help') drawHelp(ctx);
}
