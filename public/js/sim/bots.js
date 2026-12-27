// Boty: proste, ale potrafią wracać na arenę, unikać i grać pod cel trybu.
const OUT = { x: 0, y: 0, jump: false, att: false, spec: false, shield: false, ult: false, pj: 0, pa: 0, ps: 0, pd: 0, pu: 0 };
export function botThink(w, f) {
  const a = f.ai, o = { ...OUT }, lv = f.bot, r = () => w.rand();
  if (f.dead) return o;
  a.t = (a.t || 0) - 1;
  if (a.t <= 0) {
    a.t = [0, 26, 14, 7][lv] + r() * 10; a.dodge = r(); a.act = r(); a.jit = (r() - .5) * 50;
    let best = null, bs = 1e9; for (const q of w.fighters) { if (q.dead || q.out || w.same(f, q)) continue; let s = Math.hypot(q.x - f.x, (q.y - f.y) * 1.4) - q.dmg * 1.2 + (q === a.tg ? -90 : 0) + r() * 160; if (w.crown && w.crown.holder === q) s -= 700; if (s < bs) { bs = s; best = q; } } a.tg = best;
  }
  const main = w.plats.filter(p => !p.gone && p.solid && !p.owner);
  let near = null, nd = 1e9; for (const p of w.plats) if (!p.gone && !p.owner) { const d = Math.max(0, Math.abs(f.x - p.x) - p.w / 2) + Math.abs(f.y - p.y) * (p.y < f.y - 260 ? 2 : .5); if (d < nd) { nd = d; near = p; } }
  const below = w.plats.some(p => !p.gone && Math.abs(f.x + f.vx * 6 - p.x) < p.w / 2 && p.y >= f.y - 8);
  // Powrót nad platformę
  if (!f.ground && !below && near) {
    o.x = Math.sign(near.x - f.x) || 1; o.jump = true;
    if (f.vy > 1.5 || f.y > near.y + 20) { if (f.jumps > 0 && f.vy > 0) o.pj = 1; else if (!f.upUsed && f.vy > 1 && f.y > near.y - 90) { o.y = -1; o.ps = 1; o.x *= .8; } }
    return o;
  }
  let gx = null, gy = null, chase = true;
  if (w.zone) { gx = w.zone.x + (a.jit || 0); gy = w.zone.y; chase = Math.abs(f.x - gx) < w.zone.w / 2 + 40 && Math.abs(f.y - gy) < 90; }
  if (w.crown) { if (!w.crown.holder) { gx = w.crown.x; gy = w.crown.y; chase = false; } else if (w.crown.holder === f && a.tg) { const s = Math.sign(f.x - a.tg.x) || 1; gx = f.x + s * 300; if (Math.abs(gx) > 420 * w.arena.k) gx = -gx * .5; gy = f.y; chase = Math.abs(a.tg.x - f.x) < 80; } }
  if (w.potato && w.potato.holder && w.potato.holder !== f) { const h = w.potato.holder, s = Math.sign(f.x - h.x) || 1; if (Math.abs(f.x - h.x) < 330) { gx = f.x + s * 200; if (Math.abs(gx) > 440 * w.arena.k) gx = 0; gy = f.y; chase = a.act < .3; } }
  if (w.mode === 'zaraza' && !f.zombie && a.tg && Math.abs(a.tg.x - f.x) < 320) { gx = f.x + (Math.sign(f.x - a.tg.x) || 1) * 200; if (Math.abs(gx) > 460 * w.arena.k) gx = 0; gy = f.y; chase = Math.abs(a.tg.x - f.x) < 100 || a.act < .4; }
  if (w.ball) { const b = w.ball, dir = f.team === 0 ? 1 : -1; gx = b.x - dir * 34; gy = b.y + 30; chase = false; if (Math.hypot(b.x - f.x, b.y - f.y + 40) < 85) { if (a.act < .7 && f.act === 'free' && r() < .3) { o.pa = 1; o.x = dir; o.y = b.y < f.y - 70 ? -1 : 0; return o; } } }
  const it = lv > 1 && w.items.find(q => q.land && Math.abs(q.x - f.x) < 260 && Math.abs(q.y - f.y) < 60); if (it && gx == null) { gx = it.x; gy = it.y; }
  const t = a.tg; if (gx == null && t) { gx = t.x + (a.jit || 0) * .5; gy = t.y; } if (gx == null) gx = 0, gy = 0;
  const dx = gx - f.x, dy = gy - f.y;
  if (Math.abs(dx) > 26) o.x = Math.sign(dx) * (Math.abs(dx) > 90 ? 1 : .6);
  if (f.ground) { const p = f.ground, ahead = f.x + Math.sign(o.x) * 60; if (Math.abs(ahead - p.x) > p.w / 2) { const tgt = w.plats.some(q => q !== p && !q.gone && !q.owner && Math.abs(q.x - ahead - Math.sign(o.x) * 130) < q.w / 2 + 40 && q.y > f.y - 230); if (!tgt || (w.arena.id === 'pociag' && 0)) o.x = 0; else if (r() < .3) { o.pj = 1; o.jump = true; } } }
  if (dy < -70 && f.ground && r() < .09 * lv) { o.pj = 1; } if (dy < -70 && !f.ground && f.vy > 0 && f.jumps > 0 && r() < .1) o.pj = 1; if (f.vy < 0) o.jump = true;
  if (dy > 60 && f.ground && !f.ground.solid) o.y = 1;
  const danger = w.haz.some(h => h.on && Math.abs(h.x - f.x) < 190 && Math.abs(h.y - f.y + 40) < 110 && (h.vx || h.vy));
  if (danger && lv > 1 && r() < .12 * lv) { if (r() < .5) o.pj = 1; else o.pd = 1, o.shield = true; }
  if (f.act === 'shield') { o.shield = a.dodge < .7; if (t && Math.abs(t.x - f.x) < 60 && r() < .06) o.pa = 1; return o; }
  if (!t || f.act !== 'free') { if (f.act === 'normal' && f.mv && f.mv.d.charge) o.att = a.act < .35 && f.mv.ch < 30; if (f.st.freeze || f.st.bubble) o.pa = w.t % 6 === 0 ? 1 : 0; return o; }
  const tx = t.x - f.x, ty = t.y - f.y, ad = Math.abs(tx), busy = t.act === 'normal' || t.act === 'special';
  if (busy && ad < 120 && Math.abs(ty) < 90 && r() < .035 * lv * lv) { o.pd = 1; o.shield = true; if (r() < .3) o.x = -Math.sign(tx); else o.x = 0; return o; }
  if (f.ult >= 100 && ad < 420 && r() < .03 * lv) { o.pu = 1; o.x = Math.sign(tx); return o; }
  if (!chase && !(ad < 90)) return o;
  const rate = [0, .05, .13, .26][lv];
  if (ad < 78 * f.scale + 14 && Math.abs(ty) < 110 * f.scale && r() < rate) { o.pa = 1; if (ty < -60) o.y = -1, o.x = 0; else if (!f.ground && ty > 40) o.y = 1, o.x = 0; else if (a.act < .45) o.x = Math.sign(tx); else if (a.act < .6) { o.y = 1; o.x = 0; } else { o.x = Math.sign(tx) * .3; } return o; }
  if (ad > 100 && ad < 460 && Math.abs(ty) < 80 && r() < rate * .28) { o.ps = 1; o.y = 0; o.x = Math.sign(tx) * (a.act < .5 ? 1 : .32); if (f.x + Math.sign(tx) * 300 > 600 * w.arena.k || f.x + Math.sign(tx) * 300 < -600 * w.arena.k) o.x = Math.sign(tx) * .32; return o; }
  if (ad < 130 && Math.abs(ty) < 80 && r() < rate * .14) { o.ps = 1; o.y = 1; o.x = 0; }
  return o;
}
