// Balans: setki meczów botów o równej sile, na 4 wątkach. Użycie: node tools/balance.mjs [mecze]
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { World } from '../public/js/sim/world.js';
import { ARENA_IDS } from '../public/js/data/arenas.js';
import { FIGHTER_IDS } from '../public/js/data/fighters.js';
const s = {}, ko = [], per = 7; for (const c of FIGHTER_IDS) s[c] = { g: 0, win: 0, kos: 0, falls: 0, dealt: 0 };
let time = 0;
function play(g) {
  const rs = new World({ arena: 'blok', seed: g * 77 + 5, players: [{ id: 1, char: 'halina' }], options: {} });
  const l = FIGHTER_IDS.map(c => [rs.rand(), c]).sort((a, b) => a[0] - b[0]).slice(0, per).map(q => q[1]);
  const w = new World({ arena: ARENA_IDS[g % ARENA_IDS.length], seed: g + 1, players: l.map((char, i) => ({ id: i, name: char, char, bot: 3 })), options: { mode: 'zycia', lives: 3, items: 1 } });
  const m = new Map(), k0 = w.kill.bind(w); w.kill = (f, ...a) => { if (!f.dead) ko.push(f.dmg); k0(f, ...a); };
  while (!w.over) { w.step(m); w.events.length = 0; } time += w.t / 60;
  for (const f of w.fighters) { const q = s[f.char]; q.g++; q.kos += f.stats.kos; q.falls += f.stats.falls; q.dealt += f.stats.dealt; } s[w.fighters.find(f => f.id === w.results[0].id).char].win++;
}
if (!isMainThread) { for (let g = workerData.i; g < workerData.N; g += 4) play(g); parentPort.postMessage({ s, ko, time }); }
else {
  const N = +process.argv[2] || 200;
  const parts = await Promise.all([0, 1, 2, 3].map(i => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { i, N } }); w.on('message', ok); w.on('error', no); })));
  for (const p of parts) { time += p.time; ko.push(...p.ko); for (const c of FIGHTER_IDS) for (const k in s[c]) s[c][k] += p.s[c][k]; }
ko.sort((a, b) => a - b); console.log('śr. czas', (time / N).toFixed(0), 's; % przy wyrzuceniu: ', [.1, .25, .5, .75, .9].map(q => ko[ko.length * q | 0].toFixed(0)).join(' / '));
console.table(Object.fromEntries(Object.entries(s).sort((a, b) => b[1].win / b[1].g - a[1].win / a[1].g).map(([c, q]) => [c, { 'wygrane %': +(q.win / q.g * 100).toFixed(0), KO: +(q.kos / q.g).toFixed(2), upadki: +(q.falls / q.g).toFixed(2), obrażenia: Math.round(q.dealt / q.g) }])));
}
