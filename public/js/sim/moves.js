// Typy mocy: startMove uruchamia, stepMove prowadzi do końca. Reszta to pociski, pułapki i stwory.
const sgn = v => (v < 0 ? -1 : 1);

export function startMove(w, f, slot, i) {
  let d = f.def.moves[slot];
  if (d.type === 'random') d = { ...d.pool[Math.floor(w.rand() * d.pool.length)], cd: d.cd, name: d.name };
  if (Math.abs(i.x) > .3) f.face = sgn(i.x);
  f.act = 'special'; f.mv = { d, slot, t: 0, hit: new Set(), n: 0, ult: slot === 'x', ax: i.x, ay: i.y };
  if (slot === 'u') { f.upUsed = true; f.jumps = Math.max(0, f.jumps); }
  if (slot !== 'x') f.cd[slot] = (d.cd || 30) + 10;
  w.emit('special', { x: f.x, y: f.y, id: f.id, sprite: d.sprite, type: d.type, slot });
}
const end = f => { f.act = 'free'; f.mv = null; f.fast = false; };
const mk = (f, d, x = {}) => ({ dmg: d.dmg * f.def.pow, kb: d.kb, ang: d.ang, status: d.status, src: f, dir: f.face, ult: f.mv && f.mv.ult, ...x });
const mid = f => f.y - f.h * .52;

export function shoot(w, f, d, o = {}) {
  const n = d.count || 1;
  for (let k = 0; k < n; k++) {
    const a = n > 1 ? ((k / (n - 1)) - .5) * (d.spread || 20) * Math.PI / 180 : 0, sp = d.speed, vy0 = d.vy || 0;
    const up = d.grav || d.homing ? 0 : (f.in.y < -.3 ? -.35 : f.in.y > .3 ? .35 : 0);
    let vx = Math.cos(a + up) * sp * f.face, vy = Math.sin(a + up) * sp + vy0;
    if (d.grav && n > 1) { vx = f.face * sp + Math.sin(a) * 9; vy = vy0 - Math.cos(a) * 2; }
    w.shots.push({ d, sprite: d.sprite, x: f.x + f.face * f.wd * .7, y: mid(f), vx, vy, r: d.r * Math.sqrt(f.scale), life: d.life, age: 0, src: f, face: f.face, bounce: d.bounce || 0, hit: new Set(), rot: 0, team: f.team, ult: f.mv && f.mv.ult, seed: w.rand(), ...o });
  }
}

export function stepMove(w, f, i) {
  const m = f.mv, d = m.d, t = ++m.t;
  switch (d.type) {
    case 'shot':
      if (f.ground) f.vx *= .8; if (t === 7) { shoot(w, f, d); w.emit('shoot', { x: f.x, y: mid(f), sprite: d.sprite }); if (!f.ground) f.vy = Math.min(f.vy, 1); } if (t > 18) end(f); break;
    case 'dash': {
      if (t < 6) { f.vx *= .6; if (!f.ground) f.vy *= .5; break; }
      if (t < 6 + d.dur) { m.noGrav = true; f.vx = f.face * d.speed * (f.boss ? .8 : 1); f.vy = d.air ? i.y * 5 : (f.ground ? 0 : .6); if (d.ghost) f.inv = Math.max(f.inv, 2);
        w.strike(f, f.x + f.face * 22 * f.scale, mid(f), 42 * f.scale, m.hit, o => w.hit(o, mk(f, d, { melee: true }))); if (t % 3 === 0) w.emit('trail', { id: f.id, x: f.x, y: f.y }); }
      else { m.noGrav = false; f.vx *= .8; if (t > 6 + d.dur + 9) end(f); } break; }
    case 'rise':
      if (t < 4) { f.vy *= .4; f.vx *= .6; break; }
      if (t === 4) { f.vy = d.vy * (w.arena.grav < .55 ? .88 : 1); f.ground = null; f.vx = (i.x || 0) * d.vx * 2; w.emit('rise', { x: f.x, y: f.y, sprite: d.sprite }); if (d.cloud) w.traps.push(trap(f, { sprite: 'gaz', puddle: true, dmg: 1.6, kb: .5, r: 60, life: 130, status: ['confuse', 40] }, f.x, f.y - 20, true)); }
      f.vx += i.x * .5; f.vx = Math.max(-8, Math.min(8, f.vx));
      w.strike(f, f.x, f.y - f.h * .7, 50 * f.scale, m.hit, o => w.hit(o, mk(f, d, { dir: sgn(o.x - f.x) })));
      if (t > 4 + d.dur) { if (d.glide) f.glide = d.glide; end(f); } break;
    case 'blink':
      f.vx *= .5; f.vy *= .5; m.noGrav = true;
      if (t === 8) {
        w.emit('blink', { x: f.x, y: mid(f) }); const up = d.up || i.y < -.5; let dx = d.up ? i.x * .7 : (Math.abs(i.x) > .2 ? sgn(i.x) : f.face), dy = up ? -1 : i.y > .5 && !f.ground ? .8 : 0; const l = Math.hypot(dx, dy) || 1;
        let far = d.dist; while (far > 0 && !w.free(f, f.x + dx / l * far, f.y + dy / l * far)) far -= 8; far = Math.max(0, far); const x0 = f.x; f.x += dx / l * far; f.y += dy / l * far; w.emit('zap', { x: x0, y: mid(f) - dy / l * far, x2: f.x, y2: mid(f) }); f.ground = null; f.inv = Math.max(f.inv, 6); f.vy = up ? -4 : 0; w.emit('blink', { x: f.x, y: mid(f) });
        w.strike(f, f.x, mid(f), d.r * f.scale, m.hit, o => w.hit(o, mk(f, d, { dir: sgn(o.x - f.x) })));
      } if (t > 20) end(f); break;
    case 'slam': {
      const land = () => { w.emit('boom', { x: f.x, y: f.y, r: d.r * f.scale, dust: true, sprite: d.sprite }); w.strike(f, f.x, f.y - 10, d.r * f.scale, m.hit, o => w.hit(o, mk(f, d, { dir: sgn(o.x - f.x), ang: 62, melee: true }))); m.done = t; f.vx = 0; f.fast = false; };
      if (m.done) { f.vx = 0; if (t > m.done + 16) end(f); break; }
      if (t < 10) { f.vx *= .7; if (t === 1 && f.ground) { f.vy = -10; f.ground = null; } break; }
      if (f.ground) { land(); break; }
      f.fast = true; f.vy = d.fast || 19; f.vx *= .8; if (t > 90) end(f); break; }
    case 'burst': {
      f.vx *= f.ground ? .7 : .95; if (!f.ground && f.vy > 1) f.vy = 1;
      const rep = d.repeat || 1, gap = d.gap || 1, r = d.r * Math.sqrt(f.scale);
      if (t === 1) w.emit('windup', { x: f.x, y: mid(f), r, t: d.delay, sprite: d.sprite });
      if (t >= d.delay && (t - d.delay) % gap === 0 && m.n < rep) {
        m.n++; m.hit.clear(); w.emit('burst', { x: f.x, y: mid(f), r, sprite: d.sprite, ult: m.ult });
        w.strike(f, f.x, mid(f), r, m.hit, o => w.hit(o, mk(f, d, { dir: sgn(o.x - f.x), ang: d.flat ? 25 : 58 }))); if (d.buff) f.buff[d.buff[0]] = d.buff[1]; if (d.heal) for (const o of w.alive()) if ((o === f || w.same(f, o)) && Math.hypot(o.x - f.x, o.y - f.y) < r) { o.dmg = Math.max(0, o.dmg - d.heal); w.emit('heal', { x: o.x, y: mid(o), id: o.id }); }
        if (d.needles) for (let k = 0; k < d.needles; k++) { const a = k / d.needles * 6.283 + m.n * .2; w.shots.push({ d: { dmg: 4, kb: 4 }, sprite: 'igla', x: f.x, y: mid(f), vx: Math.cos(a) * 15, vy: Math.sin(a) * 15, r: 9, life: 34, age: 0, src: f, face: 1, bounce: 0, hit: new Set(), rot: a, ult: true, seed: 0 }); }
      }
      if (t > d.delay + (rep - 1) * gap + 14) end(f); break; }
    case 'beam': case 'mega': {
      if (f.ground) f.vx *= .7; else { f.vx *= .96; if (f.vy > 1.5) f.vy = 1.5; } if (m.ult) f.inv = Math.max(f.inv, 2);
      const s0 = m.ult ? 20 : 8, len = d.len * (d.down ? 1 : f.scale), on = t >= s0 && t < s0 + d.dur; m.on = on;
      if (d.down) { if (t === 1) m.bx = f.x + f.face * 200; m.bx += i.x * 9; }
      else if (Math.abs(i.x) > .5 && t < s0) f.face = sgn(i.x);
      if (t === s0) w.emit('beam', { x: f.x, y: mid(f), sprite: d.sprite });
      if (on && (t - s0) % d.tick === 0) { m.hit.clear(); const last = d.end && t + d.tick >= s0 + d.dur;
        for (const o of w.fighters) { if (o === f || o.dead || o.out || w.same(f, o)) continue; let inn; if (d.down) inn = Math.abs(o.x - m.bx) < d.wide / 2 + 14; else { const dx = (o.x - f.x) * f.face; inn = dx > 0 && dx < len + 20 && Math.abs(mid(o) - mid(f)) < d.wide * .5 + o.h * .4 + dx * .12; }
          if (inn) { w.hit(o, last ? mk(f, { ...d, kb: d.end, ang: 80 }) : mk(f, d, { ang: d.down ? 88 : 12, light: true, g: d.down ? .05 : .25, dir: d.down ? sgn(m.bx - o.x) : f.face })); if (d.chill) { o.chillN = (o.chillN || 0) + 1; w.status(o, 'slow', 50); if (o.chillN >= d.chill) { o.chillN = 0; w.status(o, 'freeze', 75); } } } }
        if (w.ball && !d.down) { const b = w.ball, dx = (b.x - f.x) * f.face; if (dx > 0 && dx < len && Math.abs(b.y - mid(f)) < d.wide) { b.vx += f.face * 2.5; b.last = f; } } }
      if (t > s0 + d.dur + 8) end(f); break; }
    case 'hook': {
      f.vx *= .8; if (!f.ground && f.vy > 2) f.vy = 2;
      const L = d.len; if (t < 8) break; const p = Math.min(1, (t - 7) / 10); m.reach = t <= 17 ? p * L : Math.max(0, L * (1 - (t - 17) / 10));
      if (t <= 17 && !m.got) w.strike(f, f.x + f.face * m.reach, mid(f), 24, m.hit, o => { if (m.got) return; if (o.inv > 0) return; m.got = o; w.emit('hook', { x: o.x, y: mid(o) }); });
      if (m.got && !m.pulled) { const o = m.got; m.pulled = true; const dist = Math.abs(o.x - f.x); if (w.hit(o, mk(f, d, { g: .2 })) && !o.boss) { o.vx = -f.face * Math.min(21, dist / 13 + 2); o.vy = -5.5; o.hitstun = 20; } }
      if (t > 28) end(f); break; }
    case 'trap':
      f.vx *= .7; if (t === 9) { const mine = w.traps.filter(q => q.src === f && q.d === d); if (mine.length >= (d.max || 2)) mine[0].life = 0; w.traps.push(trap(f, d, f.x + (d.well ? f.face * 150 : 0), d.well ? mid(f) : f.y - 8, d.well)); w.emit('place', { x: f.x, y: f.y }); } if (t > 20) end(f); break;
    case 'counter':
      f.vx *= .8; if (!f.ground && f.vy > 1.5) f.vy = 1.5; if (t > d.dur + 12) end(f); break;
    case 'spin': {
      if (t === 1 && d.vy) { f.vy = d.vy; f.ground = null; } if (t < d.dur) { f.vx += ((i.x || (d.vy ? 0 : f.face * .4)) * d.speed - f.vx) * .2; if (d.vy && f.vy > 3) f.vy = 3; if (m.ult && i.y < -.4) f.vy = Math.max(-8, f.vy - 1.4); if (m.ult) f.inv = Math.max(f.inv, 2); }
      const r = d.r * f.scale; m.r = r;
      if (t % d.tick === 0 && t < d.dur) { m.hit.clear(); const last = t + d.tick >= d.dur; w.strike(f, f.x, mid(f), r, m.hit, o => w.hit(o, last ? mk(f, { ...d, kb: d.end, ang: 65 }, { dir: sgn(o.x - f.x) }) : mk(f, d, { g: m.ult ? .3 : .1, ang: 75, light: true, dir: sgn(f.x - o.x) }))); w.emit('whirl', { x: f.x, y: mid(f), r }); }
      if (t > d.dur + 10) end(f); break; }
    case 'wall':
      f.vx *= .7; if (t === 10) { const mine = w.plats.filter(p => p.owner === f); if (mine.length >= d.max) mine[0].life = 1; const x = f.x + f.face * 78, fl = f.ground ? f.y : f.y + 10; const p = { x, y: fl - d.h, w: d.w, h: d.h, solid: 1, skin: 'scianka', owner: f, life: d.life, dx: 0, dy: 0, x0: x, y0: fl - d.h, load: 0, born: w.t }; w.plats.push(p); w.arena.plats = w.plats;
        w.strike(f, x, fl - d.h * .5, 62, m.hit, o => { w.hit(o, mk(f, d, { ang: 60 })); }); w.emit('boom', { x, y: fl, r: 50, dust: true }); } if (t > 24) end(f); break;
    case 'summon':
      f.vx *= .7; if (t === 9) { w.minions.push({ d, sprite: d.sprite, x: f.x + f.face * 40, y: f.y, vx: f.face * d.speed, vy: 0, r: d.r, life: d.life, age: 0, src: f, hit: new Set(), face: f.face }); w.emit('place', { x: f.x, y: f.y }); } if (t > 20) end(f); break;
    case 'rain': {
      f.vx *= .7; f.inv = Math.max(f.inv, 2); if (!f.ground) f.vy = Math.min(f.vy, .5); if (t < 24) break;
      if (t === 24) { const foes = w.alive().filter(o => !w.same(f, o)); m.tg = foes; const B = w.arena.blast, dd = d; let n = 0; const src = f, pow = f.def.pow;
        const drop = () => { const L = w.alive().filter(o => !w.same(src, o)), o = L.length && w.rand() < .6 ? L[Math.floor(w.rand() * L.length)] : null; const x = o ? o.x + o.vx * 10 + (w.rand() - .5) * 120 : (w.rand() - .5) * (B.r - B.l) * .62;
          if (dd.bolt) { w.emit('mark', { x, t: 26 }); w.queue.push({ t: 26, fn: () => { w.emit('bolt', { x }); for (const q of w.alive()) if (!w.same(src, q) && Math.abs(q.x - x) < dd.r + 10) w.hit(q, { dmg: dd.dmg * pow, kb: dd.kb, ang: 70, dir: sgn(q.x - x), src, ult: true, status: ['stun', 12] }); } }); return; }
          const sp = dd.sprite === 'mix' ? ['kowadlo', 'gwiazda', 'krolik', 'karta', 'kaczka'][Math.floor(w.rand() * 5)] : dd.sprite;
          w.shots.push({ d: { ...dd, ang: 65, g: .7 }, sprite: sp, x, y: -720 - w.rand() * 80, vx: (w.rand() - .5) * 3, vy: 9 + w.rand() * 5, grav: .18, r: dd.r, life: 150, age: 0, src, face: 1, bounce: 0, hit: new Set(), rot: w.rand() * 6, ult: true, explode: dd.explode || 48, seed: w.rand(), rain: true }); };
        for (n = 0; n < d.count; n++) w.queue.push({ t: 1 + n * d.every, fn: drop }); }
      if (t > 50) end(f); break; }
    case 'flock': {
      f.vx *= .7; f.inv = Math.max(f.inv, 2); if (t === 22) { const dir = f.face, B = w.arena.blast, src = f; for (let n = 0; n < d.count; n++) w.queue.push({ t: 1 + n * d.every, fn: () => {
        const x = dir > 0 ? B.l + 30 : B.r - 30; if (d.ground) w.minions.push({ d, sprite: d.sprite, x, y: -200 - w.rand() * 180, vx: dir * d.speed, vy: 0, r: d.r, life: 260, age: 0, src, hit: new Set(), face: dir, fly: true, ult: true, hop: w.rand() * 60 });
        else w.shots.push({ d: { ...d, ang: 40, g: .5 }, sprite: d.sprite, x, y: -480 + w.rand() * 470, vx: dir * d.speed * (.8 + w.rand() * .4), vy: 0, r: d.r, life: 180, age: 0, src, face: dir, bounce: 0, hit: new Set(), rot: 0, ult: true, pierce: true, seed: w.rand(), wave: 1, ghost: true }); } }); } if (t > 44) end(f); break; }
    case 'wave': {
      f.inv = Math.max(f.inv, 2); f.vx *= .7; if (t === 22) { const B = w.arena.blast; w.minions.push({ d, sprite: 'tsunami', x: f.face > 0 ? B.l + 20 : B.r - 20, y: 90, vx: f.face * d.speed, vy: 0, r: 80, hh: d.h, life: Math.ceil((B.r - B.l) / d.speed), age: 0, src: f, hit: new Set(), face: f.face, wave: true, ult: true }); w.emit('warn', { text: 'TSUNAMI!' }); } if (t > 44) end(f); break; }
    default: end(f);
  }
}
const trap = (f, d, x, y, still) => ({ d, sprite: d.sprite, x, y, vy: 0, r: d.r, life: d.life, age: 0, src: f, still: !!still, hit: new Map() });

export function stepProjectile(w, s) {
  const d = s.d; s.age++; s.life--;
  if (d.back && s.age > d.back) { const f = s.src, dx = f.x - s.x, dy = mid(f) - s.y, n = Math.hypot(dx, dy) || 1; s.vx += (dx / n * 17 - s.vx) * .14; s.vy += (dy / n * 17 - s.vy) * .14; if (s.age === d.back + 1) s.hit.clear(); if (n < 40 && !f.dead) return false; }
  if (d.homing) { let b = null, bd = 620; for (const o of w.fighters) if (!o.dead && !o.out && !w.same(s.src, o)) { const q = Math.hypot(o.x - s.x, mid(o) - s.y); if (q < bd) { bd = q; b = o; } } if (b) { const n = bd || 1; s.vx += (b.x - s.x) / n * d.homing; s.vy += (mid(b) - s.y) / n * d.homing; const v = Math.hypot(s.vx, s.vy), mx = d.speed * 1.25; if (v > mx) { s.vx *= mx / v; s.vy *= mx / v; } } }
  s.vy += s.grav == null ? d.grav || 0 : s.grav; if (s.wave) s.vy = Math.sin(s.age / 9 + s.seed * 6) * 3; if (d.grow) s.r += d.grow;
  s.x += s.vx; s.y += s.vy; s.rot += (s.vx || 4) * .025;
  let dead = false;
  w.strike(s.src, s.x, s.y, s.r, s.hit, o => { if (dead) return; const ok = w.hit(o, { dmg: d.dmg * s.src.def.pow, kb: d.kb, ang: d.ang == null ? 42 : d.ang, g: d.g, dir: sgn(s.rain ? o.x - s.x : s.vx || s.face), src: s.src, status: d.status, ult: s.ult }); if (!d.pierce && !s.pierce) dead = true; else if (!ok && o.act === 'shield') dead = true; });
  if (!s.ghost) for (const p of w.plats) {
    if (p.gone || s.y < p.y - s.r || Math.abs(s.x - p.x) > p.w / 2 + (p.solid ? s.r * .5 : 0)) continue;
    if (s.vy >= 0 && s.y + s.r >= p.y && s.y - s.vy + s.r <= p.y + 10 + Math.abs(p.dy)) { if (s.bounce > 0) { s.bounce--; s.y = p.y - s.r; s.vy = -Math.max(4, Math.abs(s.vy) * .72); } else if (d.grav || s.grav) dead = true; else if (p.solid) dead = true; }
    else if (p.solid && s.y > p.y + 4 && s.y < p.y + p.h) { if (s.bounce > 0) { s.bounce--; s.vx *= -1; s.x += s.vx * 2; } else if (!d.pierce) dead = true; }
  }
  const B = w.arena.blast; if (s.x < B.l - 60 || s.x > B.r + 60 || s.y > B.b) return false;
  if (dead || s.life <= 0) {
    if (s.explode && dead) { const set = new Set(s.hit); w.strike(s.src, s.x, s.y, s.explode, set, o => w.hit(o, { dmg: d.dmg * .7, kb: d.kb * .8, ang: 60, dir: sgn(o.x - s.x), src: s.src, ult: s.ult })); w.emit('boom', { x: s.x, y: s.y, r: s.explode, small: s.explode < 60 }); }
    else w.emit('puff', { x: s.x, y: s.y, sprite: s.sprite }); return false;
  } return true;
}

export function stepTrap(w, s) {
  const d = s.d; s.age++; if (--s.life <= 0) return false;
  if (!s.still) { s.vy = Math.min(12, s.vy + .6); const fl = w.floorAt(s.x, s.y); s.y += s.vy; if (fl != null && s.y >= fl - 2) { s.y = fl; s.vy = 0; } if (s.y > 500) return false; }
  if (s.age < (d.arm || 10)) return true;
  const cy = s.still ? s.y : s.y - 14;
  if (d.well) { for (const o of w.alive()) { if (w.same(s.src, o)) continue; const dx = s.x - o.x, dy = s.y - mid(o), n = Math.hypot(dx, dy); if (n < d.r * 1.9) { o.vx += dx / (n || 1) * .95; o.vy += dy / (n || 1) * .8; if (o.ground && dy < -20) o.ground = null; if (n < d.r && s.age % 14 === 0) w.hit(o, { dmg: d.dmg * 1.3, kb: 0, src: s.src, dir: 1, light: true }); } } for (const p of w.shots) if (p.src !== s.src) { p.vx += (s.x - p.x) * .004; p.vy += (s.y - p.y) * .004; } return true; }
  for (const o of w.alive()) {
    if (w.same(s.src, o) && !(s.src === o && d.trig && s.age > 150 && !d.slip)) continue; const R = d.trig || d.r;
    if (Math.abs(o.x - s.x) > R * (d.puddle ? 1 : .8) + o.wd * .3 || o.y < cy - (s.still ? s.r : 26) || o.y - o.h > s.y + 20) continue;
    if (d.puddle) { if ((s.hit.get(o) || 0) < w.t) { s.hit.set(o, w.t + 22); w.hit(o, { dmg: d.dmg, kb: 0, src: s.src, dir: 1, light: true, status: d.status }); } continue; }
    if (d.slip) { w.hit(o, { dmg: d.dmg, kb: d.kb, ang: 80, dir: sgn(o.vx || 1), src: s.src, status: d.status }); o.vx = sgn(o.vx || 1) * 9; w.emit('slip', { x: s.x, y: s.y }); return false; }
    w.emit('boom', { x: s.x, y: s.y - 10, r: d.r }); w.strike(null, s.x, s.y - 14, d.r, new Set(), q => { if (q === s.src ? s.age > 150 : !w.same(s.src, q)) w.hit(q, { dmg: d.dmg, kb: d.kb, ang: 68, dir: sgn(q.x - s.x), src: s.src, status: d.status }); }); return false;
  } return true;
}

export function stepMinion(w, m) {
  const d = m.d; m.age++; if (--m.life <= 0) return false; const oy = m.y;
  if (m.wave) { m.x += m.vx; for (const o of w.fighters) if (!o.dead && !o.out && !m.hit.has(o) && !w.same(m.src, o) && Math.abs(o.x - m.x) < m.r + 20 && o.y > -m.hh + 60) { m.hit.add(o); w.hit(o, { dmg: d.dmg, kb: d.kb, ang: 32, dir: m.face, src: m.src, ult: true, pierce: true, g: .6 }); } if (w.ball) if (Math.abs(w.ball.x - m.x) < m.r) w.ball.vx = m.vx * 1.3; return true; }
  if (m.fly) { m.vy += .5; if (m.age % 34 === 0 && m.y > -60) m.vy = -9; } else m.vy = Math.min(13, m.vy + .6);
  m.x += m.vx; m.y += m.vy; for (const p of w.plats) if (!p.gone && Math.abs(m.x - p.x) < p.w / 2 && oy <= p.y + 8 && m.y >= p.y) { m.y = p.y; m.vy = m.fly ? -7 : 0; }
  w.strike(m.src, m.x, m.y - m.r, m.r, m.hit, o => w.hit(o, { dmg: d.dmg, kb: d.kb, ang: 48, dir: m.face, src: m.src, ult: m.ult, g: .7 }));
  const B = w.arena.blast; return m.x > B.l - 80 && m.x < B.r + 80 && m.y < 520;
}

// Bronie z przedmiotów: zastępują zwykły atak na kilka użyć.
const use = (f, act = 'shot', d) => { f.act = 'special'; f.mv = { d, slot: 'h', t: 0, hit: new Set(), n: 0 }; if (--f.held.uses <= 0) f.held = null; };
export const HELD = {
  packa(w, f) { use(f, 0, { type: 'burst', dmg: 19, kb: 13, r: 82, delay: 11, sprite: 'packa' }); },
  kapusta(w, f) { use(f, 0, { type: 'shot', sprite: 'kapusta', dmg: 12, kb: 10, speed: 14, vy: -3, grav: .2, r: 18, life: 90 }); },
  petarda(w, f) { f.held.uses--; const left = f.held.uses; w.traps.push({ d: { sprite: 'petarda', dmg: 20, kb: 14, r: 140, trig: 60 }, sprite: 'petarda', x: f.x + f.face * 60, y: f.y - 30, vy: -4, r: 140, life: 600, age: -30, src: f, hit: new Map() }); if (left <= 0) f.held = null; f.act = 'special'; f.mv = { d: { type: 'shot', speed: 0 }, slot: 'h', t: 7, hit: new Set() }; w.emit('place', { x: f.x, y: f.y }); },
  zamrazarka(w, f) { use(f, 0, { type: 'shot', sprite: 'lod', dmg: 4, kb: 1, speed: 15, r: 16, life: 60, status: ['freeze', 85] }); },
  wieszak(w, f) { use(f, 0, { type: 'shot', sprite: 'wieszak', dmg: 9, kb: 8, speed: 16, back: 22, r: 20, life: 90, pierce: true }); },
};
