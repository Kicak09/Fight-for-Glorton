// Zasady trybów. Każdy tryb: start, tick, ko(ofiara, sprawca), done -> wynik.
import { MODES } from '../data/modes.js';

const living = w => w.fighters.filter(f => !f.out);
const sides = w => { const s = new Set(); for (const f of living(w)) s.add(w.teams ? 't' + f.team : 'p' + f.id); return s; };
const score = (w, f, v) => { f.score += v; if (w.teams) w.teamScore[f.team] = (w.teamScore[f.team] || 0) + v; };
const timeUp = w => w.timeLeft <= 0;
const lead = w => {
  if (w.teams) { const v = Object.values(w.teamScore).sort((a, b) => b - a); return v.length < 2 || v[0] !== v[1]; }
  const v = w.fighters.map(f => f.score).sort((a, b) => b - a); return v.length < 2 || v[0] !== v[1];
};
// Remis po czasie: gramy dalej do pierwszego punktu (najwyżej 40 s).
const timed = w => { if (!timeUp(w)) return false; if (lead(w) || w.overtime > 2400) return true; if (!w.overtime) w.emit('warn', { text: 'DOGRYWKA!' }); w.overtime++; return false; };
const loseLife = f => { f.lives--; if (f.lives <= 0) { f.out = true; f.outAt = f.w.t; } };

export const RULES = {
  zycia: { ko(w, f, by) { loseLife(f); if (by && by !== f) by.score++; }, done: w => sides(w).size <= 1 || (w.t > 60 * 60 * 8) },
  czas: { ko(w, f, by) { if (by && by !== f && !(w.teams && by.team === f.team)) score(w, by, 1); else score(w, f, -1); }, done: timed },
  korona: {
    start(w) { w.crown = { holder: null, x: 0, y: -260, vy: 0 }; },
    tick(w) {
      const c = w.crown;
      if (c.holder && (c.holder.dead || c.holder.out)) { c.holder = null; c.x = 0; c.y = -330; c.vy = 0; w.emit('crown', { x: c.x, y: c.y }); }
      if (c.holder) { c.x = c.holder.x; c.y = c.holder.y - c.holder.h; if (w.t % 60 === 0) score(w, c.holder, 1); return; }
      c.vy = Math.min(5, c.vy + .2); const g = w.floorAt(c.x, c.y); c.y = Math.min(c.y + c.vy, g == null ? 1e9 : g - 14); if (c.y > 160) { c.y = -330; c.x = w.randSpawn().x; c.vy = 0; }
      for (const f of w.alive()) if (!f.hitstun && Math.abs(f.x - c.x) < 48 && c.y > f.y - f.h - 24 && c.y < f.y + 20 && !(f === c.last && w.t < c.lock)) { c.holder = f; w.emit('crown', { x: f.x, y: f.y, id: f.id }); break; }
    },
    hit(w, f, by, k) { const c = w.crown; if (c.holder === f && by && by !== f && k > 4) { c.holder = by.dead ? null : by; c.last = f; c.lock = w.t + 40; w.emit('crown', { x: by.x, y: by.y, id: by.id }); } },
    ko() {}, done: timed,
  },
  wzgorze: {
    start(w) { w.zone = null; w.moveZone(); },
    tick(w) {
      const z = w.zone; if (z.p) { z.x = z.p.x; z.y = z.p.y; }
      if (--z.life <= 0) w.moveZone();
      const inn = w.alive().filter(f => Math.abs(f.x - z.x) < z.w / 2 && f.y > z.y - 130 && f.y < z.y + 25);
      const s = new Set(inn.map(f => w.teams ? f.team : f.id)); z.busy = s.size > 1; z.owner = s.size === 1 ? inn[0] : null;
      if (z.owner && w.t % 45 === 0) { if (w.teams) { w.teamScore[z.owner.team] = (w.teamScore[z.owner.team] || 0) + 1; for (const f of inn) f.score++; } else z.owner.score++; w.emit('tick', { x: z.x, y: z.y }); }
    },
    ko() {}, done: timed,
  },
  bomba: {
    start(w) { w.potato = { holder: null, t: 0, max: 1, lock: 0 }; },
    tick(w) {
      const b = w.potato, al = w.alive();
      if (!b.holder || b.holder.dead || b.holder.out) { if (al.length && w.t > 60) { b.holder = al[Math.floor(w.rand() * al.length)]; if (!(b.t > 0)) b.t = b.max = 60 * (9 + w.rand() * 7); b.lock = 20; w.emit('potato', { x: b.holder.x, y: b.holder.y, id: b.holder.id }); } return; }
      b.lock--; b.t--;
      if (b.t <= 0) { const f = b.holder; b.holder = null; b.t = 0; w.emit('boom', { x: f.x, y: f.y - 40, r: 200 }); for (const o of al) if (o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 170) w.hit(o, { dmg: 12, kb: 12, ang: 50, dir: Math.sign(o.x - f.x) || 1 }); w.kill(f, null, true); }
    },
    hit(w, f, by) { const b = w.potato; if (by && b.holder === by && f !== by && b.lock <= 0 && !f.dead) { b.holder = f; b.lock = 25; b.t = Math.max(b.t, 100); w.emit('potato', { x: f.x, y: f.y, id: f.id }); } },
    ko(w, f, by) { loseLife(f); if (by && by !== f) by.score++; }, done: w => sides(w).size <= 1,
  },
  zaraza: {
    start(w) { w.teams = 2; for (const f of w.fighters) { f.team = 0; f.survived = 0; } const n = w.fighters.length > 7 ? 2 : 1; const l = w.fighters.slice().sort(() => w.rand() - .5); for (let i = 0; i < n; i++) RULES.zaraza.turn(w, l[i], true); },
    turn(w, f, first) { f.team = 1; f.zombie = true; f.dmg = 0; f.survived = first ? 0 : w.t / 60; w.emit('zombie', { x: f.x, y: f.y, id: f.id }); },
    tick(w) { for (const f of w.fighters) if (!f.zombie) f.score = Math.floor(w.t / 60); },
    ko(w, f, by) { if (!f.zombie) { RULES.zaraza.turn(w, f); if (by && by.zombie) by.score += 10; } },
    done: w => timeUp(w) || w.fighters.every(f => f.zombie),
  },
  pilka: {
    start(w) { const gx = Math.min(-w.arena.blast.l, w.arena.blast.r) - 190; w.goals = [{ x: -gx, y: -190, r: 105 }, { x: gx, y: -190, r: 105 }]; RULES.pilka.ball(w); },
    ball(w) { w.ball = { x: 0, y: -430, vx: 0, vy: 0, r: 30, rot: 0, wait: 70, last: null }; },
    tick(w) {
      const b = w.ball; if (b.wait > 0) { b.wait--; return; }
      b.vy = Math.min(13, b.vy + .26); b.vx *= .993; const oy = b.y; b.x += b.vx; b.y += b.vy; b.rot += b.vx * .03;
      for (const p of w.plats) { if (p.gone) continue; const l = p.x - p.w / 2, r = p.x + p.w / 2;
        if (b.x > l - 8 && b.x < r + 8 && b.vy >= 0 && oy + b.r <= p.y + 14 && b.y + b.r >= p.y) { b.y = p.y - b.r; b.vy = Math.abs(b.vy) > 2 ? -b.vy * .68 : 0; b.vx *= .985; }
        else if (p.solid && b.y > p.y + 6 && b.y - b.r < p.y + p.h && b.x + b.r > l && b.x - b.r < r) { const s = b.x < p.x ? -1 : 1; b.x = s < 0 ? l - b.r : r + b.r; b.vx = s * Math.abs(b.vx) * .8 + s; } }
      for (const f of w.alive()) { const dx = b.x - f.x, dy = b.y - (f.y - f.h * .5), d = Math.hypot(dx, dy * .8); if (d < b.r + f.wd * .55) { const n = Math.max(1, d); b.vx += dx / n * 1.1 + f.vx * .12; b.vy += dy / n * 1.1 + f.vy * .06; b.last = f; } }
      const B = w.arena.blast, sp = Math.hypot(b.vx, b.vy); if (sp > 26) { b.vx *= 26 / sp; b.vy *= 26 / sp; }
      if (b.y < B.t + 120) b.vy = Math.abs(b.vy); if (b.x < B.l + 60) { b.x = B.l + 60; b.vx = Math.abs(b.vx); } if (b.x > B.r - 60) { b.x = B.r - 60; b.vx = -Math.abs(b.vx); }
      if (w.arena.liquid && b.y > w.arena.liquid.y || b.y > 170) { b.vy = -18; b.vx += b.x > 0 ? -4 : 4; b.y -= 10; w.emit('splash', { x: b.x, y: b.y }); }
      for (let i = 0; i < 2; i++) { const g = w.goals[i]; if (Math.hypot(b.x - g.x, b.y - g.y) < g.r - 8) { const team = 1 - i; w.teamScore[team] = (w.teamScore[team] || 0) + 1; if (b.last && b.last.team === team) b.last.score++; w.emit('goal', { x: g.x, y: g.y, team, name: b.last && b.last.name }); RULES.pilka.ball(w); return; } }
    },
    ko() {}, done: w => Math.max(w.teamScore[0] || 0, w.teamScore[1] || 0) >= 5 || timed(w),
  },
  boss: {
    ko(w, f, by) { loseLife(f); if (by && by !== f) by.score++; },
    tick(w) { const b = w.fighters.find(f => f.boss); if (b && !b.out && b.dmg >= b.hp) { w.emit('boom', { x: b.x, y: b.y - 90, r: 260 }); w.kill(b, b.lastBy, true); b.out = true; } },
    done: w => !living(w).some(f => f.boss) || !living(w).some(f => !f.boss),
  },
};

export function results(w) {
  const m = w.mode, fs = w.fighters.slice();
  let key;
  if (w.teams) {
    const surv = t => fs.some(f => f.team === t && !f.out);
    const ts = {};
    for (const f of fs) ts[f.team] = m === 'zaraza' ? (f.team === 0 ? 1 : 0) : m === 'zycia' || m === 'bomba' || m === 'boss' ? (surv(f.team) ? 1e6 : 0) : (w.teamScore[f.team] || 0);
    if (m === 'zaraza' && !fs.some(f => !f.zombie)) ts[1] = 1;
    if (m === 'zaraza' && fs.some(f => !f.zombie)) ts[1] = 0;
    const best = Math.max(...Object.values(ts)); w.winTeams = Object.keys(ts).filter(t => ts[t] === best).map(Number);
    key = f => ts[f.team] * 1e4 + f.score + f.stats.dealt / 1e4;
  } else if (MODES[m].lives) key = f => (f.out ? f.outAt : 1e7 + f.lives * 1e4 - f.dmg);
  else key = f => f.score * 1e5 + f.stats.dealt;
  fs.sort((a, b) => key(b) - key(a));
  let place = 0, prev = null;
  return fs.map((f, i) => { const v = w.teams ? (w.winTeams.includes(f.team) ? 1 : 2) : key(f); if (v !== prev) { place = w.teams ? v : i + 1; prev = v; } return { id: f.id, name: f.name, team: f.team, place, score: f.score, stats: f.stats, boss: !!f.boss }; });
}
