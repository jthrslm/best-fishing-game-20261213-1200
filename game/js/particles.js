// particles.js — splashes, ripples, sparkles, floating catch text.
// One clear job: short-lived visual feedback that makes actions land.

export class Particles {
  constructor() { this.drops = []; this.rings = []; this.texts = []; this.motes = []; }

  splash(x, y, power = 1, color = '#eaf7ff') {
    const n = Math.round(16 * power);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const sp = (90 + Math.random() * 260) * power;
      this.drops.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 1.6 + Math.random() * 3.2, life: 0, ttl: 0.5 + Math.random() * 0.45, color });
    }
    this.ring(x, y, power);
  }

  ring(x, y, power = 1) {
    this.rings.push({ x, y, r: 6, vr: 46 * power + 22, life: 0, ttl: 1.1 });
    if (power > 1.2) this.rings.push({ x, y, r: 2, vr: 30 * power, life: -0.14, ttl: 1.2 });
  }

  sparkle(x, y, color = '#ffd76a', n = 18) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 130;
      this.drops.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        r: 1.4 + Math.random() * 2.6, life: 0, ttl: 0.7 + Math.random() * 0.6, color, star: true });
    }
  }

  text(x, y, str, color = '#ffffff', size = 26) {
    this.texts.push({ x, y, str, color, size, life: 0, ttl: 1.7 });
  }

  seedMotes(w, h) {
    this.motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 0.8 + Math.random() * 2.0, ph: Math.random() * Math.PI * 2, sp: 4 + Math.random() * 9,
    }));
  }

  update(dt, t) {
    for (const d of this.drops) {
      d.life += dt; d.vy += (d.star ? 130 : 760) * dt;
      d.x += d.vx * dt; d.y += d.vy * dt;
    }
    this.drops = this.drops.filter(d => d.life < d.ttl);
    for (const r of this.rings) { r.life += dt; if (r.life > 0) r.r += r.vr * dt; }
    this.rings = this.rings.filter(r => r.life < r.ttl);
    for (const tx of this.texts) { tx.life += dt; tx.y -= 34 * dt; }
    this.texts = this.texts.filter(tx => tx.life < tx.ttl);
    for (const m of this.motes) { m.x += Math.sin(t * 0.4 + m.ph) * 6 * dt + m.sp * dt * 0.4; if (m.x > 1300) m.x = -10; }
  }

  draw(ctx, t) {
    ctx.save();
    for (const m of this.motes) {
      ctx.globalAlpha = 0.10 + 0.08 * Math.sin(t * 1.3 + m.ph);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const r of this.rings) {
      if (r.life < 0) continue;
      ctx.globalAlpha = 0.55 * (1 - r.life / r.ttl);
      ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (const d of this.drops) {
      ctx.globalAlpha = Math.max(0, 1 - d.life / d.ttl);
      ctx.fillStyle = d.color;
      if (d.star) {
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.life * 5);
        ctx.fillRect(-d.r * 1.7, -d.r * 0.45, d.r * 3.4, d.r * 0.9);
        ctx.fillRect(-d.r * 0.45, -d.r * 1.7, d.r * 0.9, d.r * 3.4);
        ctx.restore();
      } else { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.textAlign = 'center';
    for (const tx of this.texts) {
      const a = tx.life < 0.15 ? tx.life / 0.15 : 1 - Math.max(0, tx.life - 1.15) / 0.55;
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.font = `800 ${tx.size}px "Trebuchet MS", system-ui, sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,30,44,0.75)';
      ctx.strokeText(tx.str, tx.x, tx.y);
      ctx.fillStyle = tx.color; ctx.fillText(tx.str, tx.x, tx.y);
    }
    ctx.restore();
  }
}
