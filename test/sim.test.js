import test from 'node:test';
import assert from 'node:assert/strict';
import { World, NO_INPUT } from '../public/js/sim/world.js';
import { FIGHTER_IDS } from '../public/js/data/fighters.js';
import { ITEM_IDS } from '../public/js/data/items.js';
import { ARENA_IDS } from '../public/js/data/arenas.js';
import { DEFAULTS } from '../public/js/data/modes.js';
import { players } from './helpers.js';
test('każda moc każdego zawodnika działa na ziemi i w powietrzu', () => {
  const dirs = { n: [0, 0], s: [1, 0], u: [0, -1], d: [0, 1] };
  for (const char of FIGHTER_IDS) for (const slot of ['n', 's', 'u', 'd', 'x']) for (const air of [0, 1]) {
    const w = new World({ arena: 'wesele', seed: 3, players: [{ id: 1, name: 'a', char }, { id: 2, name: 'b', char: 'beton' }], options: { mode: 'zycia', items: 0 } });
    const [f, o] = w.fighters, inp = new Map(); for (let i = 0; i < 5; i++) w.step(inp);
    f.x = -100; o.x = slot === 's' ? 40 : slot === 'd' ? -50 : -20; f.face = 1; o.inv = 0; f.ult = 100; if (air) { f.y = -200; f.ground = null; o.y = -200; }
    let acted = false; const [x, y] = dirs[slot] || [0, 0];
    for (let i = 0; i < 260; i++) { o.inv = 0; if (i < 40) { o.x = slot === 'x' && i < 5 ? 60 : o.x; } inp.set(1, i === 0 ? { ...NO_INPUT, x, y, ps: slot === 'x' ? 0 : 1, pu: slot === 'x' ? 1 : 0 } : NO_INPUT); w.step(inp); if (f.act === 'special') acted = true; }
    assert.ok(acted, `${char}.${slot} nie ruszyło`); assert.notEqual(f.act, 'special', `${char}.${slot} nie kończy się`);
    if (slot === 'x') assert.ok(o.dmg > 0 || o.stats.falls || f.def.moves.x.type === 'rain', `${char} SUPER bez obrażeń`);
  }
});
test('wszystkie przedmioty działają', () => {
  for (const kind of ITEM_IDS) {
    const w = new World({ arena: 'blok', seed: 1, players: players(3, { bot: 0 }), options: { mode: 'zycia', items: 0 } }); const f = w.fighters[0]; f.dmg = 50; w.step(new Map()); w.pickup(f, kind);
    const m = new Map(); for (let i = 0; i < 400; i++) { m.set(1, { ...NO_INPUT, pa: i % 40 === 5 ? 1 : 0 }); w.step(m); } assert.ok(!f.held, kind + ' nie zużywa się');
  }
});
test('większe obrażenia to dalszy lot, tarcza chroni, drużyna nie rani swoich', () => {
  const mk = o => new World({ arena: 'blok', seed: 1, players: players(4, { bot: 0 }), options: { mode: 'zycia', items: 0, ...o } });
  const kb = d => { const w = mk(), f = w.fighters[1]; f.inv = 0; f.dmg = d; w.hit(f, { dmg: 10, kb: 6, ang: 45, dir: 1, src: w.fighters[0] }); return Math.hypot(f.vx, f.vy); };
  assert.ok(kb(120) > kb(0) * 1.8);
  let w = mk(), f = w.fighters[1]; f.inv = 0; f.act = 'shield'; w.hit(f, { dmg: 10, kb: 6, dir: 1, src: w.fighters[0] }); assert.equal(f.dmg, 0);
  w = mk({ teams: 2 }); assert.ok(w.same(w.fighters[0], w.fighters[2])); assert.ok(!w.same(w.fighters[0], w.fighters[1]));
});

test('postać nigdy nie przeskakuje po planszy bez smugi', () => {
  for (const [n, arena] of ARENA_IDS.entries()) {
    const w = new World({ arena, seed: 11 + n, players: Array.from({ length: 10 }, (_, i) => ({ id: i, name: 'b', char: FIGHTER_IDS[(i + n) % FIGHTER_IDS.length], bot: 3 })), options: { ...DEFAULTS, lives: 9, mode: 'zycia' } }), m = new Map();
    for (let t = 0; t < 1500 && !w.over; t++) {
      const pre = w.fighters.map(f => [f.x, f.y, f.dead, Math.hypot(f.vx, f.vy)]); w.step(m); const zap = w.events.some(e => e.k === 'zap'); w.events.length = 0; if (zap) continue;
      w.fighters.forEach((f, i) => { const [x, y, dead, v] = pre[i]; if (dead || f.dead || f.out) return; const d = Math.hypot(f.x - x, f.y - y); assert.ok(d < Math.max(v, Math.hypot(f.vx, f.vy)) + 70, `${arena} ${f.char} skok o ${Math.round(d)} w klatce ${t}`); });
    }
  }
});
test('szybki upadek na dach kończy się na dachu, nie na krawędzi', () => {
  const w = new World({ arena: 'kuchnia', seed: 1, players: [{ id: 1, name: 'a', char: 'halina' }, { id: 2, name: 'b', char: 'yeti' }], options: { ...DEFAULTS, mode: 'zycia', items: 0 } }), f = w.fighters[0], m = new Map();
  for (let y = 0; y < 24; y++) { f.x = 150; f.y = -40 - y; f.vy = 22; f.vx = 0; f.ground = null; f.fast = true; f.act = 'free'; for (let t = 0; t < 8; t++) w.step(m); assert.ok(Math.abs(f.x - 150) < 40 && f.ground, `x=${f.x} przy starcie ${-40 - y}`); }
});
