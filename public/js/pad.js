// Telefon: kreator postaci, panel kapitana i kontroler.
import { FIGHTERS, FIGHTER_IDS } from './data/fighters.js';
import { COLORS, TEAMS, HATS, ACCS, BACKS } from './data/cosmetics.js';
import { MODES, MODE_IDS, MUTATORS, MUTATOR_IDS } from './data/modes.js';
import { ARENAS, ARENA_IDS } from './data/arenas.js';
import { drawFighter, winPose, poseOf, drawHead } from './gfx/fighterArt.js';

const $ = id => document.getElementById(id), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const mem = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
const rid = () => Array.from({ length: 18 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
const token = (location.hash.match(/t=([\w-]{6,40})/) || [])[1] || mem.get('wylot-t') || rid(); if (!location.hash.includes('t=')) mem.set('wylot-t', token);
const R = a => a[Math.floor(Math.random() * a.length)];
let me = { name: '', char: R(FIGHTER_IDS), color: Math.floor(Math.random() * 16), hat: 'domyslna', acc: 'brak', back: 'brak', cry: '', photo: null }; try { me = { ...me, ...JSON.parse(mem.get('wylot-me') || '{}') }; } catch { } if (!FIGHTERS[me.char]) me.char = 'halina';
let cfg = { size: 1, flip: false, up: false, vib: true }; try { cfg = { ...cfg, ...JSON.parse(mem.get('wylot-cfg') || '{}') }; } catch { }
let ws, pid = 0, L = null, tab = 'hero', ready = false, playing = false, st = {}, teamCol = null, tvOn = true, retry = 300, lastMode = null;

// ——— Połączenie ———
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }, cmd = (c, v) => send({ t: 'cmd', c, v });
let pT; function profile(now) { mem.set('wylot-me', JSON.stringify(me)); clearTimeout(pT); pT = setTimeout(() => send({ t: 'profile', profile: { ...me, name: me.name.trim() || 'Gracz ' + pid } }), now ? 0 : 220); theme(); }
function conn(s) { $('conn').hidden = !s; $('conn').textContent = s || ''; }
function connect() {
  let end = false; ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=pad&token=${encodeURIComponent(token)}`); ws.binaryType = 'arraybuffer';
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    switch (m.t) {
      case 'hi': pid = m.pid; retry = 300; tvOn = m.tv; conn(tvOn ? '' : 'Czekam na ekran gry'); profile(true); if (ready) cmd('ready', true); break;
      case 'tv': tvOn = m.on; conn(tvOn ? '' : 'Ekran gry się rozłączył, czekam'); break;
      case 'lobby': L = m; if (m.phase === 'lobby' || m.phase === 'title') { play(false); teamCol = null; const my = m.players.find(p => p.pid === pid); if (my) ready = my.ready; } else if (m.phase === 'results' && playing) resultBtn(); pauseSheet(); header(); if (tab === 'game' && !document.activeElement.matches('select')) page(); break;
      case 'game': lastMode = m; break;
      case 'you': teamCol = m.team != null ? TEAMS[m.team].color : null; st = {}; over(''); play(true); note(m.team != null ? 'Drużyna: ' + TEAMS[m.team].name : lastMode ? lastMode.name : ''); break;
      case 'st': state(m); break;
      case 'v': hit(m); break; case 'it': note(m.n + '!'); vib(25); break; case 'nope': vib(8); break;
      case 'place': over(`${m.place}. miejsce${m.pts != null ? '\nMasz ' + m.pts + ' pkt' : ''}`); vib(m.place === 1 ? [60, 40, 60, 40, 160] : 40); break;
      case 'color': me.color = m.c; mem.set('wylot-me', JSON.stringify(me)); theme(); if (tab === 'style') page(); break;
      case 'full': end = true; conn('Komplet: 16 graczy już gra'); break; case 'kicked': end = true; conn('Gospodarz usunął Cię z gry. Odśwież stronę, aby wrócić.'); break; case 'elsewhere': end = true; conn('Grasz teraz w innej karcie. Odśwież, aby wrócić tutaj.'); break;
    }
  };
  ws.onclose = () => { if (end) return; conn('Łączę ponownie'); setTimeout(connect, retry); retry = Math.min(3000, retry * 1.5); };
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); } else if (!ws || ws.readyState > 1) { retry = 300; } });

// ——— Menu ———
function theme() { document.documentElement.style.setProperty('--c', teamCol || COLORS[me.color][0]); }
function header() { $('tag').textContent = `${FIGHTERS[me.char].name}. ${FIGHTERS[me.char].tag}.`; const b = $('ready'); b.classList.toggle('on', ready); const cap = L && L.cap === pid; b.textContent = L && L.phase !== 'lobby' && L.phase !== 'title' ? 'Trwa runda' : ready ? 'Gotowy ✓' : 'Gotowy!'; b.disabled = !!(L && !['lobby', 'title'].includes(L.phase)); $('tabs').querySelectorAll('button').forEach(q => { q.classList.toggle('on', q.dataset.t === tab); q.setAttribute('role', 'tab'); q.setAttribute('aria-selected', q.dataset.t === tab); if (q.dataset.t === 'game') q.textContent = cap ? 'Gra ★' : 'Gra'; }); }
const icon = (cv, look) => { cv.width = cv.height = 132; const g = cv.getContext('2d'); g.clearRect(0, 0, 132, 132); drawHead(g, look, 0, 0, 132); };
let iconQ = []; function lazy(cv, look) { iconQ.push([cv, look]); if (iconQ.length === 1) requestAnimationFrame(pump); } function pump() { const t = performance.now(); while (iconQ.length && performance.now() - t < 10) { const [c, l] = iconQ.shift(); if (c.isConnected) icon(c, l); } if (iconQ.length) requestAnimationFrame(pump); }
function page() {
  const p = $('page'), y = p.scrollTop; p.textContent = ''; iconQ = []; const h = s => p.append(el('h3', '', s));
  const tiles = (list, cur, look, set) => { const g = el('div', 'grid'); for (const [id, n] of list) { const b = el('button', 'tile' + (id === cur ? ' on' : '')), c = el('canvas'); b.append(c, el('span', '', n)); b.setAttribute('aria-pressed', id === cur); b.onclick = () => { set(id); vib(10); profile(); header(); page(); }; g.append(b); lazy(c, look(id)); } p.append(g); };
  if (tab === 'hero') {
    const m = FIGHTERS[me.char].moves; tiles(FIGHTER_IDS.map(i => [i, FIGHTERS[i].name]), me.char, id => ({ char: id, color: me.color, hat: 'domyslna' }), id => { me.char = id; }); const d = el('div', 'mv'); for (const [k, n] of [['n', 'Moc'], ['s', 'Moc w bok'], ['u', 'Moc w górę'], ['d', 'Moc w dół'], ['x', 'SUPER']]) d.append(el('b', '', n), el('span', '', m[k].name)); p.append(d);
  } else if (tab === 'style') {
    h('Kolor'); const c = el('div', 'cols'), used = new Set(L ? L.players.filter(q => q.pid !== pid).map(q => q.color) : []); COLORS.forEach(([q, n], i) => { const b = el('button', (i === me.color ? 'on' : '') + (used.has(i) ? ' no' : '')); b.style.setProperty('--q', q); b.setAttribute('aria-label', n); b.disabled = used.has(i); b.onclick = () => { me.color = i; profile(); page(); }; c.append(b); }); p.append(c);
    const base = { char: me.char, color: me.color, photo: me.photo, hat: me.hat, acc: me.acc }; h('Na głowę'); tiles(HATS, me.hat, id => ({ ...base, hat: id }), id => { me.hat = id; }); h('Na twarz'); tiles(ACCS, me.acc, id => ({ ...base, acc: id }), id => { me.acc = id; });
    h('Na plecy'); const s = el('div', 'chips'); for (const [id, n] of BACKS) { const b = el('button', id === me.back ? 'on' : '', n); b.onclick = () => { me.back = id; profile(); page(); }; s.append(b); } p.append(s);
    h('Okrzyk zwycięzcy'); const i = el('input', 'fld'); i.type = 'text'; i.maxLength = 28; i.placeholder = 'Na przykład: Kto następny?'; i.value = me.cry; i.oninput = () => { me.cry = i.value; profile(); }; p.append(i); const r = el('button', 'wide plain', 'Losuj cały wygląd'); r.onclick = () => { me.hat = R(HATS)[0]; me.acc = R(ACCS)[0]; me.back = R(BACKS)[0]; profile(); page(); }; p.append(r);
  } else if (tab === 'photo') photoPage(p); else if (tab === 'game') gamePage(p, h); else helpPage(p, h);
  p.scrollTop = y;
}
let crop = null;
function photoPage(p) {
  const f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.hidden = true; f.onchange = () => { const q = f.files[0]; if (!q) return; const i = new Image(), u = URL.createObjectURL(q); i.onload = () => { const k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); crop = { img: c, x: 0, y: 0, z: 1 }; page(); }; i.onerror = () => { URL.revokeObjectURL(u); conn('Nie umiem otworzyć tego zdjęcia. Spróbuj JPG lub PNG.'); setTimeout(() => conn(''), 3500); }; i.src = u; };
  const c = el('canvas'); c.id = 'crop'; c.width = c.height = 480; const g = c.getContext('2d');
  const paint = (q, n) => { q.fillStyle = '#8d7a5a'; q.fillRect(0, 0, n, n); if (!crop) return; const i = crop.img, b = n / Math.min(i.width, i.height) * crop.z, w = i.width * b, h = i.height * b, mx = (w - n) / 2, my = (h - n) / 2; crop.x = Math.max(-mx / n, Math.min(mx / n, crop.x)); crop.y = Math.max(-my / n, Math.min(my / n, crop.y)); q.drawImage(i, (n - w) / 2 + crop.x * n, (n - h) / 2 + crop.y * n, w, h); };
  if (crop) {
    paint(g, 480); const pts = new Map(); let d0 = 0, z0 = 1; const z = el('input'); c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = crop.z; } }; c.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { const w = c.clientWidth; crop.x += (e.clientX - o[0]) / w; crop.y += (e.clientY - o[1]) / w; } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2 && d0) { const [a, b] = [...pts.values()]; crop.z = Math.max(1, Math.min(5, z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / d0)); z.value = crop.z; } paint(g, 480); }; c.onpointerup = c.onpointercancel = e => pts.delete(e.pointerId);
    p.append(c, el('p', '', 'Przesuń i przybliż, tak aby twarz wypełniła koło.')); z.type = 'range'; z.min = 1; z.max = 5; z.step = .02; z.value = crop.z; z.setAttribute('aria-label', 'Przybliżenie'); z.oninput = () => { crop.z = +z.value; paint(g, 480); }; p.append(z); const ok = el('button', 'wide big', 'Użyj zdjęcia'); ok.onclick = () => { const o = document.createElement('canvas'); o.width = o.height = 256; paint(o.getContext('2d'), 256); me.photo = o.toDataURL('image/jpeg', .84); crop = null; vib(20); profile(true); page(); }; const no = el('button', 'wide plain', 'Anuluj'); no.onclick = () => { crop = null; page(); }; p.append(ok, no);
  } else {
    if (me.photo) { const i = new Image(); i.onload = () => g.drawImage(i, 0, 0, 480, 480); i.src = me.photo; } else { paint(g, 480); drawHead(g, { char: me.char, color: me.color, hat: 'domyslna' }, 40, 30, 400); }
    p.append(c, el('p', '', 'Zdjęcie zastąpi twarz postaci. Czapka i dodatki zostają. Trafia tylko do komputera z grą, w Waszej sieci.')); const b = el('button', 'wide big', me.photo ? 'Zmień zdjęcie' : 'Zrób lub wybierz zdjęcie'); b.onclick = () => f.click(); p.append(b); if (me.photo) { const x = el('button', 'wide plain', 'Usuń zdjęcie'); x.onclick = () => { me.photo = null; profile(true); page(); }; p.append(x); }
  } p.append(f);
}
function gamePage(p, h) {
  if (!L) { p.append(el('p', '', 'Łączę z ekranem gry.')); return; } const o = L.opt, cap = L.cap === pid, M = MODES[o.mode], tn = M.force || (M.teams && o.teams > 1 ? o.teams : 0);
  if (tn && !o.party) { h('Twoja drużyna'); const t = el('div', 'teams'), my = L.players.find(q => q.pid === pid) || {}; for (let i = 0; i < tn; i++) { const b = el('button', my.team === i ? 'on' : '', TEAMS[i].name); b.style.setProperty('--q', TEAMS[i].color); b.onclick = () => cmd('team', my.team === i ? null : i); t.append(b); } p.append(t); }
  if (!cap) { const c = L.players.find(q => q.pid === L.cap); h('Ustawienia'); p.append(el('p', '', `Grę ustawia kapitan${c ? ': ' + c.name : ''}. Teraz: ${o.party ? `turniej, ${o.rounds} rund` : M.name}.`)); if (!o.party) p.append(el('p', '', M.desc)); return; }
  h('Jesteś kapitanem'); const sel = (n, k, list) => { const d = el('div', 'f'), s = el('select', 'fld'), l = el('label', '', n); s.id = 'o-' + k; l.htmlFor = s.id; for (const [v, t] of list) { const q = el('option', '', t); q.value = JSON.stringify(v); q.selected = o[k] === v; s.append(q); } s.onchange = () => { s.blur(); cmd('opt', { k, v: JSON.parse(s.value) }); }; d.append(l, s); p.append(d); }, num = (a, b, f = v => v, st = 1) => { const r = []; for (let i = a; i <= b; i += st) r.push([i, f(i)]); return r; };
  sel('Rozgrywka', 'party', [[false, 'Jeden mecz'], [true, 'Turniej']]); if (o.party) sel('Rundy', 'rounds', num(3, 15)); else { sel('Tryb', 'mode', MODE_IDS.map(m => [m, MODES[m].name])); p.append(el('p', '', M.desc)); p.append(el('div', 'f')); sel('Plansza', 'arena', [['losowa', 'Losowa'], ...ARENA_IDS.map(a => [a, ARENAS[a].name])]); if (M.teams) sel('Drużyny', 'teams', [[0, 'Każdy za siebie'], [2, '2 drużyny'], [3, '3 drużyny'], [4, '4 drużyny']]); }
  if (o.party || M.lives) sel('Życia', 'lives', num(1, 9)); if (o.party || M.time) sel('Czas', 'time', num(60, 600, v => `${v / 60 | 0}:${String(v % 60).padStart(2, '0')}`, 30)); sel('Boty', 'bots', num(0, 10)); sel('Siła botów', 'botLevel', [[1, 'Gapy'], [2, 'Normalne'], [3, 'Zakapiory']]); sel('Przedmioty', 'items', [[0, 'Brak'], [1, 'Mało'], [2, 'Normalnie'], [3, 'Dużo']]);
  h('Utrudnienia'); const c = el('div', 'chips'); for (const m of MUTATOR_IDS) { const on = o.mutators.includes(m), b = el('button', on ? 'on' : '', MUTATORS[m].name); b.setAttribute('aria-pressed', on); b.onclick = () => cmd('opt', { k: 'mutators', v: on ? o.mutators.filter(q => q !== m) : [...o.mutators, m] }); c.append(b); } p.append(c); const s = el('button', 'wide big', 'Start'); const wait = L.players.filter(q => q.on && !q.ready && q.pid !== pid && q.pid < 100).length; s.onclick = () => cmd('start'); p.append(s); if (wait) p.append(el('p', '', `Jeszcze się szykują: ${wait}. Możesz zacząć mimo to.`));
}
function helpPage(p, h) {
  h('O co chodzi'); p.append(el('p', '', 'Bij, żeby przeciwnikowi rosły procenty. Im więcej procent, tym dalej leci. Wyrzuć go poza ekran.')); h('Sterowanie'); const d = el('div', 'mv'); for (const [a, b] of [['Lewy kciuk', 'Chodzenie. W dół przez cienką platformę spadasz.'], ['Skok', 'Drugi raz w powietrzu daje drugi skok.'], ['Cios', 'Zmienia się z kierunkiem. Przytrzymaj na ziemi, żeby naładować.'], ['Moc', 'Cztery różne: bez kierunku, w bok, w górę i w dół. Moc w górę ratuje przed upadkiem.'], ['Tarcza', 'Trzymaj, żeby blokować. Z kierunkiem robi unik. Tarcza i cios to rzut.'], ['SUPER', 'Gdy pasek się napełni.']]) d.append(el('b', '', a), el('span', '', b)); p.append(d); h('Kontroler'); settings(p, 'plain');
}
function settings(p, cls) { const t = (n, k) => { const b = el('button', 'wide ' + cls, `${n}: ${cfg[k] ? 'tak' : 'nie'}`); b.onclick = () => { cfg[k] = !cfg[k]; save(); b.textContent = `${n}: ${cfg[k] ? 'tak' : 'nie'}`; if (k === 'vib') vib(30); }; p.append(b); }; const save = () => { mem.set('wylot-cfg', JSON.stringify(cfg)); layout(); }, z = el('button', 'wide ' + cls), nm = () => { z.textContent = 'Przyciski: ' + (cfg.size < 1 ? 'małe' : cfg.size > 1 ? 'duże' : 'średnie'); }; z.onclick = () => { cfg.size = cfg.size < 1 ? 1 : cfg.size > 1 ? .86 : 1.15; nm(); save(); }; nm(); p.append(z); t('Dla leworęcznych', 'flip'); t('Skok gałką w górę', 'up'); if (navigator.vibrate) t('Wibracje', 'vib'); }

$('tabs').onclick = e => { const t = e.target.dataset.t; if (t) { tab = t; crop = null; $('page').scrollTop = 0; header(); page(); } };
$('name').value = me.name; $('name').oninput = () => { me.name = $('name').value; profile(); }; $('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('ready').onclick = () => { ready = !ready; vib(20); cmd('ready', ready); header(); if (ready) goFull(); };
function goFull() { const d = document.documentElement; if (/Android/i.test(navigator.userAgent) && d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { }); }

// ——— Kontroler ———
const BT = { a: $('b-a'), s: $('b-s'), j: $('b-j'), d: $('b-d'), u: $('b-u') }, IDX = { j: 0, a: 1, s: 2, d: 3, u: 4 }; let geo = {}, stick = { r: 60 }, bits = 0, cnt = [0, 0, 0, 0, 0], sx = 0, sy = 0, dirty = false, lastSend = 0, touches = new Map(), stickId = null, upHeld = false;
function layout() {
  const W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement), inset = v => parseFloat(cs.getPropertyValue(v)) || 0, land = W > H, base = Math.min(land ? H * .30 : W * .235, 128, W * .155 + (land ? 0 : 60)) * cfg.size, r = base / 2, top = 76, ex = land ? Math.max(20, Math.min(64, W * .035)) : 12, bot = land ? 18 : Math.min(120, H * .11), f = x => cfg.flip ? W - x : x;
  // Łuk pod prawym kciukiem: cios największy i najbliżej, SUPER osobno u góry
  const ax = W - ex - r * 1.1, ay = H - bot - r * 1.12; geo = { a: [ax, ay, r * 1.12], j: [ax - r * 2.3, ay + r * .12, r], s: [ax - r * .35, ay - r * 2.24, r], d: [ax - r * 2.62, ay - r * 1.94, r * .86] }; const uy = Math.max(top + r * .8, ay - r * 4.15); geo.u = land && ay - r * 4.15 < top + r * .4 ? [ax - r * 4.45, Math.max(top + r * .9, ay - r * 2.3), r * .82] : [ax - r * 1.95, uy, r * .82];
  for (const k in geo) { geo[k][0] = f(geo[k][0]); const [x, y, q] = geo[k], b = BT[k]; b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = q * 2 + 'px'; }
  const sr = Math.min(76, Math.max(46, (land ? H * .19 : W * .13))) * cfg.size; stick = { r: sr, hx: f(ex + sr * 1.45), hy: H - bot - sr * 1.35 }; if (stickId == null) place(stick.hx, stick.hy); const s = $('stick'); s.style.width = s.style.height = sr * 2 + 'px';
}
function place(x, y) { stick.x = x; stick.y = y; $('stick').style.left = x + 'px'; $('stick').style.top = y + 'px'; }
const leftSide = x => (cfg.flip ? innerWidth - x : x) < innerWidth * .46;
function near(x, y) { let b = null, bd = 1e9; for (const k in geo) { const [gx, gy, r] = geo[k], d = Math.hypot(x - gx, y - gy) / r; if (d < bd) { bd = d; b = k; } } return bd < 1.75 ? b : null; }
function setBtn(id, k) { const o = touches.get(id); if (o === k) return; touches.set(id, k); if (o && ![...touches.values()].includes(o)) { bits &= ~(1 << IDX[o]); BT[o].classList.remove('on'); } if (k) { if (!(bits & 1 << IDX[k])) { cnt[IDX[k]] = (cnt[IDX[k]] + 1) & 15; vib(9); } bits |= 1 << IDX[k]; BT[k].classList.add('on'); } flush(true); }
function move(x, y) {
  let dx = x - stick.x, dy = y - stick.y, d = Math.hypot(dx, dy); const r = stick.r; if (d > r * 1.25) { const k = (d - r * 1.25) / d; place(stick.x + dx * k, stick.y + dy * k); dx = x - stick.x; dy = y - stick.y; d = Math.hypot(dx, dy); }
  const m = Math.min(1, d / r), dz = .2, v = m < dz ? 0 : (m - dz) / (1 - dz) * .9 + .1, a = d || 1; sx = dx / a * Math.min(1, v * 1.15); sy = dy / a * Math.min(1, v * 1.15); const q = Math.min(1, r * .92 / a); $('stick').firstElementChild.style.transform = `translate(${dx * q}px,${dy * q}px)`;
  if (cfg.up) { const u = sy < -.62; if (u && !upHeld) { cnt[0] = (cnt[0] + 1) & 15; bits |= 1; } if (!u && upHeld && !BT.j.classList.contains('on')) bits &= ~1; upHeld = u; } flush();
}
function release() { for (const id of [...touches.keys()]) { setBtn(id, null); touches.delete(id); } stickId = null; sx = sy = 0; if (upHeld) { bits &= ~1; upHeld = false; } place(stick.hx, stick.hy); $('stick').firstElementChild.style.transform = ''; flush(true); }
let fT = 0; function flush(now) { dirty = true; const t = performance.now(); if (now || t - lastSend > 15) return out(); if (!fT) fT = setTimeout(() => { fT = 0; if (dirty) out(); }, 15); }
function out() { if (!ws || ws.readyState !== 1 || !playing) return; dirty = false; lastSend = performance.now(); ws.send(new Uint8Array([1, Math.round(127 + sx * 120), Math.round(127 + sy * 120), bits, cnt[0] | cnt[1] << 4, cnt[2] | cnt[3] << 4, cnt[4]])); }
setInterval(() => { if (playing && performance.now() - lastSend > 90) out(); }, 100);
const C = $('ctl');
C.addEventListener('pointerdown', e => { if (e.target.id === 'opt' || !playing) return; e.preventDefault(); if (stickId == null && leftSide(e.clientX) && e.clientY > 74) { stickId = e.pointerId; const m = stick.r * .9; place(Math.max(m, Math.min(innerWidth - m, e.clientX)), Math.min(innerHeight - m * .8, e.clientY)); move(e.clientX, e.clientY); } else if (!leftSide(e.clientX)) setBtn(e.pointerId, near(e.clientX, e.clientY)); }, { passive: false });
addEventListener('pointermove', e => { if (e.pointerId === stickId) { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [], q = l.length ? l[l.length - 1] : e; move(q.clientX, q.clientY); } else if (touches.has(e.pointerId)) { const k = near(e.clientX, e.clientY); if (k) setBtn(e.pointerId, k); } });
const up = e => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; if (upHeld) { upHeld = false; if (!BT.j.classList.contains('on')) bits &= ~1; } place(stick.hx, stick.hy); $('stick').firstElementChild.style.transform = ''; flush(true); } else if (touches.has(e.pointerId)) { setBtn(e.pointerId, null); touches.delete(e.pointerId); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
for (const t of ['touchstart', 'touchmove', 'touchend']) C.addEventListener(t, e => { if (e.target.id !== 'opt') e.preventDefault(); }, { passive: false });
for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(t, e => { if (!e.target.matches || !e.target.matches('input')) e.preventDefault(); });
addEventListener('resize', () => { release(); layout(); }); addEventListener('orientationchange', () => setTimeout(layout, 250));

function play(v) { theme(); if (v === playing) return; if (!v) release(); playing = v; $('ctl').hidden = !v; $('menu').hidden = v; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (v) { layout(); icon($('face'), { ...me, col: teamCol }); goFull(); out(); } else { $('sheet').hidden = true; header(); page(); } }
function state(m) { st = m; const d = $('dmg'); d.textContent = m.x === 2 ? 'OUT' : m.d + '%'; d.style.color = m.d < 50 ? '#f3e3bb' : m.d < 100 ? '#e8b84a' : m.d < 150 ? '#e0802e' : '#e0483a'; $('lives').textContent = m.l != null ? (m.l > 5 ? '● ×' + m.l : '●'.repeat(Math.max(0, m.l))) : m.s + ' pkt'; const f = m.u >= 100; $('meter').firstElementChild.style.width = m.u + '%'; $('meter').classList.toggle('full', f); if (f && !BT.u.classList.contains('full')) vib([20, 30, 20]); BT.u.classList.toggle('full', f); BT.s.classList.toggle('cd', m.c.includes('n') && m.c.includes('s') && m.c.includes('d')); if (m.h) note(`Przedmiot: jeszcze ${m.h} ×`); over(m.x === 2 ? 'Wyleciałeś z gry.\nPatrz na ekran!' : m.x === 1 ? 'Zaraz wracasz' : ''); }
let nT; function note(s) { $('note').textContent = s; clearTimeout(nT); nT = setTimeout(() => { $('note').textContent = ''; }, 2600); } function over(s) { if ($('over').textContent !== s) { $('over').textContent = s; $('over').style.whiteSpace = 'pre-line'; } }
function vib(p) { if (cfg.vib && navigator.vibrate) try { navigator.vibrate(p); } catch { } }
function hit(m) { if (m.won) { note('Wyleciał! +1'); vib([30, 30, 60]); return; } vib(m.ko ? [120, 50, 200] : Math.min(130, 14 + m.p * 4)); const h = $('hit'); if (h.animate) h.animate([{ opacity: Math.min(.9, .25 + m.p / 34) }, { opacity: 0 }], { duration: 170 + m.p * 9 }); }
function resultBtn() { release(); const s = $('sheet'); if (L.cap === pid) { s.hidden = false; s.textContent = ''; s.append(el('h2', '', $('over').textContent || 'Koniec rundy')); over(''); const b = el('button', 'big', 'Dalej'); b.onclick = () => { s.hidden = true; cmd('next'); }; s.append(b); s.dataset.k = 'res'; } }
function pauseSheet() { const s = $('sheet'); if (L.paused && playing) { if (s.dataset.k === 'pause' && !s.hidden) return; release(); s.dataset.k = 'pause'; s.hidden = false; s.textContent = ''; s.append(el('h2', '', 'Pauza')); if (L.cap === pid) { const a = el('button', 'big', 'Gramy dalej'), q = el('button', '', 'Zakończ mecz'); a.onclick = () => cmd('resume'); q.onclick = () => cmd('quit'); s.append(a, q); } else { const a = el('button', 'big', 'Gramy dalej'); a.onclick = () => cmd('pause'); s.append(a); } settings(s, ''); } else if (s.dataset.k === 'pause' || L.phase === 'intro' || L.phase === 'lobby') s.hidden = true; }
$('opt').onclick = e => { e.preventDefault(); cmd('pause'); };

// ——— Podgląd postaci ———
function preview(now) { requestAnimationFrame(preview); if (playing) return; const c = $('prev'), d = Math.min(devicePixelRatio || 1, 3), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), t = now / 1000, k = Math.min(h / 172, w / 128); g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2 - 5 * k, h * .94); g.scale(k, k); drawFighter(g, me, ready ? winPose(t, 1) : poseOf({ run: 0, vx: 0, vy: 0, face: 1, id: 1, st: {}, ground: 1, act: 'free' }, t), t); g.restore(); }
theme(); header(); page(); layout(); connect(); requestAnimationFrame(preview); if (document.fonts) document.fonts.load("20px 'Grenze Gotisch'", 'Aą');
window.__pad = { get state() { return { pid, playing, ready, L, st }; }, geo: () => geo, stick: () => stick };
