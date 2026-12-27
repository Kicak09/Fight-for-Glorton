// Ekran główny: poczekalnia, pętla gry, wyniki, komunikacja z telefonami.
import qrcode from '/vendor/qrcode.js';
import { World, NO_INPUT } from './sim/world.js';
import { Renderer } from './gfx/render.js';
import { thumb } from './gfx/arenaArt.js';
import { drawFighter, winPose, poseOf } from './gfx/fighterArt.js';
import { rr, shape, text } from './gfx/draw.js';
import { FIGHTERS, FIGHTER_IDS } from './data/fighters.js';
import { ARENAS, ARENA_IDS } from './data/arenas.js';
import { MODES, MODE_IDS, MUTATORS, MUTATOR_IDS, DEFAULTS } from './data/modes.js';
import { COLORS, TEAMS, HATS, ACCS, BACKS } from './data/cosmetics.js';
import { Sound } from './audio.js';

const $ = id => document.getElementById(id), pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const R = new Renderer($('cv')), S = new Sound();
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } };
const opt = load('wylot-opt', DEFAULTS); if (!MODES[opt.mode]) opt.mode = 'zycia'; if (opt.arena !== 'losowa' && !ARENAS[opt.arena]) opt.arena = 'losowa'; if (!Array.isArray(opt.mutators)) opt.mutators = [];
const players = new Map(); // pid -> {pid, profile, on, kind, team, ready, input}
let phase = 'title', world = null, speed = 1, paused = false, party = null, introT = 0, endT = 0, lastInfo = null, ipIdx = 0, autoNext = 0, ws, retry = 400;

function show(p) { phase = p; for (const s of ['title', 'lobby', 'intro', 'pause', 'results']) $(s).classList.toggle('on', s === p || (s === 'pause' && paused)); }
let msgT; function msg(s) { $('msg').textContent = s; $('msg').classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => $('msg').classList.remove('on'), 3200); }

// ——— Połączenie ———
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }, tell = (pid, m) => send({ t: 'to', pid, m }), all = m => send({ t: 'all', m });
function connect(take) {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=host${take ? '&take=1' : ''}`); ws.binaryType = 'arraybuffer'; let stop = false;
  const box = (h, p, b) => { stop = true; $('b-title').textContent = h; $('b-text').textContent = p; $('b-btn').textContent = b; $('busy').classList.add('on'); };
  ws.onmessage = e => {
    if (typeof e.data !== 'string') return pad(new Uint8Array(e.data)); const m = JSON.parse(e.data);
    if (m.t === 'busy') box('Gra już działa na innym ekranie', 'Możesz przenieść ją tutaj. Telefony połączą się same.', 'Przenieś tutaj');
    else if (m.t === 'replaced') box('Gra przeszła na inny ekran', 'Ta karta już nie steruje rozgrywką.', 'Wróć tutaj');
    else if (m.t === 'host') { $('busy').classList.remove('on'); retry = 400; for (const q of [...players.values()]) if (q.kind === 'pad' && !m.pads.some(z => z.pid === q.pid)) players.delete(q.pid); m.pads.forEach(q => join(q.pid, q.profile, q.on)); lobby(); }
    else if (m.t === 'join') join(m.pid, m.profile, true, m.re); else if (m.t === 'off') { const p = players.get(m.pid); if (p) { p.on = false; p.offAt = Date.now(); p.input = newInput(); lobby(); } } else if (m.t === 'gone') { players.delete(m.pid); lobby(); } else if (m.t === 'cmd') cmd(m.pid, m.c, m.v);
  };
  ws.onclose = () => { if (!stop) { setTimeout(() => connect(true), retry); retry = Math.min(4000, retry * 1.6); } };
}
$('b-btn').onclick = () => { $('busy').classList.remove('on'); connect(true); };

const newInput = () => ({ x: 0, y: 0, bits: 0, c: null, buf: { j: 0, a: 0, s: 0, d: 0, u: 0 }, dir: {} }), KEYS = ['j', 'a', 's', 'd', 'u'];
function join(pid, profile, on, re) {
  let p = players.get(pid); const fresh = !p; if (!p) players.set(pid, p = { pid, kind: 'pad', team: null, ready: false, input: newInput(), pts: 0 }); if (!FIGHTERS[profile.char]) profile.char = pick(FIGHTER_IDS);
  const used = new Set([...players.values()].filter(q => q !== p && q.kind !== 'bot').map(q => q.profile.color)); if (used.has(profile.color)) { const c = COLORS.findIndex((_, i) => !used.has(i)); if (c >= 0) { profile.color = c; tell(pid, { t: 'color', c }); } }
  const wasOn = p.on; p.profile = profile; p.on = on; if (!on && !p.offAt) p.offAt = Date.now(); if (fresh && on) { S.play({ k: 'joined' }); if (inMatch()) msg(`${profile.name} dołączy od następnej rundy`); } const f = inMatch() && world.byId.get(pid); if (f && on && (!wasOn || re)) { p.last = ''; p.input = newInput(); tell(pid, { t: 'you', char: f.char, team: world.teams ? f.team : null }); }
  looks(); lobby();
}
// Pakiet z telefonu: [pid, 1, x, y, trzymane, liczniki naciśnięć x3]
function pad(b) { const p = players.get(b[0]); if (!p || b[1] !== 1) return; const i = p.input; p.inAt = performance.now(); i.x = Math.max(-1, Math.min(1, (b[2] - 127) / 120)); i.y = Math.max(-1, Math.min(1, (b[3] - 127) / 120)); i.bits = b[4]; const c = [b[5] & 15, b[5] >> 4, b[6] & 15, b[6] >> 4, b[7] & 15]; if (i.c) c.forEach((v, k) => { if (v !== i.c[k]) press(i, KEYS[k]); }); i.c = c; }
// Telefon daje znak co najmniej co 0,6 s. Gdy zamilknie, postać staje, zamiast biec w przepaść, a po 3 s walczy sama do jego powrotu.
setInterval(() => { const t = performance.now(); for (const p of players.values()) if (p.kind === 'pad' && p.inAt && t - p.inAt > 1000) { p.input.x = p.input.y = p.input.bits = 0; } }, 200);
function press(i, k) { i.buf[k] = 9; i.dir[k] = [i.x, i.y]; }
// Naciśnięcia czekają do 9 klatek, aż postać skończy poprzedni ruch. Kierunek pamiętamy z chwili naciśnięcia.
function toSim(i, f) {
  const o = { x: i.x, y: i.y, jump: !!(i.bits & 1), att: !!(i.bits & 2), spec: !!(i.bits & 4), shield: !!(i.bits & 8), ult: !!(i.bits & 16), pj: 0, pa: 0, ps: 0, pd: 0, pu: 0 }, b = i.buf, ready = !f.hs && !f.hitstun && (f.act === 'free' || f.act === 'shield' || f.act === 'normal');
  for (const k of KEYS) if (b[k] > 0) { const ok = ready && (f.act !== 'normal' || (k === 'a' && f.mv && f.mv.k.startsWith('jab'))); if (ok) { o['p' + k] = 1; if ((k === 'a' || k === 's') && b[k] < 9 && i.dir[k]) [o.x, o.y] = i.dir[k]; b[k] = 0; if (k !== 'j') break; } else b[k]--; } return o;
}

// ——— Klawiatura i pady ———
const KB = [{ l: 'KeyA', r: 'KeyD', u: 'KeyW', dn: 'KeyS', j: 'Space', a: 'KeyF', s: 'KeyG', d: 'KeyH', x: 'KeyR' }, { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', dn: 'ArrowDown', j: 'ShiftRight', a: 'KeyK', s: 'KeyL', d: 'KeyJ', x: 'KeyO' }], keys = new Set();
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' && (phase === 'game' || paused)) return pause(!paused); if (e.code === 'KeyM' && e.altKey) return; keys.add(e.code); if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return begin(); } if (phase === 'game') { KB.forEach((k, n) => { const p = players.get(101 + n); if (!p) return; kbDir(p, k); for (const [a, b] of [['j', 'j'], ['a', 'a'], ['s', 's'], ['d', 'd'], ['x', 'u']]) if (e.code === k[a]) press(p.input, b); }); if (/Arrow|Space/.test(e.code)) e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const kbDir = (p, k) => { const i = p.input, h = c => keys.has(c); i.x = (h(k.r) ? 1 : 0) - (h(k.l) ? 1 : 0); i.y = (h(k.dn) ? 1 : 0) - (h(k.u) ? 1 : 0); i.bits = (h(k.j) ? 1 : 0) | (h(k.a) ? 2 : 0) | (h(k.s) ? 4 : 0) | (h(k.d) ? 8 : 0); };
function locals() {
  KB.forEach((k, n) => { const p = players.get(101 + n); if (p) kbDir(p, k); });
  const gp = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of gp) { if (!g) continue; const pid = 111 + g.index; let p = players.get(pid); const B = n => !!(g.buttons[n] && g.buttons[n].pressed), st = [B(0), B(2), B(1), B(5) || B(7) || B(4), B(3)]; if (!p) { if (phase === 'lobby' && st.some(Boolean) && players.size < 16) { addLocal(pid, 'gpad', 'Pad ' + (g.index + 1)); } continue; } const i = p.input, ax = g.axes[0] || 0, ay = g.axes[1] || 0; i.x = B(14) ? -1 : B(15) ? 1 : Math.abs(ax) > .2 ? ax : 0; i.y = B(12) ? -1 : B(13) ? 1 : Math.abs(ay) > .25 ? ay : 0; i.bits = st.reduce((s, v, k) => s | (v ? 1 << k : 0), 0); if (p.prev) st.forEach((v, k) => { if (v && !p.prev[k]) press(i, KEYS[k]); }); p.prev = st; }
}
function addLocal(pid, kind, name) { const used = new Set([...players.values()].map(q => q.profile.color)), c = COLORS.findIndex((_, i) => !used.has(i)); players.set(pid, { pid, kind, on: true, team: null, ready: true, input: newInput(), pts: 0, profile: { name, char: pick(FIGHTER_IDS), color: Math.max(0, c), hat: 'domyslna', acc: 'brak', back: 'brak', cry: '' } }); S.play({ k: 'joined' }); looks(); lobby(); }

// ——— Poczekalnia ———
const humans = () => [...players.values()].filter(p => p.kind !== 'bot'), captain = () => { const l = [...players.values()].filter(p => p.kind === 'pad' && p.on).sort((a, b) => a.pid - b.pid); return l[0] ? l[0].pid : 0; };
const BN = ['Stefan', 'Grażyna', 'Bogdan', 'Krysia', 'Zenek', 'Halinka', 'Mietek', 'Jadzia', 'Heniek', 'Bożena', 'Waldek', 'Danka', 'Rysiek', 'Irenka', 'Leszek', 'Wiesia'];
const inMatch = () => phase === 'intro' || phase === 'game';
// W trakcie meczu wygląd jest zamrożony (kolory drużyn), zmiany wejdą w następnej rundzie.
function looks() { if (inMatch()) return; for (const p of players.values()) R.looks.set(p.pid, { ...p.profile }); }
let lobT, cardT = 0; function lobby() { clearTimeout(lobT); lobT = setTimeout(sendLobby, 150); if (phase === 'lobby' && !cardT) cardT = setTimeout(() => { cardT = 0; if (phase === 'lobby') cards(); }, 120); }
function sendLobby() { const cap = captain(); all({ t: 'lobby', phase, paused, cap, opt, party: party && { r: party.r, n: party.n }, players: humans().map(p => ({ pid: p.pid, name: p.profile.name, char: p.profile.char, color: p.profile.color, team: p.team, ready: p.ready, on: p.on })) }); const c = players.get(cap); $('caphint').textContent = c ? `Kapitan: ${c.profile.name} (ustawia grę telefonem)` : 'Ustawieniami steruje też telefon kapitana'; }
function cards() {
  const l = humans().sort((a, b) => a.pid - b.pid), n = l.length, box = $('cards'), tot = Math.max(4, n + (n < 16 ? 1 : 0)), cols = tot <= 4 ? 2 : tot <= 9 ? 3 : 4; $('cnt').textContent = n; $('cntt').textContent = n === 1 ? 'gracz' : n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'gracze' : 'graczy';
  box.style.setProperty('--cols', cols); box.textContent = '';
  for (const p of l) { const c = el('div', 'card' + (p.on ? '' : ' off')), teams = opt.teams > 1 && MODES[opt.mode].teams || MODES[opt.mode].force; c.style.setProperty('--c', teams && p.team != null ? TEAMS[p.team % 4].color : COLORS[p.profile.color][0]); const cv = el('canvas'); c.append(cv); p.cv = cv; const nm = el('div', 'nm', p.profile.name); nm.append(el('i', '', p.on ? (p.profile.cry || FIGHTERS[p.profile.char].name) : 'rozłączony, czekam')); c.append(nm); if (p.kind === 'pad') c.append(el('div', 'tag' + (p.ready ? ' ok' : ''), p.ready ? 'Gotowy' : 'Wybiera')); else { c.title = 'Kliknij, aby zmienić postać'; c.style.cursor = 'pointer'; c.onclick = () => { p.profile.char = FIGHTER_IDS[(FIGHTER_IDS.indexOf(p.profile.char) + 1) % FIGHTER_IDS.length]; p.profile.hat = Math.random() < .5 ? 'domyslna' : pick(HATS)[0]; looks(); cards(); }; } const x = el('button', 'x', '✕'); x.title = 'Usuń gracza'; x.onclick = e => { e.stopPropagation(); if (p.kind === 'pad') send({ t: 'kick', pid: p.pid }); players.delete(p.pid); lobby(); }; c.append(x); box.append(c); }
  for (let i = n; i < tot; i++) box.append(el('div', 'empty', i === n ? 'Zeskanuj kod i dołącz' : ''));
  const kb = l.filter(p => p.kind === 'kb'); $('keys').hidden = !kb.length; $('keys').textContent = kb.map(p => p.pid === 101 ? `${p.profile.name}: WASD, skok Spacja, cios F, moc G, tarcza H, SUPER R.` : `${p.profile.name}: strzałki, skok prawy Shift, cios K, moc L, tarcza J, SUPER O.`).join('  ');
}
function setOpt(k, v) {
  if (!(k in DEFAULTS)) return; if (k === 'mode' && !MODES[v]) return; if (k === 'arena' && v !== 'losowa' && !ARENAS[v]) return; if (k === 'mutators') v = Array.isArray(v) ? v.filter(m => MUTATORS[m]) : [];
  const lim = { lives: [1, 9], time: [60, 600], teams: [0, 4], items: [0, 3], bots: [0, 10], botLevel: [1, 3], rounds: [3, 15] }[k]; if (lim) { v = Math.max(lim[0], Math.min(lim[1], v | 0)); if (k === 'teams' && v === 1) v = opt.teams > 1 ? 0 : 2; } if (['party', 'roulette', 'friendly'].includes(k)) v = !!v; opt[k] = v; try { localStorage.setItem('wylot-opt', JSON.stringify(opt)); } catch { } S.play({ k: 'ui' }); drawOpts(); lobby();
}
function drawOpts() {
  const o = $('opts'), M = MODES[opt.mode], top = o.scrollTop; o.textContent = ''; const btn = (s, f, l) => { const b = el('button', '', s); b.onclick = f; if (l) b.setAttribute('aria-label', l); return b; };
  const row = (n, val, dn, up) => { const r = el('div', 'row'), v = el('div', 'v'); r.append(el('label', '', n)); v.append(btn('◀', dn, n + ': mniej'), el('span', '', val), btn('▶', up, n + ': więcej')); r.append(v); o.append(r); }, cyc = (a, v, d) => a[(a.indexOf(v) + d + a.length) % a.length];
  row('Rozgrywka', opt.party ? `Turniej: ${opt.rounds} rund` : 'Jeden mecz', () => setOpt('party', !opt.party), () => setOpt('party', !opt.party)); if (opt.party) row('Liczba rund', opt.rounds, () => setOpt('rounds', opt.rounds - 1), () => setOpt('rounds', opt.rounds + 1));
  if (!opt.party) { const m = el('div', 'modebox'), v = el('div', 'v'); v.append(btn('◀', () => setOpt('mode', cyc(MODE_IDS, opt.mode, -1)), 'Poprzedni tryb'), el('h3', '', M.name), btn('▶', () => setOpt('mode', cyc(MODE_IDS, opt.mode, 1)), 'Następny tryb')); m.append(v, el('p', '', M.desc)); o.append(m);
    const a = el('div', 'arena'), ids = ['losowa', ...ARENA_IDS], A = ARENAS[opt.arena]; a.append(opt.arena === 'losowa' ? mystery() : thumb(opt.arena, 520, 200)); const d = el('div'); d.append(el('h3', '', A ? A.name : 'Losowa plansza'), el('p', '', A ? A.desc : 'Los zdecyduje za was.')); const p = btn('◀', () => setOpt('arena', cyc(ids, opt.arena, -1)), 'Poprzednia plansza'), n = btn('▶', () => setOpt('arena', cyc(ids, opt.arena, 1)), 'Następna plansza'); p.className = 'p'; n.className = 'n'; a.append(d, p, n); o.append(a); }
  else o.append(Object.assign(el('div', 'modebox'), { innerHTML: '<h3>Turniej</h3><p>Każda runda to inny tryb i inna plansza. Punkty się sumują.</p>' }));
  if (opt.party || M.lives) row('Życia', opt.lives, () => setOpt('lives', opt.lives - 1), () => setOpt('lives', opt.lives + 1)); if (opt.party || M.time) row('Czas', `${opt.time / 60 | 0}:${String(opt.time % 60).padStart(2, '0')}`, () => setOpt('time', opt.time - 30), () => setOpt('time', opt.time + 30)); if (!opt.party && M.teams) row('Drużyny', opt.teams > 1 ? opt.teams : 'Każdy za siebie', () => setOpt('teams', opt.teams <= 2 ? (opt.teams ? 0 : 4) : opt.teams - 1), () => setOpt('teams', opt.teams < 2 ? 2 : opt.teams === 4 ? 0 : opt.teams + 1));
  row('Boty', opt.bots || 'Brak', () => setOpt('bots', opt.bots - 1), () => setOpt('bots', opt.bots + 1)); row('Siła botów', ['', 'Gapy', 'Normalne', 'Zakapiory'][opt.botLevel], () => setOpt('botLevel', opt.botLevel - 1), () => setOpt('botLevel', opt.botLevel + 1)); row('Przedmioty', ['Brak', 'Mało', 'Normalnie', 'Dużo'][opt.items], () => setOpt('items', opt.items - 1), () => setOpt('items', opt.items + 1));
  const c = el('div', 'chips'), ch = (n, on, f, t) => { const b = btn(n, f); b.className = on ? 'on' : ''; b.title = t || ''; b.setAttribute('aria-pressed', on); c.append(b); }; ch('Losowe utrudnienie', opt.roulette, () => setOpt('roulette', !opt.roulette), 'Co mecz inny modyfikator'); for (const m of MUTATOR_IDS) ch(MUTATORS[m].name, opt.mutators.includes(m), () => setOpt('mutators', opt.mutators.includes(m) ? opt.mutators.filter(q => q !== m) : [...opt.mutators, m]), MUTATORS[m].desc); o.append(c); o.scrollTop = top;
}
function mystery() { const c = el('canvas'); c.width = 520; c.height = 200; const g = c.getContext('2d'), ids = shuffle(ARENA_IDS).slice(0, 4); g.fillStyle = '#1d1316'; g.fillRect(0, 0, 520, 200); ids.forEach((id, i) => { g.fillStyle = COLORS[(i * 5 + 2) % 16][0]; g.beginPath(); g.moveTo(i * 130 + 24, 0); g.lineTo(i * 130 + 154, 0); g.lineTo(i * 130 + 106, 200); g.lineTo(i * 130 - 24, 200); g.fill(); }); g.fillStyle = 'rgba(12,6,8,.55)'; g.fillRect(0, 0, 520, 200); text(g, '?', 260, 70, 110, '#e2d1a8'); return c; }

// Kto rozłączył się w poczekalni na dłużej niż 45 s, zwalnia miejsce.
setInterval(() => { if (phase === 'lobby') for (const p of [...players.values()]) if (p.kind === 'pad' && !p.on && Date.now() - p.offAt > 180000) { send({ t: 'kick', pid: p.pid }); players.delete(p.pid); lobby(); } }, 5000);

// ——— Mecz ———
const lastPlayed = { mode: null, arena: null };
function startMatch() {
  if (phase !== 'lobby' && phase !== 'results') return; if (phase === 'lobby') { party = opt.party ? { r: 0, n: opt.rounds } : null; for (const p of players.values()) p.pts = 0; }
  const o = { ...opt, mutators: opt.mutators.slice() }; let hum = humans().filter(p => p.on);
  for (const [k, p] of [...players]) if (p.kind === 'bot' && !(party && party.r > 0)) players.delete(k);
  const have = [...players.values()].filter(p => p.kind === 'bot').length; let need = party && party.r > 0 ? 0 : Math.min(16 - hum.length, opt.bots); if (hum.length + need + have < 2) { need = 3; if (hum.length) msg('Mało was, więc dorzucam trzy boty'); }
  const used = new Set(humans().map(p => p.profile.color)), nm = shuffle(BN); for (let i = 0; i < need; i++) { const cs = COLORS.map((_, q) => q).filter(q => !used.has(q)), c = cs.length ? pick(cs) : i; used.add(c); const r = Math.random; players.set(201 + i, { pid: 201 + i, kind: 'bot', on: true, pts: 0, input: newInput(), profile: { name: nm[i], char: pick(FIGHTER_IDS), color: c, hat: r() < .5 ? 'domyslna' : pick(HATS)[0], acc: r() < .6 ? 'brak' : pick(ACCS)[0], back: r() < .6 ? 'brak' : pick(BACKS)[0], cry: '' } }); }
  const list = [...hum, ...[...players.values()].filter(p => p.kind === 'bot')].slice(0, 16);
  if (party) { party.r++; const ms = MODE_IDS.filter(m => list.length >= MODES[m].min && m !== lastPlayed.mode && m !== 'boss'); if (!party.bag || !party.bag.length) party.bag = shuffle(ms); let i = party.bag.findIndex(m => m !== lastPlayed.mode); o.mode = party.bag.splice(Math.max(0, i), 1)[0]; o.teams = MODES[o.mode].teams && list.length > 3 && Math.random() < .35 ? 2 : 0; o.time = Math.min(o.time, 120); if (party.r > 1 && Math.random() < .4) o.mutators = [pick(MUTATOR_IDS)]; o.arena = 'losowa'; }
  if (list.length < MODES[o.mode].min) { msg(`${MODES[o.mode].name}: potrzeba co najmniej ${MODES[o.mode].min} graczy, więc gramy „${MODES.zycia.name}”`); o.mode = 'zycia'; }
  if (o.roulette && !party) o.mutators = [...new Set([...o.mutators, pick(MUTATOR_IDS)])]; const arena = o.arena === 'losowa' ? pick(ARENA_IDS.filter(a => a !== lastPlayed.arena)) : o.arena; lastPlayed.mode = o.mode; lastPlayed.arena = arena;
  const md = MODES[o.mode], teams = md.force || (md.teams && o.teams > 1 ? o.teams : 0), size = Array(teams).fill(0), defs = list.map(p => ({ id: p.pid, name: p.profile.name, char: p.profile.char, bot: p.kind === 'bot' ? o.botLevel : 0, team: 0 }));
  if (teams) { const pref = new Map(list.map(p => [p.pid, p.team])), cap = Math.ceil(list.length / teams); for (const d of defs) { const t = pref.get(d.id); d.team = t != null && t < teams && size[t] < cap ? t : null; if (d.team != null) size[d.team]++; } for (const d of shuffle(defs)) if (d.team == null) { const t = size.indexOf(Math.min(...size)); d.team = t; size[t]++; } }
  if (o.mode === 'boss') defs.push({ id: 250, name: 'Szef', char: pick(FIGHTER_IDS), bot: Math.min(3, o.botLevel + 1), boss: true });
  looks(); if (teams) for (const d of defs) R.looks.set(d.id, { ...R.looks.get(d.id), col: TEAMS[d.team].color }); if (o.mode === 'boss') R.looks.set(250, { char: defs[defs.length - 1].char, color: 12, hat: 'korona', acc: 'opaska', back: 'peleryna' });
  for (const p of players.values()) { p.input = newInput(); p.last = ''; }
  world = new World({ arena, players: defs, options: o }); R.reset(world); R.warm(world); document.title = 'WYLOT! ' + md.name; paused = false; speed = 1; endT = 0; introT = 4.2; countN = 9;
  $('i-round').textContent = party ? `Runda ${party.r} z ${party.n}` : ''; $('i-mode').textContent = md.name + (teams && !md.force ? ' (drużyny)' : ''); $('i-desc').textContent = md.desc; $('i-arena').textContent = ARENAS[arena].name; $('i-mut').textContent = o.mutators.map(m => MUTATORS[m].name).join(', '); $('count').textContent = '';
  show('intro'); S.music(arena, ARENAS[arena].tempo); sendLobby(); all({ t: 'game', mode: o.mode, name: md.name, desc: md.desc }); for (const d of defs) if (!d.bot) tell(d.id, { t: 'you', char: d.char, team: teams ? d.team : null });
}
let countN = 9;
function finish() {
  const W = world, res = W.results.filter(r => !r.boss), pts = [10, 7, 5, 4, 3, 2]; const bossWin = W.mode === 'boss' && W.results.find(r => r.boss).place === 1;
  if (party) for (const r of res) { const p = players.get(r.id); if (p) { r.add = W.teams ? (r.place === 1 ? 8 : 2) : (pts[r.place - 1] || 1); p.pts += r.add; } }
  const last = party && party.r >= party.n, st = party ? res.slice().sort((a, b) => ptsOf(b) - ptsOf(a)) : res;
  $('r-title').textContent = party ? (last ? `Turniej wygrywa ${st[0].name}!` : `Po rundzie ${party.r} z ${party.n}`) : W.mode === 'boss' ? (bossWin ? 'Szef was rozniósł' : 'Szef wyleciał z roboty!') : W.mode === 'zaraza' ? (W.fighters.some(f => !f.zombie) ? 'Ktoś przetrwał zarazę!' : 'Zaraza wygrała') : W.teams ? (W.winTeams.length > 1 ? 'Remis!' : `Wygrywają ${TEAMS[W.winTeams[0]].name}!`) : `Wygrywa ${res[0].name}!`;
  const T = $('r-table'); T.textContent = ''; T.style.setProperty('--rows', Math.ceil(st.length / (st.length > 5 ? 2 : 1))); let pl = 0, pv = null; st.forEach((r, i) => { const v = party ? ptsOf(r) : null; if (party) { if (v !== pv) { pl = i + 1; pv = v; } } else pl = r.place; const d = el('div', 'rr'); d.style.setProperty('--c', R.col(W.byId.get(r.id))); d.append(el('b', '', pl + '.'), el('span', '', r.name), el('em', '', party ? `${v} pkt (+${r.add})` : `${r.stats.kos} KO, ${Math.round(r.stats.dealt)} obrażeń`)); T.append(d); r.show = pl; });
  const A = $('r-awards'); A.textContent = ''; const best = (k, n, fmt, min) => { const b = res.slice().sort((a, q) => q.stats[k] - a.stats[k])[0]; if (b && b.stats[k] >= min) { const d = el('div', 'aw'); d.append(el('b', '', n + ' '), `${b.name}, ${fmt(b.stats[k])}`); A.append(d); } }; best('kos', 'Bramkarz:', v => `${v} wyrzuconych`, 1); best('bestHit', 'Cios wieczoru:', v => `${Math.round(v)}%`, 8); best('taken', 'Worek treningowy:', v => `${Math.round(v)} przyjętych`, 30); best('sd', 'Sam sobie winien:', v => `${v} × wypadł bez pomocy`, 1); best('items', 'Zbieracz:', v => `${v} przedmiotów`, 2);
  winners = st.slice(0, 3).map(r => ({ look: R.looks.get(r.id), name: r.name, place: r.show, cry: (players.get(r.id) || {}).profile?.cry })); podT = 0; $('next').textContent = party && !last ? 'Następna runda' : 'Do poczekalni'; autoNext = party && !last ? 16 : 0; show('results'); S.music('wyniki', 96, true); all({ t: 'over', last: !party || last }); for (const r of st) tell(r.id, { t: 'place', place: r.show, n: st.length, pts: party ? ptsOf(r) : null }); if (party && last) party.done = true; sendLobby();
}
const ptsOf = r => (players.get(r.id) || { pts: 0 }).pts; let winners = [], podT = 0;
function toLobby() { party = null; paused = false; for (const [k, p] of [...players]) { if (p.kind === 'bot') players.delete(k); else p.ready = p.kind !== 'pad'; } attract(); show('lobby'); drawOpts(); cards(); sendLobby(); S.music('lobby', 100, true); }
function next() { if (phase !== 'results') return; if (party && !party.done) startMatch(); else toLobby(); }
function pause(v) { if (phase !== 'game') return; paused = v; $('pause').classList.toggle('on', v); sendLobby(); }
function attract() { const l = shuffle(FIGHTER_IDS).slice(0, 7), arena = pick(ARENA_IDS); l.forEach((char, i) => R.looks.set(300 + i, { char, color: i, hat: 'domyslna' })); world = new World({ arena, players: l.map((char, i) => ({ id: 300 + i, name: '', char, bot: 2 })), options: { ...DEFAULTS, mode: 'czas', time: 9999 } }); R.reset(world); }

function cmd(pid, c, v) {
  const p = players.get(pid); if (!p) return; const cap = pid === captain();
  if (c === 'ready') { p.ready = !!v; S.play({ k: 'ui' }); lobby(); } else if (c === 'team') { p.team = v == null ? null : Math.max(0, Math.min(3, v | 0)); lobby(); } else if (c === 'pause' && phase === 'game') { pause(!paused); }
  else if (c === 'cry') { S.play({ k: 'ui' }); } if (!cap) return; if (c === 'opt' && phase === 'lobby' && v) setOpt(String(v.k), v.v); else if (c === 'start') { if (phase === 'title') begin(); if (phase === 'lobby') startMatch(); } else if (c === 'next') next(); else if (c === 'resume') pause(false); else if (c === 'quit' && paused) toLobby();
}

// ——— Pętla ———
let cardI = 0, lobF = 0, prev = performance.now(), acc = 0, stT = 0; const inputs = new Map();
function step() { for (const f of world.fighters) { const p = players.get(f.id); if (!p || f.id >= 200) continue; const away = !p.on || p.kind === 'pad' && p.inAt && performance.now() - p.inAt > 3000; f.bot = away ? 1 : 0; inputs.set(f.id, toSim(p.input, f)); } world.step(inputs); }
function events(quiet) { for (const e of world.events) { R.event(e, world); if (!quiet) { S.play(e); if (e.k === 'hit' && e.id < 100 && !e.light) tell(e.id, { t: 'v', p: Math.round(e.p) }); else if (e.k === 'ko') { if (e.id < 100) tell(e.id, { t: 'v', p: 40, ko: 1 }); if (e.by && e.by < 100) tell(e.by, { t: 'v', p: 15, won: 1 }); } else if (e.k === 'item' && e.id < 100) tell(e.id, { t: 'it', n: e.name }); else if (e.k === 'nope' && e.id < 100) tell(e.id, { t: 'nope' }); } } world.events.length = 0; }
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(.1, (now - prev) / 1000); prev = now; if (!world) return; const t0 = performance.now(); locals(); const quiet = phase === 'title' || phase === 'lobby' || phase === 'results';
  if (phase === 'intro') { introT -= raw; const n = Math.ceil(introT - .7); if (n !== countN && n <= 3) { countN = n; $('count').textContent = n > 0 ? n : 'BIJ!'; S.play({ k: n > 0 ? 'count' : 'go' }); if (n === 2) $('intro').querySelector('.box').style.visibility = 'hidden'; } if (introT <= .7) { show('game'); $('intro').classList.add('on'); setTimeout(() => { if (phase === 'game') $('intro').classList.remove('on'); $('intro').querySelector('.box').style.visibility = ''; }, 600); prev = performance.now(); acc = 0; } }
  if (!paused && phase !== 'intro') { acc += raw * speed; let n = 0; while (acc >= 1 / 60 && n++ < 6) { acc -= 1 / 60; step(); events(quiet); } if (n >= 6) acc = 0; }
  if (phase === 'game' && world.over) { speed = endT < .9 ? .28 : 1; endT += raw; if (endT > 3) finish(); }
  if (quiet && world.over) attract();
  if (phase !== 'lobby' || ++lobF % 3 === 0) R.draw(world, paused ? 0 : raw * (speed < 1 ? .4 : 1), { noHud: quiet, noTags: quiet }); R.perf(performance.now() - t0 > 14 ? raw * 1000 : Math.min(raw * 1000, 18));
  if (phase === 'lobby') { const l = [...players.values()].filter(p => p.cv && p.cv.isConnected); for (let i = 0; i < Math.min(l.length, 3); i++) stage(l[cardI++ % l.length], now / 1000); } // po trzy karty na klatkę, żeby tłum nie dławił ekranu
  if (phase === 'results') { podT += raw; podium(); if (autoNext > 0) { autoNext -= raw; $('next').textContent = `Następna runda (${Math.max(0, Math.ceil(autoNext))})`; if (autoNext <= 0) next(); } }
  if ((stT += raw) > .2 && phase === 'game') { stT = 0; for (const f of world.fighters) if (f.id < 100) { const m = { t: 'st', d: Math.round(f.dmg), l: MODES[world.mode].lives ? f.lives : null, s: f.score, u: Math.floor(f.ult / 4) * 4, x: f.out ? 2 : f.dead ? 1 : 0, h: f.held ? f.held.uses : 0, q: f.st.confuse ? 1 : 0, c: ['n', 's', 'd'].filter(k => f.cd[k] > 12).join('') }, j = JSON.stringify(m), p = players.get(f.id); if (p && p.last !== j) { p.last = j; tell(f.id, m); } } }
}
function stage(p, t) { const c = p.cv, d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.clearRect(0, 0, w, h); const k = Math.min(h / 178, w / 128); g.save(); g.translate(w / 2 - 4 * k, h * .8); g.scale(k, k); drawFighter(g, p.profile, p.ready && p.kind === 'pad' ? winPose(t, p.pid) : poseOf({ run: 0, vx: 0, vy: 0, face: 1, id: p.pid, st: {}, ground: 1, act: 'free' }, t), t); g.restore(); }
function podium() { const c = $('podium'), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.clearRect(0, 0, w, h); const k = h / 330; g.save(); g.translate(w / 2, h); g.scale(k, k); [[0, 0, 128], [1, -190, 84], [2, 190, 54]].forEach(([i, x, H]) => { const q = winners[i]; if (!q) return; const up = Math.min(1, Math.max(0, podT * 2.4 - (2 - i) * .7)), e = 1 - (1 - up) ** 3, y = -H * e; shape(g, z => rr(z, x - 82, y, 164, H + 20, 8), ['#a87c34', '#77747a', '#6e4a30'][Math.min(2, q.place - 1)], { d: 12, lw: 4 }); text(g, q.place + '', x, y + 32, 40, '#fff'); g.save(); g.translate(x, y); g.scale(i ? 1.12 : 1.32, i ? 1.12 : 1.32); if (up > 0) drawFighter(g, q.look, winPose(podT, i), podT); g.restore(); if (i === 0 && q.cry && podT > 1.2) { g.font = "22px 'Grenze Gotisch'"; const tw = g.measureText(q.cry).width + 34; shape(g, z => { rr(z, 78, y - 186, tw, 46, 4); }, '#e2d1a8', { d: 4 }); g.fillStyle = '#0b070c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.cry, 78 + tw / 2, y - 162); } }); g.restore(); }

// ——— Kod QR ———
function drawQR(url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), c = $('qr'), s = Math.floor(400 / (n + 4)), o = Math.floor((400 - n * s) / 2), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.fillStyle = '#0b070c'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(o + x * s, o + y * s, s, s); }
async function address() { const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname); let base = location.origin; try { lastInfo = await (await fetch('/info')).json(); } catch { } if (local && lastInfo && lastInfo.addresses.length) { const a = lastInfo.addresses[ipIdx % lastInfo.addresses.length]; base = `http://${a.address}:${lastInfo.port}`; $('ip').hidden = lastInfo.addresses.length < 2; } $('url').textContent = base.replace('http://', '') + '/p'; drawQR(base + '/p'); if (local && lastInfo && !lastInfo.addresses.length) msg('Nie widzę sieci lokalnej. Połącz komputer z Wi-Fi i odśwież stronę.'); }

function begin() { if (phase !== 'title') return; S.start(); show('lobby'); drawOpts(); cards(); sendLobby(); S.music('lobby', 100, true); }
$('go').onclick = begin; $('start').onclick = startMatch; $('next').onclick = next; $('ip').onclick = () => { ipIdx++; address(); };
$('addkb').onclick = () => { const pid = !players.has(101) ? 101 : !players.has(102) ? 102 : 0; if (pid) addLocal(pid, 'kb', 'Klawisz ' + (pid - 100)); else msg('Na jednej klawiaturze mieszczą się dwie osoby'); $('addkb').blur(); };
$('full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => msg('Naciśnij F11, żeby włączyć pełny ekran')); };
$('snd').onclick = () => { const s = S.on ? (S.mus ? 1 : 2) : 0; S.volume(s === 0 ? .5 : 0, s !== 2); $('snd').textContent = ['Dźwięk: wł.', 'Dźwięk: bez muzyki', 'Dźwięk: wył.'][s === 0 ? 0 : s]; };
$('pause').onclick = e => { const c = e.target.dataset.c; if (c === 'resume') pause(false); if (c === 'quit') toLobby(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'game' && !world.over) pause(true); });
if (navigator.wakeLock) { const wl = () => navigator.wakeLock.request('screen').catch(() => { }); wl(); document.addEventListener('visibilitychange', () => { if (!document.hidden) wl(); }); }
window.__wylot = { get world() { return world; }, get phase() { return phase; }, players, opt, R, startMatch, setOpt, toLobby };
Promise.all([document.fonts.load("20px 'Grenze Gotisch'", 'Aą'), document.fonts.load("800 20px 'Grenze'", 'Aą')]).finally(() => { attract(); address(); connect(); requestAnimationFrame(frame); });
