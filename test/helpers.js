import assert from 'node:assert/strict';
import { World, NO_INPUT } from '../public/js/sim/world.js';
import { ARENA_IDS } from '../public/js/data/arenas.js';
import { FIGHTER_IDS } from '../public/js/data/fighters.js';
import { MODE_IDS } from '../public/js/data/modes.js';
import { ITEM_IDS } from '../public/js/data/items.js';

export const players = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'B' + i, char: FIGHTER_IDS[i % FIGHTER_IDS.length], bot: 1 + i % 3, ...extra }));
export function run(cfg, max = 60 * 60 * 9) {
  const w = new World(cfg), none = new Map();
  while (!w.over && w.t < max) {
    w.step(none); w.events.length = 0;
    if (w.t % 10 === 0) for (const f of w.fighters) for (const k of ['x', 'y', 'vx', 'vy', 'dmg', 'ult', 'shield']) assert.ok(Number.isFinite(f[k]), `${cfg.arena}/${cfg.options.mode} ${f.char}.${k}=${f[k]} t=${w.t}`);
  }
  return w;
}
export const modeTests = (test, part) => { for (const mode of MODE_IDS.filter((_, i) => i % 3 === part)) test(`tryb ${mode} kończy się na każdej planszy (10 botów)`, () => {
  for (const arena of ARENA_IDS) {
    const pl = players(10); if (mode === 'boss') pl.push({ id: 99, name: 'Szef', char: 'beton', bot: 3, boss: true });
    const w = run({ arena, players: pl, seed: 7, options: { mode, time: 60, lives: 2 } });
    assert.ok(w.over, `${arena} nie skończyła się`);
    assert.equal(w.results.length, pl.length); assert.equal(w.results[0].place, 1);
    if (process.env.LOG) console.log(mode, arena, (w.t / 60).toFixed(0) + 's', 'KO', w.fighters.reduce((s, f) => s + f.stats.kos, 0), 'wpadki', w.fighters.reduce((s, f) => s + f.stats.sd, 0), JSON.stringify(w.teamScore));
  }
}); };
