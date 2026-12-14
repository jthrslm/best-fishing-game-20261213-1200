// fishing.js — the rules of Lanterntide: the day clock, casting, nibbles
// and the bite, the tension fight, landing, quests, gear and the creel.
// One clear job: game state and how it changes. Drawing lives elsewhere.

import { SPECIES, RARITY, SPOTS, GEAR, QUEST_POOL } from './data.js';
import { sfx } from './audio.js';

export const CAST_MIN_X = 400, CAST_MAX_X = 1190;

export function phaseAt(hour) {
  if (hour < 8) return 'dawn';
  if (hour < 11.5) return 'morning';
  if (hour < 16) return 'noon';
  if (hour < 19.5) return 'dusk';
  return 'night';
}

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(particles) {
    this.fx = particles;
    this.mode = 'title';            // title|aim|charge|cast|wait|bite|fight|landed|dayend
    this.overlay = null;            // null|map|shop|log|help
    this.day = 1; this.clock = 6.4; // 06:00 → 22:00, about 8 real minutes
    this.coins = 40;
    this.gear = { rod: 0, line: 0, lure: 0 };
    this.collection = new Set(); this.best = {};
    this.totalCaught = 0;
    this.spot = 0; this.aimX = 860; this.power = 0; this.powerDir = 1;
    this.banner = null; this.bannerT = 0;
    this.shadows = [];
    this.newDay(true);
    this.seedShadows();
  }

  get spotDef() { return SPOTS[this.spot]; }
  get phase() { return phaseAt(this.clock); }
  get rod() { return GEAR.rod[this.gear.rod]; }
  get line() { return GEAR.line[this.gear.line]; }
  get lure() { return GEAR.lure[this.gear.lure]; }
  get creelWorth() { return this.creel.reduce((s, c) => s + c.value, 0); }
  get maxCastX() { return CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * Math.min(1, this.rod.cast); }

  newDay(first = false) {
    if (!first) { this.day++; this.clock = 6.4; }
    this.creel = []; this.soldToday = 0; this.soldCount = 0; this.spotsVisited = new Set([this.spot]);
    this.perfectToday = 0; this.mode = first ? 'title' : 'aim'; this.overlay = null;
    const pool = [...QUEST_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    this.quests = pool.map(q => ({ ...q, done: false }));
    this.seedShadows();
  }

  seedShadows() {
    this.shadows = [];
    const pool = this.pool();
    for (let i = 0; i < 7; i++) {
      const sp = pool[Math.floor(Math.random() * pool.length)] || SPECIES[0];
      this.shadows.push({ sp, x: rand(420, 1220), y: rand(420, 680),
        dir: Math.random() < 0.5 ? -1 : 1, speed: rand(16, 42) * sp.speed,
        len: rand(56, 104), wig: rand(0, 9), homeY: 0 });
      this.shadows[i].homeY = this.shadows[i].y;
    }
  }

  // Species that bite here, now. Far casts and glow lures tilt it rare.
  pool() {
    const phase = this.phase, spotId = this.spotDef.id;
    let pool = SPECIES.filter(s => s.spots.includes(spotId) && s.times.includes(phase));
    if (!pool.length) pool = SPECIES.filter(s => s.spots.includes(spotId));
    return pool;
  }

  pickSpecies(depthFrac) {
    const pool = this.pool();
    let total = 0;
    const weights = pool.map(sp => {
      const w = RARITY[sp.rarity].weight
        * Math.pow(this.lure.rare, sp.rarity)
        * Math.pow(0.55 + depthFrac * 1.15, sp.rarity);
      total += w; return w;
    });
    let roll = Math.random() * total;
    for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
    return pool[0];
  }

  say(text, sub = '', secs = 2.6) { this.banner = { text, sub }; this.bannerT = secs; }

  // ---- casting ------------------------------------------------------------
  startCharge() {
    if (this.mode !== 'aim' || this.overlay) return;
    this.mode = 'charge'; this.power = 0; this.powerDir = 1;
  }

  releaseCast() {
    if (this.mode !== 'charge') return;
    const frac = this.power / 100;
    this.castX = CAST_MIN_X + frac * (this.maxCastX - CAST_MIN_X);
    this.castFrac = frac;
    this.mode = 'cast'; this.castT = 0;
    this.lurePos = { x: 470, y: 150 };
    sfx.cast();
  }

  landLure() {
    this.mode = 'wait';
    this.bobberX = this.castX;
    this.candidate = this.pickSpecies(this.castFrac);
    this.nibblesLeft = Math.floor(rand(0, 3.4));
    this.waitT = rand(2.2, 5.2) / this.lure.bite;
    this.nibbleT = 0; this.dip = 0;
    this.fx.splash(this.bobberX, 336, 0.8);
    this.fx.ring(this.bobberX, 338, 1);
    sfx.plop();
    const depth = this.castFrac > 0.78 ? 'Deep water. Something big could be down there.'
      : this.castFrac > 0.45 ? 'A good cast. Watch the shadows circle.'
      : 'Shallow water. Small fish, quick bites.';
    this.say('Line in the water', depth, 2.2);
  }

  // ---- the bite -------------------------------------------------------------
  strike() {
    if (this.mode === 'wait') { // struck at a nibble: the fish bolts
      this.fx.splash(this.bobberX, 336, 1.1); sfx.miss();
      this.say('Too soon!', 'That was only a nibble. Wait for the big splash.', 2.4);
      this.mode = 'aim'; this.seedShadows();
      return;
    }
    if (this.mode !== 'bite') return;
    const perfect = this.biteT > 0.52; // struck in the first beat of the window
    this.startFight(perfect);
  }

  startFight(perfect) {
    const sp = this.candidate;
    const sizeRoll = Math.pow(Math.random(), 1.6);
    const kg = +(sp.kg[0] + sizeRoll * (sp.kg[1] - sp.kg[0])).toFixed(2);
    const value = Math.max(3, Math.round(sp.value * (0.6 + sizeRoll * 1.6)));
    this.fight = {
      sp, kg, value, perfect,
      distance: 9 + this.castFrac * 30,
      stamina: perfect ? 80 : 100,
      tension: perfect ? 46 : 34,
      state: 'calm', stateT: rand(1.2, 2.2),
      x: this.bobberX, y: 430, slackT: 0, reelTickT: 0, jumpT: 0,
    };
    if (perfect) { this.perfectToday++; this.fx.text(this.bobberX, 268, 'PERFECT HOOK!', '#ffd76a', 34); }
    this.mode = 'fight';
    this.fx.splash(this.bobberX, 336, 1.7);
    sfx.hook();
    this.say('Hooked!', 'Hold to reel. Let go when it runs.', 2.0);
    this.checkQuests();
  }

  // ---- the fight: read the fish, feather the tension -----------------------
  updateFight(dt, held) {
    const f = this.fight, sp = f.sp;
    f.stateT -= dt;
    if (f.stateT <= 0) this.nextFishState();
    const ctrl = this.rod.control;
    if (held) {
      const rise = { calm: 15, run: 36, jump: 48, tired: 6 }[f.state] * sp.strength / ctrl;
      f.tension += rise * dt;
      const pull = { calm: 3.6, run: 0.55, jump: 1.1, tired: 5.6 }[f.state];
      f.distance -= pull * (0.75 + ctrl * 0.28) * dt;
      f.reelTickT -= dt;
      if (f.reelTickT <= 0) { sfx.reelTick(f.tension); f.reelTickT = clamp(0.16 - f.tension / 900, 0.05, 0.16); }
      if (f.tension > 84 && Math.random() < dt * 3) sfx.strain();
    } else {
      f.tension -= 34 * dt;
      f.distance += (f.state === 'run' ? 3.4 * sp.strength : f.state === 'jump' ? 1.4 : 0.45) * dt;
    }
    f.tension = clamp(f.tension, 0, 220);
    f.distance = clamp(f.distance, 0, 46);
    // Stamina drains fastest with tension held in the green band.
    const inGreen = f.tension >= 34 && f.tension <= 78;
    if (inGreen) f.stamina -= (6.5 + f.tension / 9) * dt / Math.sqrt(sp.strength);
    else if (f.tension < 12) f.stamina = Math.min(100, f.stamina + 2.4 * dt);
    else f.stamina -= 2.2 * dt;
    // Slack line lets the hook work loose.
    if (f.tension < 5) { f.slackT += dt; if (f.slackT > 2.4) return this.loseFish('The hook slipped free', 'Keep some tension on the line — feather it, never drop it.'); }
    else f.slackT = Math.max(0, f.slackT - dt * 2);
    if (f.tension >= this.line.snap) return this.loseFish('The line snapped!', 'When it runs or jumps, let go and let it tire.');
    if (f.distance >= 45.5) return this.loseFish('It reached the deep and shook free', 'Reel during the calm, rest during the run.');
    // Where the fish is drawn: distance → x, state → depth.
    const targetX = 352 + (f.distance / 46) * 830;
    let targetY = f.state === 'run' ? 590 : f.state === 'tired' ? 392 : 468;
    if (f.state === 'jump') {
      f.jumpT += dt / 0.85;
      targetY = 336 - Math.sin(Math.min(1, f.jumpT) * Math.PI) * 128;
      if (f.jumpT >= 1 && !f.splashed) { f.splashed = true; this.fx.splash(f.x, 336, 1.6); sfx.splash(1.2); }
    }
    f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
    f.y += (targetY - f.y) * Math.min(1, dt * (f.state === 'jump' ? 9 : 2.4));
    if (f.state === 'run' && Math.random() < dt * 6) this.fx.ring(f.x, 338, 0.8);
    if (f.distance <= 2.2 || f.stamina <= 0 && f.distance <= 9) this.landFish();
  }

  nextFishState() {
    const f = this.fight, sp = f.sp;
    const tired = f.stamina < 32;
    const roll = Math.random();
    if (tired && roll < 0.62) { f.state = 'tired'; f.stateT = rand(1.6, 2.8); }
    else if (roll < sp.jump * 0.55 && f.distance < 30) {
      f.state = 'jump'; f.stateT = 0.9; f.jumpT = 0; f.splashed = false;
      this.fx.splash(f.x, 336, 1.3); sfx.splash(1);
    } else if (roll < 0.34 + sp.strength * 0.22) { f.state = 'run'; f.stateT = rand(1.1, 2.1) * sp.speed; }
    else { f.state = 'calm'; f.stateT = rand(1.5, 3.0); }
  }

  landFish() {
    const f = this.fight;
    const catchRec = { sp: f.sp, kg: f.kg, value: f.value, perfect: f.perfect, spot: this.spotDef.name };
    this.creel.push(catchRec); this.totalCaught++;
    const isNew = !this.collection.has(f.sp.id);
    this.collection.add(f.sp.id);
    if (!this.best[f.sp.id] || f.kg > this.best[f.sp.id]) this.best[f.sp.id] = f.kg;
    this.landed = { ...catchRec, isNew };
    this.mode = 'landed'; this.landedT = 0;
    this.fx.splash(352, 336, 1.9);
    this.fx.sparkle(420, 300, RARITY[f.sp.rarity].color, 22);
    this.fx.text(430, 238, `+${f.value} coins of fish`, '#ffd76a', 30);
    sfx.landed(f.sp.rarity);
    this.checkQuests();
  }

  loseFish(title, tip) {
    sfx.snap(); this.fx.splash(this.fight.x, 336, 1.4);
    this.say(title, tip, 3.2);
    this.mode = 'aim'; this.fight = null; this.seedShadows();
  }

  // ---- economy & quests -------------------------------------------------------
  metric(name) {
    switch (name) {
      case 'catches': return this.creel.length;
      case 'rare': return this.creel.filter(c => c.sp.rarity >= 2).length;
      case 'worth': return this.creelWorth;
      case 'heavy': return this.creel.filter(c => c.kg > 3).length;
      case 'spots': return this.spotsVisited.size;
      case 'perfect': return this.perfectToday;
      default: return 0;
    }
  }

  checkQuests() {
    for (const q of this.quests) {
      if (!q.done && this.metric(q.metric) >= q.goal) {
        q.done = true; this.coins += q.reward;
        this.fx.text(640, 150, `Quest done: ${q.text}  +${q.reward}`, '#8fd0a8', 27);
        sfx.quest();
      }
    }
  }

  sellCreel() {
    if (!this.creel.length) return 0;
    const sum = this.creelWorth;
    this.coins += sum; this.soldToday = (this.soldToday || 0) + sum; this.soldCount = (this.soldCount || 0) + this.creel.length;
    this.creel = []; sfx.coin();
    return sum;
  }

  buy(kind) {
    const tier = this.gear[kind] + 1;
    if (tier >= GEAR[kind].length) return false;
    const item = GEAR[kind][tier];
    if (this.coins < item.cost) { sfx.miss(); return false; }
    this.coins -= item.cost; this.gear[kind] = tier; sfx.buy();
    this.say(`Bought the ${item.name}`, item.note, 2.4);
    return true;
  }

  travel(idx) {
    if (idx === this.spot || this.mode === 'fight') return;
    this.spot = idx; this.spotsVisited.add(idx);
    this.clock = Math.min(21.9, this.clock + 0.5);
    this.mode = 'aim'; this.overlay = null;
    this.seedShadows(); this.checkQuests();
    this.say(this.spotDef.name, this.spotDef.blurb, 3.0);
  }

  // ---- per-frame update -------------------------------------------------------
  update(dt, held) {
    if (this.bannerT > 0) this.bannerT -= dt;
    // Ambient shadow fish always drift.
    for (const s of this.shadows) {
      s.wig += dt * (4 + s.speed * 0.06);
      if (this.mode === 'wait' || this.mode === 'bite') {
        // One curious fish noses toward the bobber; the rest keep off.
        const curious = s === this.shadows[0];
        const tx = curious ? this.bobberX - 46 : s.x, ty = curious ? 408 : s.homeY;
        s.x += clamp(tx - s.x, -1, 1) * s.speed * 1.5 * dt;
        s.y += clamp(ty - s.y, -1, 1) * 26 * dt;
        s.dir = tx >= s.x ? 1 : -1;
      } else {
        s.x += s.dir * s.speed * dt;
        s.y = s.homeY + Math.sin(s.wig * 0.35) * 16;
        if (s.x > 1260) s.dir = -1;
        if (s.x < 380) s.dir = 1;
      }
    }
    if (this.mode === 'title' || this.mode === 'dayend' || this.overlay) return;
    // The day clock: 16 hours in about 8 minutes, slower mid-fight.
    this.clock += dt * (16 / 480) * (this.mode === 'fight' ? 0.45 : 1);
    if (this.clock >= 22 && this.mode !== 'fight' && this.mode !== 'landed') {
      this.mode = 'dayend'; sfx.dayEnd(); return;
    }
    switch (this.mode) {
      case 'charge':
        this.power += this.powerDir * dt * 118;
        if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        break;
      case 'cast': {
        this.castT += dt / 0.85;
        const u = Math.min(1, this.castT);
        const x0 = 468, y0 = 142;
        this.lurePos.x = x0 + (this.castX - x0) * u;
        this.lurePos.y = y0 + (336 - y0) * u - Math.sin(u * Math.PI) * (150 + this.castFrac * 90);
        if (u >= 1) this.landLure();
        break;
      }
      case 'wait': {
        this.dip = Math.max(0, this.dip - dt * 26);
        this.waitT -= dt;
        if (this.waitT <= 0) {
          if (this.nibblesLeft > 0) { // a nibble: small dip, soft blip, do not strike
            this.nibblesLeft--; this.dip = 7;
            this.fx.ring(this.bobberX, 338, 0.55); sfx.nibble();
            this.waitT = rand(0.9, 2.0) / this.lure.bite;
          } else { // the real bite
            this.mode = 'bite'; this.biteT = 0.85; this.dip = 20;
            this.shadows[0].sp = this.candidate;
            this.fx.splash(this.bobberX, 336, 1.8);
            this.fx.text(this.bobberX, 252, '!', '#ffd76a', 64);
            sfx.bite();
          }
        }
        break;
      }
      case 'bite':
        this.dip = 20 + Math.sin(this.biteT * 40) * 3;
        this.biteT -= dt;
        if (this.biteT <= 0) {
          sfx.miss(); this.fx.splash(this.bobberX, 336, 1.2);
          this.say('It got away…', 'Strike on the splash, not the nibble.', 2.4);
          this.mode = 'aim'; this.seedShadows();
        }
        break;
      case 'fight': this.updateFight(dt, held); break;
      case 'landed': this.landedT += dt; break;
    }
  }
}
