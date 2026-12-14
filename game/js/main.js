// main.js — boots Lanterntide: canvas scaling, keyboard + mouse input,
// the render loop, and staged ?shot= scenes used for the entry screenshots.
// One clear job: wiring. Rules are in fishing.js, painting in scene/ui.

import { SPECIES, PHASES } from './data.js';
import { Game } from './fishing.js';
import { Particles } from './particles.js';
import { drawWorld, drawAngler, drawFish, drawLine, drawBobber, W, H, WATER_Y } from './scene.js';
import * as ui from './ui.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const fx = new Particles(); fx.seedMotes(W, H);
const g = new Game(fx);
let muted = false, held = false, paused = false, t = 0;
const shot = new URLSearchParams(location.search).get('shot');

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
addEventListener('resize', resize); resize();

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}

// ---- actions (buttons, keys and clicks all land here) -----------------------
function act(action) {
  initAudio();
  if (action === 'start') { g.mode = 'aim'; g.say(g.spotDef.name, g.spotDef.blurb, 3); sfx.ui(); }
  else if (action === 'continue') { g.mode = 'aim'; g.seedShadows(); sfx.ui(); }
  else if (action === 'nextday') { g.sellCreel(); g.newDay(); g.say(`Day ${g.day}`, 'Fresh quests, same water. Tight lines!', 3); }
  else if (action === 'close') { g.overlay = null; sfx.ui(); }
  else if (action === 'mute') { muted = toggleMute(); }
  else if (action === 'sell') { const sum = g.sellCreel(); if (sum) fx.text(640, 220, `Sold for ${sum} coins`, '#ffd76a', 32); }
  else if (action.startsWith('buy:')) g.buy(action.slice(4));
  else if (action.startsWith('travel:')) g.travel(+action.slice(7));
  else if (['map', 'shop', 'log', 'help'].includes(action)) {
    g.overlay = g.overlay === action ? null : action; sfx.ui();
  }
  announce();
}

function announce() {
  status.textContent = `${g.spotDef.name}, ${PHASES[g.phase].label}. ` +
    `${g.creel.length} fish in the creel worth ${g.creelWorth} coins. Mode: ${g.mode}.`;
}

function press() {
  initAudio();
  if (g.overlay || g.mode === 'title' || g.mode === 'dayend') return;
  if (g.mode === 'aim') g.startCharge();
  else if (g.mode === 'wait' || g.mode === 'bite') g.strike();
  else if (g.mode === 'landed' && g.landedT > 0.35) act('continue');
}

function release() {
  if (g.mode === 'charge') g.releaseCast();
}

canvas.addEventListener('pointermove', e => {
  const p = toGame(e);
  if (g.mode === 'aim' || g.mode === 'charge') g.aimX = Math.max(420, Math.min(1210, p.x));
});
canvas.addEventListener('pointerdown', e => {
  const p = toGame(e);
  const hit = [...ui.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { act(hit.action); return; }
  held = true; press();
});
addEventListener('pointerup', () => { held = false; release(); });

addEventListener('keydown', e => {
  if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
  initAudio();
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); held = true; press(); }
  else if (e.key === 'ArrowLeft') g.aimX = Math.max(420, g.aimX - 36);
  else if (e.key === 'ArrowRight') g.aimX = Math.min(1210, g.aimX + 36);
  else if (k === 'm') act('map');
  else if (k === 'b') act('shop');
  else if (k === 'l') act('log');
  else if (k === 'h') act('help');
  else if (k === 'p') paused = !paused;
  else if (e.key === 'Escape') g.overlay = null;
  else if (['1', '2', '3', '4'].includes(k) && g.overlay === 'map') act(`travel:${+k - 1}`);
  else if (e.key === 'Enter' && g.mode === 'title') act('start');
  else if (e.key === 'Enter' && g.mode === 'dayend') act('nextday');
});
addEventListener('keyup', e => {
  if (e.code === 'Space') { held = false; release(); }
});

// ---- staged scenes for screenshots (?shot=cover|catch|shop|map) -------------
// Real renders of the game's own code, posed at its best moments.
function stageShot(name) {
  const byId = id => SPECIES.find(s => s.id === id);
  const seedCreel = list => list.map(([id, kg, value]) =>
    ({ sp: byId(id), kg, value, perfect: false, spot: g.spotDef.name }));
  if (name === 'cover') { // dusk at the cove, a salmon running hard
    g.spot = 2; g.clock = 17.7; g.mode = 'fight'; g.coins = 186;
    g.creel = seedCreel([['perch', 1.21, 24], ['bass', 2.34, 58], ['mackerel', 0.92, 21], ['bass', 1.47, 39]]);
    g.collection = new Set(['perch', 'bass', 'mackerel', 'trout', 'minnow']);
    g.gear = { rod: 1, line: 1, lure: 1 };
    g.fight = { sp: byId('salmon'), kg: 4.62, value: 118, perfect: true, distance: 19,
      stamina: 46, tension: 69, state: 'run', stateT: 9, x: 716, y: 402, slackT: 0, reelTickT: 9, jumpT: 0 };
    g.say('Hooked!', 'A Copper Salmon — read the run, feather the line.', 99);
    fx.splash(716, WATER_Y, 1.8); fx.ring(716, WATER_Y + 2, 1.6);
  } else if (name === 'catch') { // an Ember Koi lands; the day's log beside it
    g.spot = 0; g.clock = 10.2; g.mode = 'landed'; g.landedT = 2; g.coins = 132;
    g.creel = seedCreel([['minnow', 0.32, 7], ['perch', 1.08, 22], ['trout', 1.64, 41],
      ['perch', 0.74, 15], ['koi', 2.41, 96]]);
    g.collection = new Set(['minnow', 'perch', 'trout', 'koi', 'bass']);
    g.best = { minnow: 0.32, perch: 1.08, trout: 1.64, koi: 2.41, bass: 2.1 };
    g.landed = { ...g.creel[4], isNew: true };
  } else if (name === 'shop') { // midday, creel to sell, gear to grow into
    g.spot = 2; g.clock = 12.6; g.mode = 'aim'; g.overlay = 'shop'; g.coins = 342;
    g.gear = { rod: 1, line: 1, lure: 1 };
    g.creel = seedCreel([['bass', 2.34, 58], ['mackerel', 1.12, 27], ['salmon', 3.08, 84], ['perch', 0.96, 19]]);
  } else if (name === 'map') { // night at the pier, lanternfish glowing
    g.spot = 3; g.clock = 20.4; g.mode = 'aim'; g.overlay = 'map'; g.coins = 268;
    g.creel = seedCreel([['eel', 0.88, 52], ['catfish', 3.4, 61], ['lantern', 1.72, 128]]);
    g.gear = { rod: 2, line: 1, lure: 2 };
  }
  g.seedShadows();
  if (name === 'map') g.shadows.forEach((s, i) => { s.sp = byId(i % 2 ? 'lantern' : 'eel'); });
  if (name === 'cover') g.shadows.forEach(s => { s.y += 130; s.homeY += 130; });
}
if (shot) stageShot(shot);

// ---- render -------------------------------------------------------------------
function draw() {
  const scale = canvas.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ui.buttons.length = 0;
  drawWorld(ctx, g.spotDef, PHASES[g.phase], t);
  // Ambient shadow fish (the curious one reveals itself at the bite)
  for (const s of g.shadows) {
    const reveal = (g.mode === 'bite' && s === g.shadows[0]);
    drawFish(ctx, s.sp, s.x, s.y, s.len, s.dir,
      { wiggle: s.wig, silhouette: !reveal, alpha: reveal ? 1 : 0.85 });
  }
  // Rod bend & swing from the action
  let bend = 0.08, swing = 0;
  if (g.mode === 'charge') { swing = -0.55 - g.power / 100 * 0.3; bend = 0.25; }
  if (g.mode === 'cast') { swing = -0.85 + Math.min(1, g.castT) * 1.5; bend = 0.4 * (1 - g.castT); }
  if (g.mode === 'fight' && g.fight) bend = Math.min(1, g.fight.tension / 95);
  if (g.mode === 'wait' || g.mode === 'bite') bend = 0.16 + (g.dip || 0) / 60;
  const { tip } = drawAngler(ctx, bend, swing, t, held);

  if (g.mode === 'cast' && g.lurePos) {
    drawLine(ctx, tip, g.lurePos.x, g.lurePos.y, 22, t);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(g.lurePos.x, g.lurePos.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(g.lurePos.x, g.lurePos.y + 3, 7, 0, Math.PI); ctx.fill();
  }
  if (g.mode === 'wait' || g.mode === 'bite') {
    const by = drawBobber(ctx, g.bobberX, WATER_Y + 2, g.dip || 0, t);
    drawLine(ctx, tip, g.bobberX, by - 16, g.mode === 'bite' ? 58 : 16, t);
    if (g.mode === 'bite') { // shrinking strike ring around the bobber
      const u = Math.max(0, g.biteT) / 0.85;
      ctx.strokeStyle = u > 0.62 ? '#ffd76a' : '#ff8a5c'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(g.bobberX, WATER_Y - 6, 26 + u * 66, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (g.mode === 'fight' && g.fight) {
    const f = g.fight;
    const len = 120 + Math.min(1, f.kg / 7) * 150;
    const dir = f.state === 'run' ? 1 : f.state === 'tired' ? -1 : (f.x > 640 ? 1 : -1);
    const tilt = f.state === 'jump' ? -0.5 : f.state === 'run' ? 0.14 : -0.05;
    drawFish(ctx, f.sp, f.x, f.y, len, dir, { wiggle: t * (f.state === 'tired' ? 4 : 11), tilt, mouthOpen: true });
    drawLine(ctx, tip, f.x + dir * len * 0.48, f.y - 2, f.tension, t);
    if (f.y < WATER_Y + 46 && Math.random() < 0.5) fx.ring(f.x, WATER_Y + 2, 0.7);
  }
  fx.draw(ctx, t);
  if (g.mode === 'title') { drawTitleScene(); return; }
  ui.drawHUD(ctx, g, muted);
  ui.drawBanner(ctx, g);
  ui.drawAimAndPower(ctx, g, t);
  ui.drawFightUI(ctx, g);
  ui.drawPrompt(ctx, g, t);
  if (paused) {
    ctx.fillStyle = 'rgba(6,24,38,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.font = '900 54px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#f7f1de';
    ctx.fillText('Paused — press P', 640, 400);
  }
  ui.drawLanded(ctx, g, t);
  if (g.mode === 'dayend') ui.drawDayEnd(ctx, g);
  ui.drawOverlay(ctx, g, t);
}

function drawTitleScene() {
  // A hero fish leaps behind the title card.
  const leap = Math.abs(Math.sin(t * 0.55));
  const fxPos = 1086 + Math.sin(t * 0.55) * 44, fy = WATER_Y - leap * 96;
  drawFish(ctx, SPECIES.find(s => s.id === 'koi'), fxPos, fy, 168, Math.cos(t * 0.55) > 0 ? 1 : -1,
    { wiggle: t * 9, tilt: -0.4 + leap * 0.5, mouthOpen: true });
  ui.drawTitle(ctx, g, t);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  t += dt;
  if (!paused) {
    if (shot) { // posed scenes: ambient life only, the moment holds still
      fx.update(dt, t);
      for (const s of g.shadows) { s.wig += dt * 5; s.x += s.dir * s.speed * 0.4 * dt; if (s.x > 1260) s.dir = -1; if (s.x < 380) s.dir = 1; }
      if (g.mode === 'fight' && g.fight) g.fight.y = 402 + Math.sin(t * 3.1) * 9;
    } else {
      g.update(dt, held);
      fx.update(dt, t);
    }
  }
  draw();
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
