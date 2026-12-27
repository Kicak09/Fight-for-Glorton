// Silnik rozgrywki: 60 kroków na sekundę, bez zależności od przeglądarki (testowalny w Node).
import { FIGHTERS } from '../data/fighters.js';
import { ARENAS, MORE } from '../data/arenas.js';
import { ITEMS, ITEM_IDS } from '../data/items.js';
import { MODES, DEFAULTS } from '../data/modes.js';
import { RULES, results } from './modes.js';
import { startMove, stepMove, stepProjectile, stepTrap, stepMinion, HELD } from './moves.js';
import { botThink } from './bots.js';

export const NO_INPUT = { x: 0, y: 0, jump: false, att: false, spec: false, shield: false, ult: false, pj: 0, pa: 0, ps: 0, pd: 0, pu: 0 };
const SLOTS = ['n', 's', 'u', 'd', 'x'];

// Zwykłe ataki: start / koniec fazy uderzenia, całość, obrażenia, odrzut, kąt, przesunięcie, promień.
const NORMALS = {
  jab1: { s: 3, e: 6, end: 13, dmg: 3, kb: 1.5, g: .15, ang: 40, x: 42, y: -46, r: 27 },
  jab2: { s: 3, e: 6, end: 14, dmg: 3, kb: 1.8, g: .15, ang: 45, x: 46, y: -46, r: 28 },
  jab3: { s: 4, e: 8, end: 24, dmg: 6, kb: 6, g: .75, ang: 42, x: 50, y: -46, r: 34 },
  side: { s: 9, e: 14, end: 30, dmg: 12, kb: 7, g: 1, ang: 38, x: 56, y: -44, r: 38, charge: 1 },
  up: { s: 7, e: 13, end: 28, dmg: 11, kb: 7, g: .97, ang: 88, x: 8, y: -100, r: 44, charge: 1 },
  down: { s: 6, e: 12, end: 28, dmg: 10, kb: 6.5, g: .9, ang: 28, x: 0, y: -14, r: 62, charge: 1, both: 1 },
  nair: { s: 4, e: 18, end: 26, dmg: 7, kb: 5, g: .7, ang: 50, x: 6, y: -42, r: 48, both: 1 },
  fair: { s: 6, e: 11, end: 26, dmg: 9, kb: 6, g: .85, ang: 42, x: 48, y: -44, r: 38 },
  uair: { s: 5, e: 11, end: 24, dmg: 8, kb: 6, g: .85, ang: 86, x: 4, y: -98, r: 42 },
  dair: { s: 10, e: 17, end: 32, dmg: 11, kb: 6, g: .8, ang: 275, x: 4, y: 4, r: 38 },
  throw: { s: 6, e: 9, end: 28, dmg: 0, kb: 0, g: 0, ang: 0, x: 46, y: -44, r: 38, grab: 1 },
};

export class World {
  constructor(cfg) {
    const o = this.opt = { ...DEFAULTS, ...cfg.options };
    this.seed = (cfg.seed == null ? Math.random() * 2 ** 31 : cfg.seed) | 0;
    this.events = []; this.t = 0; this.haz = []; this.shots = []; this.traps = []; this.minions = []; this.items = []; this.queue = [];
    this.wind = 0; this.stop = 0; this.stopBy = null; this.over = false; this.slowmo = 0; this.overtime = 0;
    this.mut = new Set(o.mutators || []);
    const n = cfg.players.length, def = ARENAS[cfg.arena];
    const k = n > 12 ? 1.95 : n > 9 ? 1.7 : n > 7 ? 1.5 : n > 5 ? 1.3 : n > 3 ? 1.12 : 1, kb = 1 + (k - 1) * .72; // więcej graczy = szersza arena
    const a = this.arena = { id: cfg.arena, k, tick: def.tick, grav: def.grav || .62, ...def.make(k) };
    if (n > 8 && MORE[cfg.arena]) a.plats.push(...MORE[cfg.arena](k)); // piętro wyżej dla tłumu
    a.blast = { l: -1060 * kb - 40, r: 1060 * kb + 40, t: -950, b: 520 };
    this.plats = a.plats; this.plats.forEach((p, i) => { p.i = i; p.x0 = p.x; p.y0 = p.y; p.dx = p.dy = 0; p.load = 0; });
    this.mode = o.mode; this.rule = RULES[o.mode]; const md = MODES[o.mode];
    this.teams = md.force || (md.teams && o.teams > 1 ? o.teams : o.mode === 'boss' ? 2 : 0);
    this.teamScore = {}; for (let i = 0; i < this.teams; i++) this.teamScore[i] = 0;
    this.timeLeft = md.time ? o.time * 60 : Infinity;
    this.fighters = cfg.players.map((p, i) => this.makeFighter(p, i, n));
    this.byId = new Map(this.fighters.map(f => [f.id, f]));
    if (o.mutators && this.mut.has('grawitacja')) a.grav *= .55;
    this.movePlats();
    this.fighters.forEach((f, i) => { const s = this.spawnPoint(i, n); if (!this.free(f, s.x, s.y)) { const q = this.plats.filter(p => p.solid && Math.abs(s.x - p.x) < p.w / 2 + f.wd).sort((a, b) => a.y - b.y)[0]; if (q) { s.y = q.y; s.x = Math.max(q.x - q.w / 2 + 24, Math.min(q.x + q.w / 2 - 24, s.x)); } } f.x = s.x; f.y = s.y; f.face = s.x > 0 ? -1 : 1; });
    if (this.rule.start) this.rule.start(this);
    this.nextItem = 240;
  }
  rand() { this.seed = (this.seed + 0x6D2B79F5) | 0; let t = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  emit(k, d) { this.events.push({ k, ...d }); }
  alive() { return this.fighters.filter(f => !f.dead && !f.out); }

  makeFighter(p, i, n) {
    const def = FIGHTERS[p.char] || FIGHTERS.halina;
    const f = { w: this, id: p.id, name: p.name, char: FIGHTERS[p.char] ? p.char : 'halina', def, bot: p.bot || 0, boss: !!p.boss, team: p.team == null ? i % Math.max(1, this.teams) : p.team,
      x: 0, y: 0, vx: 0, vy: 0, face: 1, ground: null, jumps: 0, dmg: 0, lives: p.boss ? 1 : this.opt.lives, ult: 0, shield: 100, inv: 90, hitstun: 0, hs: 0, stun: 0,
      act: 'free', mv: null, jab: 0, jabT: 0, st: {}, buff: {}, held: null, cd: { n: 0, s: 0, u: 0, d: 0, x: 0 }, upUsed: false, airDodge: false, combo: 0, comboT: 0,
      score: 0, out: false, dead: 0, outAt: 0, lastBy: null, lastT: -999, in: { ...NO_INPUT }, scale: 1, h: def.h, wd: 44, run: 0, ko: 0,
      stats: { dealt: 0, taken: 0, kos: 0, falls: 0, bestHit: 0, items: 0, ults: 0, sd: 0 }, ai: {} };
    if (this.mode === 'boss') f.team = p.boss ? 1 : 0;
    if (p.boss) { f.hp = f.hpMax = 160 + 110 * (n - 1); f.ult = 30; }
    return f;
  }
  spawnPoint(i, n) {
    const ps = this.plats.filter(p => p.solid && !p.crumble && !p.bounce), tot = ps.reduce((s, p) => s + p.w - 60, 0);
    let d = (i + .5) / n * tot;
    for (const p of ps.slice().sort((a, b) => a.x - b.x)) { if (d <= p.w - 60) return { x: p.x - p.w / 2 + 30 + d, y: p.y }; d -= p.w - 60; }
    return { x: 0, y: -200 };
  }
  randSpawn() { const ps = this.plats.filter(p => p.solid && !p.crumble && !p.gone && !p.bounce); const p = ps[Math.floor(this.rand() * ps.length)]; return { x: p.x + (this.rand() - .5) * (p.w - 100), y: p.y - 330 }; }
  floorAt(x, y) { let b = null; for (const p of this.plats) if (!p.gone && Math.abs(x - p.x) < p.w / 2 && p.y >= y - 6 && (b == null || p.y < b)) b = p.y; return b; }
  moveZone() {
    const ps = this.plats.filter(p => !p.crumble && !p.gone && p !== (this.zone && this.zone.p) && p.w > 120);
    const p = ps[Math.floor(this.rand() * ps.length)]; this.zone = { p, x: p.x, y: p.y, w: Math.min(p.w, 300), life: 60 * 14, max: 60 * 14 }; this.emit('zone', { x: p.x, y: p.y });
  }
  addHaz(h) { h.age = 0; h.hits = new Map(); if (h.on === undefined) h.on = true; this.haz.push(h); return h; }

  movePlats() {
    this.pt = this.pt == null ? 0 : this.pt + 1; // własny zegar: po zatrzymaniu czasu platformy ruszają z tego samego miejsca
    for (const p of this.plats) {
      const ox = p.x, oy = p.y;
      if (p.path) { const a = (this.pt / p.path.per + (p.path.ph || 0)) * Math.PI * 2; if (p.path.t === 'h') p.x = p.x0 + Math.sin(a) * p.path.amp; else if (p.path.t === 'v') p.y = p.y0 + Math.sin(a) * p.path.amp; else { p.x = p.x0 + Math.cos(a) * p.path.amp; p.y = p.y0 + Math.sin(a) * p.path.ry; } }
      if (p.sink) { const tgt = p.y0 + Math.min(200, p.load * 46 * p.sink); p.y += Math.max(-1.2, Math.min(1.4, tgt - p.y)); }
      if (p.whale) p.y += Math.max(-2.4, Math.min(1.8, (p.ty || 0) + Math.sin(this.pt / 60) * 8 - p.y));
      if (p.crumble) {
        if (p.gone) { if (--p.gone === 0) { p.crack = 0; this.emit('form', { x: p.x, y: p.y, w: p.w }); } }
        else if (p.load || p.crack > p.crumble * .5) { p.crack = (p.crack || 0) + 1; if (p.crack >= p.crumble) { p.gone = 260; this.emit('crumble', { x: p.x, y: p.y, w: p.w }); } } else if (p.crack) p.crack = Math.max(0, p.crack - .5);
      }
      p.dx = this.t ? p.x - ox : 0; p.dy = this.t ? p.y - oy : 0; p.load = 0;
      if (p.life) { if (--p.life <= 0) { p.dead = true; this.emit('crumble', { x: p.x, y: p.y + p.h / 2, w: p.w }); } }
    }
    if (this.plats.some(p => p.dead)) this.plats = this.arena.plats = this.plats.filter(p => !p.dead);
  }

  // Jeden krok symulacji. inputs: Map id -> stan pada
  step(inputs) {
    if (this.over) { this.t++; for (const f of this.fighters) if (!f.dead && !f.out) this.physics(f); return; }
    this.t++; if (this.stop > 0) this.stop--;
    if (this.timeLeft !== Infinity && this.timeLeft > 0) this.timeLeft--;
    this.movePlats();
    if (!this.stop) this.arena.tick(this);
    for (const f of this.fighters) {
      if (f.out) continue;
      const src = f.bot ? botThink(this, f) : (inputs.get(f.id) || NO_INPUT);
      let x = src.x, y = src.y; if (f.st.confuse) x = -x;
      f.in = { ...src, x, y };
      this.stepFighter(f);
    }
    this.separate();
    if (!this.stop) { this.shots = this.shots.filter(s => stepProjectile(this, s)); this.minions = this.minions.filter(m => stepMinion(this, m)); this.stepHaz(); }
    this.traps = this.traps.filter(s => stepTrap(this, s));
    this.queue = this.queue.filter(q => { if (--q.t > 0) return true; q.fn(); return false; });
    this.stepItems();
    if (this.rule.tick) this.rule.tick(this);
    if (this.t > 60 && this.rule.done(this)) { this.over = true; this.results = results(this); this.emit('end', {}); }
  }

  tick(f, o, k) { if (o[k] > 0 && --o[k] <= 0) delete o[k]; }
  stepFighter(f) {
    if (f.dead) { if (--f.dead <= 0) this.respawn(f); return; }
    const held = f.hs > 0 || this.stop && f !== this.stopBy; if (f.hs > 0) f.hs--;
    if (held) { const g = f.ground; if (g && !g.gone && !g.dead) { f.x += g.dx; f.y = g.y; } return; } // zamrożony jedzie razem z platformą
    const i = f.in;
    for (const k of Object.keys(f.st)) this.tick(f, f.st, k);
    for (const k of Object.keys(f.buff)) this.tick(f, f.buff, k);
    for (const s of SLOTS) if (f.cd[s] > 0) f.cd[s]--;
    if (f.inv > 0) f.inv--;
    if (f.jabT > 0) f.jabT--; else f.jab = 0;
    if (f.comboT > 0) f.comboT--; else f.combo = 0;
    const tgt = (f.boss ? 2.3 : 1) * (this.mut.has('olbrzymy') ? 1.4 : 1) * (this.mut.has('mrowki') ? .62 : 1) * (f.buff.giant ? 1.55 : 1) * (f.st.tiny ? .55 : 1);
    f.scale += (tgt - f.scale) * .15; f.h = f.def.h * f.scale; f.wd = 44 * f.scale;
    if (f.st.burn && this.t % 24 === 0) this.dot(f, 1.2);
    if (f.buff.fire && this.t % 5 === 0 && f.act !== 'shield') { }
    if (f.act !== 'shield') f.shield = Math.min(100, f.shield + .22);
    f.ult = Math.min(100, f.ult + (this.mut.has('super') ? .07 : .022));
    if (f.st.freeze || f.st.stun) { f.act = 'free'; f.mv = null; if (f.st.freeze && (i.pj || i.pa || i.ps)) f.st.freeze = Math.max(1, f.st.freeze - 5); f.vx *= f.ground ? .86 : .99; return this.physics(f); }
    if (f.st.bubble) { f.act = 'free'; f.mv = null; f.vy += (-2.4 - f.vy) * .08; f.vx = f.vx * .95 + i.x * .15; if (i.pa || i.ps || i.pj) f.st.bubble = Math.max(1, f.st.bubble - 7); return this.physics(f, true); }
    if (f.hitstun > 0) {
      f.hitstun--; f.vx += i.x * .13; f.vy += i.y * .06;
      if (f.hitstun === 0) f.act = 'free';
      return this.physics(f);
    }
    if (f.act === 'free' || f.act === 'shield') this.actions(f, i);
    if (f.act === 'normal') this.stepNormal(f, i);
    else if (f.act === 'special') stepMove(this, f, i);
    else if (f.act === 'dodge') { f.dodgeT--; if (f.dodgeT > 5) f.inv = Math.max(f.inv, 2); f.vx = f.dodgeV * (f.dodgeT / 20 + .3); if (!f.ground) f.vy *= .75; if (f.dodgeT <= 0) f.act = 'free'; }
    if (f.act === 'free' || f.act === 'normal') this.locomotion(f, i);
    else if (f.act === 'shield') f.vx *= .8;
    this.physics(f);
  }

  actions(f, i) {
    if (f.act === 'shield') {
      f.shield -= .38;
      if (i.pa) return this.normal(f, 'throw');
      if (f.shield <= 0) return this.breakShield(f);
      if (Math.abs(i.x) > .75 && f.shT > 7) return this.dodge(f, i);
      f.shT++;
      if (!i.shield || !f.ground) f.act = 'free'; else if (!i.pj) return;
      f.act = 'free';
    }
    if (i.pu && f.ult >= 100) { f.ult = 0; f.stats.ults++; this.emit('ult', { id: f.id, x: f.x, y: f.y, name: f.def.moves.x.name }); f.inv = Math.max(f.inv, 24); return startMove(this, f, 'x', i); }
    if (i.pd) {
      if (f.ground && Math.abs(i.x) < .5) { f.act = 'shield'; f.shT = 0; f.vx *= .4; this.emit('shieldUp', { x: f.x, y: f.y }); return; }
      if (f.ground || !f.airDodge) return this.dodge(f, i);
    }
    if (i.ps) {
      const s = i.y < -.5 ? 'u' : i.y > .5 ? 'd' : Math.abs(i.x) > .4 ? 's' : 'n';
      if (Math.abs(i.x) > .3) f.face = Math.sign(i.x);
      if (s === 'u' ? !f.upUsed : !(f.cd[s] > 0)) return startMove(this, f, s, i);
      this.emit('nope', { id: f.id });
    }
    if (i.pa) {
      if (f.held) return HELD[f.held.k](this, f, i);
      if (Math.abs(i.x) > .35) f.face = Math.sign(i.x);
      const up = i.y < -.5, dn = i.y > .5, sd = Math.abs(i.x) > .45;
      if (!f.ground) return this.normal(f, up ? 'uair' : dn ? 'dair' : sd ? 'fair' : 'nair');
      if (up || dn) return this.normal(f, up ? 'up' : 'down');
      if (sd) return this.normal(f, 'side');
      f.jab = f.jabT > 0 ? f.jab % 3 + 1 : 1; return this.normal(f, 'jab' + f.jab);
    }
  }
  dodge(f, i) { f.act = 'dodge'; f.dodgeT = 22; const d = Math.abs(i.x) > .3 ? Math.sign(i.x) : 0; f.dodgeV = d * 11 * f.def.spd; if (!f.ground) { f.airDodge = true; f.vy = i.y * 9; if (!d && i.y > -.3) f.vy = 0; } this.emit('dodge', { x: f.x, y: f.y }); }
  breakShield(f) { f.act = 'free'; f.shield = 45; f.st.stun = 130; f.vy = -9; f.ground = null; this.emit('break', { x: f.x, y: f.y - f.h / 2 }); }
  normal(f, k) { f.act = 'normal'; f.mv = { k, d: NORMALS[k], t: 0, hit: new Set(), ch: 0 }; if (k.startsWith('jab')) f.jabT = 30; if (k === 'side') f.vx += f.face * 3; }
  stepNormal(f, i) {
    const m = f.mv, d = m.d, turbo = this.mut.has('turbo');
    if (d.charge && m.t === d.s - 1 && i.att && m.ch < 45) { m.ch++; f.vx *= .7; if (m.ch % 12 === 0) this.emit('charge', { x: f.x, y: f.y - f.h / 2, id: f.id }); return; }
    m.t += turbo ? 1.35 : 1;
    if (m.t >= d.s && !m.sw) { m.sw = 1; this.emit('swing', { x: f.x, y: f.y, id: f.id, big: !!d.charge }); }
    if (m.t >= d.s && m.t <= d.e) {
      const sc = f.scale * (f.char === 'helga' || f.char === 'beton' ? 1.12 : 1), hx = f.x + f.face * d.x * sc, hy = f.y + d.y * f.scale, r = d.r * sc;
      const pow = (1 + m.ch / 75) * f.def.pow;
      this.strike(f, hx, hy, r, m.hit, o => {
        if (d.grab) return this.grab(f, o, i);
        const dir = d.both ? (Math.sign(o.x - f.x) || f.face) : f.face;
        return this.hit(o, { dmg: d.dmg * pow, kb: d.kb * (1 + m.ch / 130), g: d.g, ang: d.ang, dir, src: f, melee: true });
      });
    }
    if (f.ground && !m.grounded0 && m.t > d.e && 'nair fair uair dair'.includes(m.k)) { f.act = 'free'; return; }
    if (m.t >= d.end || (m.k.startsWith('jab') && m.hit.size && m.t > d.e + 3 && i.pa && m.k !== 'jab3')) { f.act = 'free'; f.mv = null; }
  }
  grab(f, o, i) {
    if (o.inv > 0 || o.boss || this.same(f, o)) return;
    const d = Math.abs(i.x) > .3 ? Math.sign(i.x) : f.face, up = i.y < -.5;
    if (o.act === 'shield') o.act = 'free';
    this.hit(o, { dmg: 9 * f.def.pow, kb: 8, g: .7, ang: up ? 86 : 40, dir: d, src: f, pierce: true, melee: true }); this.emit('throw', { x: o.x, y: o.y });
  }
  same(a, b) { return a === b || (this.teams && a.team === b.team && !this.opt.friendly); }

  // Uderzenie okręgiem we wszystko, co można trafić.
  strike(src, x, y, r, set, fn) {
    for (const o of this.fighters) {
      if (o === src || o.dead || o.out || set.has(o)) continue;
      const nx = Math.max(o.x - o.wd / 2, Math.min(x, o.x + o.wd / 2)), ny = Math.max(o.y - o.h, Math.min(y, o.y));
      if ((nx - x) ** 2 + (ny - y) ** 2 <= r * r && !(src && this.same(src, o))) { set.add(o); fn(o); }
    }
    const b = this.ball;
    if (b && !b.wait && !set.has(b) && Math.hypot(b.x - x, b.y - y) < r + b.r) { set.add(b); const dx = b.x - (src ? src.x : x), n = Math.max(20, Math.hypot(dx, b.y - y)); b.vx += dx / n * 14 + (src ? src.face * 5 : 0); b.vy = Math.min(b.vy, 0) - 8 + (src && src.in.y < -.5 ? -8 : 0); b.last = src || b.last; this.emit('hit', { x: b.x, y: b.y, p: 8 }); }
  }

  dot(f, d) { f.dmg += d; f.stats.taken += d; }
  launch(f, vx, vy) { f.vx += vx; f.vy = vy; f.ground = null; f.act = 'free'; f.mv = null; f.upUsed = false; }
  status(f, k, t) { if (f.boss && (k === 'freeze' || k === 'stun' || k === 'bubble')) t *= .35; if (f.buff.metal && k !== 'burn') return; f.st[k] = Math.max(f.st[k] || 0, t | 0); }

  hit(o, h) {
    if (o.dead || o.out || o.inv > 0) return false;
    const src = h.src || null, now = this.t;
    const cx = o.x, cy = o.y - o.h * .55;
    if (o.act === 'special' && o.mv.d.type === 'counter' && o.mv.t < o.mv.d.dur && src && !h.pierce) {
      const d = o.mv.d; this.emit('counter', { x: cx, y: cy }); o.inv = 20; o.act = 'free'; o.mv = null; o.face = Math.sign(src.x - o.x) || o.face;
      if (Math.abs(src.x - o.x) < 260) this.hit(src, { dmg: d.dmg + h.dmg * .5, kb: d.kb, ang: 45, dir: o.face, src: o, pierce: true }); return false;
    }
    if (o.buff.bubbleShield && h.dmg > 2 && !h.pierce) { delete o.buff.bubbleShield; o.inv = 25; this.emit('break', { x: cx, y: cy }); return false; }
    if (o.act === 'shield' && !h.pierce) {
      o.shield -= h.dmg * 1.5 + 2; o.vx += h.dir * Math.min(8, h.dmg * .4); this.emit('block', { x: cx + h.dir * -20, y: cy });
      if (src && h.melee) { src.hs = 3; src.vx -= h.dir * 2; } if (o.shield <= 0) this.breakShield(o); return false;
    }
    let dmg = h.dmg * (o.st.freeze ? 1.25 : 1) * (src && src.buff.rage ? 1.3 : 1) * (src && src.zombie ? 1.35 : 1);
    if (o.buff.metal) dmg *= .6;
    o.dmg += dmg; o.stats.taken += dmg; o.ult = Math.min(100, o.ult + dmg * .34 * (this.mut.has('super') ? 3 : 1));
    if (src && src !== o) {
      src.stats.dealt += dmg; src.stats.bestHit = Math.max(src.stats.bestHit, dmg); if (!h.ult) src.ult = Math.min(100, src.ult + dmg * .52 * (this.mut.has('super') ? 3 : 1));
      o.lastBy = src; o.lastT = now; src.combo++; src.comboT = 80; if (src.buff.vamp) src.dmg = Math.max(0, src.dmg - dmg * .6);
      if (src.buff.fire && h.melee) this.status(o, 'burn', 120);
    }
    const g = h.g == null ? .8 : h.g, eff = o.boss ? 40 : o.dmg;
    let k = (h.kb + (eff * .092 + eff * dmg * .0062) * g) * (100 / ((40 + o.def.w * .6) * (o.boss ? 4 : 1) * (o.buff.metal ? 2.2 : 1) * (o.st.tiny ? .7 : 1) * (o.buff.giant ? 1.35 : 1)));
    if (this.mut.has('mocarze')) k *= 1.5; if (h.src && h.src.buff.rage) k *= 1.1; k = Math.min(k, 52);
    if (h.status) this.status(o, h.status[0], h.status[1]); if (o.st.freeze && !(h.status && h.status[0] === 'freeze') && dmg > 5) delete o.st.freeze; if (o.st.bubble && !(h.status && h.status[0] === 'bubble')) delete o.st.bubble;
    const armor = (o.act === 'special' && o.mv.d.armor && k < 19) || (o.boss && k < 7) || h.kb === 0;
    if (!armor) {
      let ang = h.ang == null ? 45 : h.ang; if (ang === 270 || ang === 275) { if (o.ground) ang = 75; }
      const a = ang * Math.PI / 180; o.vx = Math.cos(a) * k * h.dir; o.vy = -Math.sin(a) * k; if (o.ground && o.vy > -2 && k > 4) o.vy = -2.5;
      if (o.vy < 0) o.ground = null; o.hitstun = Math.min(64, 5 + k * 1.45) | 0; o.act = 'free'; o.mv = null; o.tumble = k > 12;
    }
    const hs = Math.min(13, 2 + k * .32) | 0; o.hs = h.light ? 1 : hs; if (src && h.melee) src.hs = hs;
    this.emit('hit', { x: cx, y: cy, p: k, dmg, id: o.id, by: src && src.id, light: h.light, dir: h.dir, st: h.status && h.status[0] });
    if (this.rule.hit) this.rule.hit(this, o, src, k + (h.melee ? 4 : 0));
    return true;
  }

  locomotion(f, i) {
    const m = (this.mut.has('turbo') ? 1.4 : 1) * (f.buff.speed ? 1.5 : 1) * (f.st.slow ? .55 : 1) * (f.st.chill ? .6 : 1) * (f.zombie ? 1.12 : 1) * (f.boss ? .8 : 1);
    const max = 7.2 * f.def.spd * m, busy = f.act === 'normal', g = f.ground;
    const ice = g && (g.ice || this.mut.has('lodowisko'));
    const want = Math.abs(i.x) > .15 ? i.x * max : 0;
    if (g) { if (busy) f.vx *= ice ? .98 : .84; else if (want) { f.vx += Math.max(-1.1, Math.min(1.1, want - f.vx)) * (ice ? .28 : 1); f.face = Math.sign(want); } else f.vx *= ice ? .985 : .72; }
    else if (want) { const na = f.vx + Math.sign(want) * .55; if (Math.abs(na) <= max * .92 || Math.sign(want) !== Math.sign(f.vx)) f.vx = na; } else f.vx *= .975;
    f.run += Math.abs(f.vx) * .03;
    if (busy) return;
    const jp = f.def.jump * (f.buff.spring ? 1.32 : 1) * (f.boss ? 1.25 : 1) * (this.arena.grav < .6 ? Math.sqrt(this.arena.grav / .62) * 1.12 : 1);
    if (i.pj) {
      if (g || f.coyote > 0) { f.vy = -14.8 * jp; f.ground = null; f.coyote = 0; f.jumps = (f.def.jumps || 2) - 1; this.emit('jump', { x: f.x, y: f.y }); }
      else if (f.jumps > 0) { f.jumps--; f.vy = -13.4 * jp * (f.def.jumps ? .84 : 1); if (want) f.vx = want * .85; this.emit('jump', { x: f.x, y: f.y, air: 1 }); }
    } else if (f.vy < -5 && !i.jump && !f.launched) f.vy *= .9;
    if (g && !g.solid && i.y > .72) { f.dropT = (f.dropT || 0) + 1; if (f.dropT > 5) { f.drop = 14; f.ground = null; f.y += 4; f.dropT = 0; } } else f.dropT = 0;
    if (!g && i.y > .7 && f.vy > -2 && f.vy < 15) f.vy += 1.1;
  }

  physics(f, float) {
    const A = this.arena, g = f.ground;
    if (f.drop > 0) f.drop--; if (f.coyote > 0) f.coyote--;
    if (g) { if (g.gone || g.dead || Math.abs(f.x - g.x) > g.w / 2 + f.wd * .25) { f.ground = null; f.coyote = 7; if (!f.jumps) f.jumps = (f.def.jumps || 2) - 1; } else { f.x += g.dx + (g.conv || 0); f.y = g.y; g.load++; } }
    if (!f.ground) { if (!float && !(f.act === 'special' && f.mv && f.mv.noGrav)) { f.vy += A.grav * (f.buff.metal ? 1.3 : 1) * (f.hitstun ? .8 : 1); if (f.glide > 0) { f.glide--; if (f.vy > 2.6) f.vy = 2.6; } const mx = 14.5; if (f.vy > mx && !f.fast) f.vy += (mx - f.vy) * .12; } f.vx += this.wind; if (f.hitstun) { f.vx *= .977; if (f.vy < 0) f.vy *= .985; } }
    else if (this.wind && f.act !== 'shield') f.x += this.wind * 8;
    const ox = f.x, oy = f.y; f.x += f.vx; if (!f.ground) f.y += f.vy;
    // Ściany masywnych platform
    for (const p of this.plats) {
      if (!p.solid || p.gone || p === f.ground) continue;
      if (f.vy >= 0 && oy <= p.y - p.dy + 8) continue; // spada na dach z góry: to lądowanie, nie ściana
      const l = p.x - p.w / 2, r = p.x + p.w / 2;
      if (f.y > p.y + 12 && f.y - f.h * .8 < p.y + p.h && f.x + f.wd * .4 > l && f.x - f.wd * .4 < r) {
        if (oy - f.h * .8 >= p.y + p.h - 4 && f.vy < 0) { f.y = p.y + p.h + f.h * .8; f.vy = 1; continue; }
        const s = f.x < p.x ? -1 : 1, side = s < 0 ? f.x + f.wd * .4 - l : r + f.wd * .4 - f.x;
        // Głęboko w środku (np. platforma na niego najechała): wypychamy najkrótszą drogą, nigdy przez całą planszę.
        if (side > 60) { const top = f.y - p.y, bot = p.y + p.h + f.h * .8 - f.y; if (top <= bot || p.h > 200) f.y -= Math.min(top, 24); else f.y += Math.min(bot, 24); f.vy = 0; continue; }
        f.x = s < 0 ? l - f.wd * .4 : r + f.wd * .4;
        if (f.hitstun > 8 && Math.abs(f.vx) > 9) { f.vx *= -.6; this.emit('wall', { x: f.x, y: f.y - 40 }); } else { if (Math.sign(f.vx) === -s) f.vx = 0;
          // Podciągnięcie na krawędź, gdy gracz pcha w stronę platformy
          if (!f.hitstun && f.in.x * -s > .3 && f.y - f.h < p.y + 24 && f.vy > -6 && !f.mantle && p.w > 60) { f.vy = -10.5; f.mantle = true; f.upUsed = false; f.inv = Math.max(f.inv, 12); if (f.act === 'special') { f.act = 'free'; f.mv = null; } this.emit('jump', { x: f.x, y: f.y }); } }
      }
    }
    // Lądowanie
    if (!f.ground && f.vy >= 0) for (const p of this.plats) {
      if (p.gone || (!p.solid && f.drop > 0)) continue;
      if (Math.abs(f.x - p.x) <= p.w / 2 + f.wd * .2 && oy <= p.y - p.dy + 8 && f.y >= p.y) {
        f.y = p.y;
        if (f.hitstun > 14 && f.vy > 9) { f.vy *= -.55; f.vx *= .8; this.emit('land', { x: f.x, y: f.y, hard: 1 }); break; }
        if (p.bounce && !(f.act === 'special')) { f.vy = -p.bounce; f.jumps = (f.def.jumps || 2) - 1; f.upUsed = false; f.airDodge = false; f.mantle = false; this.emit('bounce', { x: f.x, y: f.y }); p.boing = this.t; break; }
        if (f.vy > 6) this.emit('land', { x: f.x, y: f.y }); f.ground = p; f.vy = 0; f.jumps = f.def.jumps || 2; f.upUsed = false; f.airDodge = false; f.mantle = false; f.glide = 0; f.fast = false; f.tumble = false; break;
      }
    }
    const B = A.blast, L = A.liquid;
    if (L && f.y > L.y && !f.dead) { if (!f.boss) this.dot(f, L.dmg * .8); else f.dmg += 2; f.y = L.y; f.ground = null; f.vy = -L.kb * (1 + f.dmg / 420); f.vx *= .6; f.act = 'free'; f.mv = null; f.upUsed = false; f.jumps = 1; f.wet = (f.wet || 0) + 1; if (L.type === 'lawa') this.status(f, 'burn', 100); if (L.status) this.status(f, ...L.status); this.emit(L.type === 'lawa' ? 'lava' : 'splash', { x: f.x, y: L.y, id: f.id }); if (f.wet >= 3) { this.kill(f, this.t - f.lastT < 420 ? f.lastBy : null); return; } }
    if (f.ground) f.wet = 0;
    if (A.floor && f.y > A.floor.y) { f.y = A.floor.y; const by = f.lastBy; if (this.hit(f, { dmg: A.floor.dmg, kb: A.floor.kb, g: .6, ang: 60, dir: -1 })) { f.lastBy = by; } else { f.vy = -14; } }
    if (this.mut.has('odbicie') && (f.x < B.l + 30 || f.x > B.r - 30) && Math.abs(f.vx) < 34) { f.x = f.x < 0 ? B.l + 30 : B.r - 30; f.vx *= -.85; this.emit('wall', { x: f.x, y: f.y }); }
    if (f.x < B.l || f.x > B.r || f.y > B.b || (f.y < B.t && (f.hitstun || f.y < B.t - 260))) { if (f.boss) { f.x = 0; f.y = -400; f.vx = f.vy = 0; f.dmg += 25; f.hitstun = 0; f.inv = 60; } else this.kill(f, this.t - f.lastT < 420 ? f.lastBy : null); }
  }

  kill(f, by, silent) {
    if (f.dead || f.out) return;
    f.stats.falls++; if (by && by !== f) { by.stats.kos++; by.ko++; by.ult = Math.min(100, by.ult + 14); } else f.stats.sd++;
    const B = this.arena.blast;
    this.emit('ko', { x: Math.max(B.l, Math.min(B.r, f.x)), y: Math.max(B.t, Math.min(B.b, f.y)), id: f.id, by: by && by !== f ? by.id : null, silent });
    f.dead = this.mode === 'zycia' || this.mode === 'boss' ? 100 : 130; f.act = 'free'; f.mv = null; f.held = null; f.st = {}; f.buff = {}; f.hitstun = 0; f.lastBy = null;
    this.rule.ko(this, f, by);
  }
  respawn(f) {
    if (f.out) return; const s = this.randSpawn(); Object.assign(f, { x: s.x, y: Math.max(s.y, -620), vx: 0, vy: 0, dead: 0, dmg: 0, inv: 130, hitstun: 0, hs: 0, shield: 100, ground: null, jumps: 1, upUsed: false, wet: 0, act: 'free', mv: null, glide: 0, mantle: false, tumble: false, fast: false });
    this.emit('spawn', { x: f.x, y: f.y, id: f.id });
  }
  separate() {
    const a = this.fighters;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const f = a[i], o = a[j]; if (f.dead || o.dead || f.out || o.out || !f.ground || f.ground !== o.ground) continue; const d = o.x - f.x, m = (f.wd + o.wd) * .36; if (Math.abs(d) < m && f.act !== 'dodge' && o.act !== 'dodge') { const s = (d < 0 ? -1 : 1) * (m - Math.abs(d)) * .08; f.x -= s; o.x += s; } }
  }
  stepHaz() {
    this.haz = this.haz.filter(h => {
      h.age++;
      if (h.wait > 0) { if (--h.wait === 0) h.g = h.g2; return true; }
      if (h.swing) { const s = h.swing; s.t++; const a = s.a * Math.cos(s.t / s.per * Math.PI * 2); h.x = Math.sin(a) * s.len * 1.25; h.y = -690 + Math.cos(a) * s.len; h.vx = 0; h.rot = a; }
      else { h.vy = (h.vy || 0) + (h.g || 0); h.x += h.vx || 0; h.y += h.vy; }
      if (h.on && h.age > 2) for (const f of this.fighters) {
        if (f.dead || f.out || (h.hits.get(f) || 0) > this.t) continue;
        const hw = h.r || h.w / 2, hh = h.r || h.h / 2;
        if (Math.abs(f.x - h.x) < hw + f.wd * .4 && h.y + hh > f.y - f.h && h.y - hh < f.y) { h.hits.set(f, this.t + (h.re || 60)); const by = f.lastBy, lt = f.lastT; this.hit(f, { dmg: h.dmg, kb: h.kb, ang: h.ang, dir: Math.sign(h.vx) || Math.sign(f.x - h.x) || 1, status: h.status, g: .7 }); f.lastBy = by; f.lastT = lt; if (h.boom) h.life = 0; }
      }
      if (h.boom && !h.wait && h.vy > 0) { const fl = this.plats.find(p => !p.gone && Math.abs(h.x - p.x) < p.w / 2 && h.y + h.r > p.y && h.y - h.vy + h.r <= p.y + 12); if (fl) { h.life = 0; } }
      if (h.boom && h.life <= 0) { this.emit('boom', { x: h.x, y: h.y, r: 60, ice: h.sprite === 'sopel' }); return false; }
      return --h.life > 0 && h.y < 900;
    });
  }
  stepItems() {
    const lvl = this.mut.has('deszcz') ? 4 : this.opt.items;
    if (lvl && --this.nextItem <= 0 && this.items.length < 3 + this.fighters.length / 2) {
      this.nextItem = [0, 900, 480, 240, 80][lvl] * (.7 + this.rand() * .6) / (1 + this.fighters.length / 12);
      let tot = 0; for (const k of ITEM_IDS) tot += ITEMS[k].p; let r = this.rand() * tot, kind = ITEM_IDS[0]; for (const k of ITEM_IDS) { r -= ITEMS[k].p; if (r <= 0) { kind = k; break; } }
      const s = this.randSpawn(); this.items.push({ kind, x: s.x, y: -700, vy: 0, life: 900, age: 0 });
    }
    this.items = this.items.filter(it => {
      it.age++; it.vy = Math.min(3.2, it.vy + .1); const fl = this.floorAt(it.x, it.y); it.y += it.vy; it.land = false; if (fl != null && it.y >= fl) { it.y = fl; it.vy = 0; it.land = true; }
      for (const f of this.fighters) if (!f.dead && !f.out && !f.boss && !f.zombie && Math.abs(f.x - it.x) < 40 + f.wd / 4 && it.y > f.y - f.h - 10 && it.y < f.y + 34) { this.pickup(f, it.kind); return false; }
      return --it.life > 0 && it.y < 500;
    });
  }
  // Czy ciało postaci zmieści się w tym miejscu (nie w środku budynku)?
  free(f, x, y) { return !this.plats.some(p => p.solid && !p.gone && y > p.y + 4 && y - f.h * .8 < p.y + p.h && x + f.wd * .4 > p.x - p.w / 2 && x - f.wd * .4 < p.x + p.w / 2); }
  pickup(f, k) {
    const d = ITEMS[k]; f.stats.items++; this.emit('item', { x: f.x, y: f.y - f.h, id: f.id, name: d.name, kind: k });
    if (d.buff) f.buff[d.buff] = d.dur; else if (d.held) f.held = { k: d.held, uses: d.uses };
    else if (d.inst === 'heal') f.dmg = Math.max(0, f.dmg - d.v); else if (d.inst === 'charge') f.ult = Math.min(100, f.ult + d.v);
    else if (d.inst === 'timestop') { this.stop = d.v; this.stopBy = f; }
    else if (d.inst === 'magnet') { for (const o of this.alive()) if (!this.same(f, o) && !o.boss) { o.vx = Math.sign(f.x - o.x) * Math.min(24, Math.abs(f.x - o.x) / 14); o.vy = -7; o.ground = null; } this.emit('pull', { x: f.x, y: f.y - 40, r: 600 }); }
    else if (d.inst === 'swap') { // Tylko podnoszący i najbliższy rywal, ze smugą między nimi: widać, kto gdzie trafił.
      const o = this.alive().filter(q => q !== f && !q.boss).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
      if (o && !f.boss) { const a = [f.x, f.y - 6], b = [o.x, o.y - 6]; [f.x, f.y] = b; [o.x, o.y] = a; for (const q of [f, o]) { q.ground = null; q.vx = q.vy = 0; q.inv = Math.max(q.inv, 25); } this.emit('zap', { x: a[0], y: a[1] - 40, x2: b[0], y2: b[1] - 40 }); this.emit('blink', { x: a[0], y: a[1] - 40 }); this.emit('blink', { x: b[0], y: b[1] - 40 }); } }
  }
}
