// Telefon: kreator postaci, panel kapitana i kontroler.
import { FIGHTERS, FIGHTER_IDS } from './data/fighters.js';
import { COLORS, TEAMS, HATS, ACCS, BACKS } from './data/cosmetics.js';
import { MODES, MODE_IDS, MUTATORS, MUTATOR_IDS } from './data/modes.js';
import { ARENAS, ARENA_IDS } from './data/arenas.js';
import { drawFighter, winPose, poseOf, drawHead } from './gfx/fighterArt.js';

const $ = id => document.getElementById(id), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const mem = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
const rid = () => Array.from({ length: 18 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
const token = (location.hash.match(/t=([\w-]{6,40})/) || [])[1] || mem.get('wylot-t') || rid(); if (!location.hash.includes('t=')) { mem.set('wylot-t', token); if (mem.get('wylot-t') !== token) try { history.replaceState(null, '', '#t=' + token); } catch { } }
const R = a => a[Math.floor(Math.random() * a.length)];
let me = { name: '', char: R(FIGHTER_IDS), color: Math.floor(Math.random() * 16), hat: 'domyslna', acc: 'brak', back: 'brak', cry: '', photo: null }; try { me = { ...me, ...JSON.parse(mem.get('wylot-me') || '{}') }; } catch { } if (!FIGHTERS[me.char]) me.char = 'halina';
let cfg = { size: 1, pos: {}, float: true, flip: false, up: false, vib: true }; try { cfg = { ...cfg, ...JSON.parse(mem.get('wylot-cfg') || '{}') }; } catch { }
let ws, pid = 0, L = null, tab = 'hero', ready = false, playing = false, st = {}, teamCol = null, tvOn = true, retry = 300, lastMode = null;

// ——— Połączenie ———
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }, cmd = (c, v) => send({ t: 'cmd', c, v });
// Zdjęcie wysyłamy tylko, gdy ekran go jeszcze nie ma. Reszta profilu to parę bajtów.
let photoAt = null; const photoTag = p => p ? p.length + p.slice(-24) : '';
function sendProfile() { if (!ws || ws.readyState !== 1 || photoAt === null) return; const keep = photoTag(me.photo) === photoAt, q = { ...me, name: me.name.trim() || 'Gracz ' + pid }; if (keep) delete q.photo; else photoAt = photoTag(me.photo); send({ t: 'profile', profile: q, keep }); }
let pT; function profile(now) { mem.set('wylot-me', JSON.stringify(me)); clearTimeout(pT); pT = setTimeout(sendProfile, now ? 0 : 350); theme(); }
function conn(s) { $('conn').hidden = !s; $('conn').textContent = s || ''; }
// Połączenie pilnuje się samo. Gdy zapada cisza, otwieramy drugie obok, a stare zostaje, dopóki nowe się nie odezwie.
let nx = null, nxAt = 0, rx = 0, tick = 0, echoAt = 0, stopped = false, reT = 0, ping = 0, weak = false;
const kill = o => { if (o) { o.onmessage = o.onclose = o.onerror = null; try { o.close(); } catch { } } };
function drop() { clearTimeout(reT); reT = 0; kill(ws); kill(nx); ws = nx = null; }
function later(ms) { if (stopped || reT) return; conn('Łączę ponownie'); reT = setTimeout(() => { reT = 0; connect(); }, ms * (.7 + Math.random() * .6)); }
function lost(s) { if (s === nx) nx = null; else if (s === ws) ws = null; else return; if (!ws && !nx) { later(retry); retry = Math.min(3000, retry * 1.5); } }
setInterval(() => {
  const t = performance.now(); if (t - tick > 3500) rx = Math.max(rx, t - 3000); tick = t; if (stopped) return;
  if (!ws) { if (nx ? t - nxAt > 9000 : !reT) connect(); return; }
  if (t - echoAt > 1900) { echoAt = t; if (!ws.bufferedAmount) send({ t: 'echo', at: t }); }
  if (t - rx > 3500 && !weak) { weak = true; conn('Słabe Wi-Fi, chwileczkę'); $('net').className = 'bad'; }
  if (t - rx > 4500 && (!nx || t - nxAt > 7000)) connect();
}, 1000);
function wakeUp() { if (document.hidden || stopped) return; retry = 300; if (!ws) { if (!nx) { clearTimeout(reT); reT = 0; connect(); } return; } rx = Math.min(rx, performance.now() - 2500); echoAt = performance.now(); send({ t: 'echo', at: echoAt }); }
addEventListener('online', wakeUp); addEventListener('pageshow', e => { if (e.persisted) wakeUp(); }); $('conn').onclick = () => { if (!stopped) return; stopped = false; retry = 300; drop(); connect(); };
function net(ms) { ping = ping ? ping * .6 + ms * .4 : ms; const n = $('net'); n.className = ping < 70 ? 'ok' : ping < 180 ? 'mid2' : 'bad'; n.textContent = Math.round(ping) + ' ms'; }
function connect() {
  kill(nx); nxAt = performance.now(); const me_ = nx = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=pad&token=${encodeURIComponent(token)}`); me_.binaryType = 'arraybuffer';
  me_.onmessage = e => {
    if (me_ !== ws && me_ !== nx) return; const m = JSON.parse(e.data); if (me_ === ws && nx && m.t === 'elsewhere') return; if (me_ === nx) { kill(ws); ws = nx; nx = null; } rx = performance.now(); if (weak) { weak = false; conn(tvOn ? '' : 'Czekam na ekran gry'); }
    switch (m.t) {
      case 'echo': net(performance.now() - m.at); break;
      case 'hi': pid = m.pid; retry = 300; tvOn = m.tv; conn(tvOn ? '' : 'Czekam na ekran gry'); photoAt = m.ph || ''; sendProfile(); if (ready) cmd('ready', true); break;
      case 'tv': tvOn = m.on; conn(tvOn ? '' : 'Ekran gry się rozłączył, czekam'); break;
      case 'lobby': L = m; if (m.phase === 'lobby' || m.phase === 'title') { play(false); teamCol = null; const my = m.players.find(p => p.pid === pid); if (my) ready = my.ready; } else if (m.phase === 'results' && playing) resultBtn(); pauseSheet(); header(); if (tab === 'game' && !document.activeElement.matches('select')) page(); break;
      case 'game': lastMode = m; break;
      case 'you': teamCol = m.team != null ? TEAMS[m.team].color : null; st = {}; over(''); play(true); note(m.team != null ? 'Drużyna: ' + TEAMS[m.team].name : lastMode ? lastMode.name : ''); break;
      case 'st': state(m); break;
      case 'v': hit(m); break; case 'it': note(m.n + '!'); vib(25); break; case 'nope': vib(8); break;
      case 'place': over(`${m.place}. miejsce${m.pts != null ? '\nMasz ' + m.pts + ' pkt' : ''}`); vib(m.place === 1 ? [60, 40, 60, 40, 160] : 40); break;
      case 'color': me.color = m.c; mem.set('wylot-me', JSON.stringify(me)); theme(); if (tab === 'style') page(); break;
      case 'full': drop(); conn('Komplet: 16 graczy już gra. Czekam na miejsce.'); reT = setTimeout(() => { reT = 0; connect(); }, 5000); break; case 'kicked': stopped = true; drop(); play(false); conn('Gospodarz usunął Cię z gry. Dotknij tutaj, aby wrócić.'); break; case 'elsewhere': stopped = true; drop(); play(false); conn('Grasz teraz w innej karcie. Dotknij, aby grać tutaj.'); break;
    }
  };
  me_.onclose = () => lost(me_);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); else wakeUp(); });

// ——— Ekran nie gaśnie, a gest „wstecz” nie wyrzuca z gry ———
let awake = null; try { awake = new NoSleep(); } catch { }
function keepAwake() { if (awake && (!awake.isEnabled || awake.noSleepVideo && awake.noSleepVideo.paused)) try { const q = awake.enable(); if (q && q.catch) q.catch(() => { }); } catch { } }
let guarded = false, fsTry = false; function gesture(e) { keepAwake(); if (!guarded) { guarded = true; try { history.pushState({ g: 1 }, ''); } catch { } } const q = e && e.target; if (playing || !fsTry && !(q && q.matches && q.matches('input,select'))) { fsTry = true; goFull(); } }
for (const t of ['touchend', 'click']) document.addEventListener(t, gesture, true);
addEventListener('popstate', () => { try { history.pushState({ g: 1 }, ''); } catch { } });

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
    p.append(c, el('p', '', 'Przesuń i przybliż, tak aby twarz wypełniła koło.')); z.type = 'range'; z.min = 1; z.max = 5; z.step = .02; z.value = crop.z; z.setAttribute('aria-label', 'Przybliżenie'); z.oninput = () => { crop.z = +z.value; paint(g, 480); }; p.append(z); const ok = el('button', 'wide big', 'Użyj zdjęcia'); ok.onclick = () => { const o = document.createElement('canvas'); o.width = o.height = 224; paint(o.getContext('2d'), 224); me.photo = o.toDataURL('image/jpeg', .78); crop = null; vib(20); profile(true); page(); }; const no = el('button', 'wide plain', 'Anuluj'); no.onclick = () => { crop = null; page(); }; p.append(ok, no);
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
  h('O co chodzi'); p.append(el('p', '', 'Bij, żeby przeciwnikowi rosły procenty. Im więcej procent, tym dalej leci. Wyrzuć go poza ekran.')); h('Sterowanie'); const d = el('div', 'mv'); for (const [a, b] of [['Lewy kciuk', 'Chodzenie. W dół przez cienką platformę spadasz.'], ['Skok', 'Drugi raz w powietrzu daje drugi skok.'], ['Cios', 'Zmienia się z kierunkiem. Przytrzymaj na ziemi, żeby naładować.'], ['Moc', 'Cztery różne: bez kierunku, w bok, w górę i w dół. Moc w górę ratuje przed upadkiem.'], ['Tarcza', 'Trzymaj, żeby blokować. Z kierunkiem robi unik. Tarcza i cios to rzut.'], ['SUPER', 'Gdy pasek się napełni.']]) d.append(el('b', '', a), el('span', '', b)); p.append(d); h('Gdy coś nie działa'); p.append(el('p', '', 'Kropka u góry kontrolera pokazuje jakość połączenia. Gdy jest czerwona, podejdź bliżej routera. Po zerwaniu telefon wraca do gry sam. Wyłącz oszczędzanie baterii.')); h('Kontroler'); settings(p, 'plain');
}
function settings(p, cls) { const t = (n, k) => { const b = el('button', 'wide ' + cls, `${n}: ${cfg[k] ? 'tak' : 'nie'}`); b.onclick = () => { cfg[k] = !cfg[k]; save(); b.textContent = `${n}: ${cfg[k] ? 'tak' : 'nie'}`; if (k === 'vib') vib(30); }; p.append(b); }; const save = () => { mem.set('wylot-cfg', JSON.stringify(cfg)); layout(); }, z = el('button', 'wide ' + cls, 'Ułóż przyciski i zmień ich wielkość'); z.onclick = () => edit(p.id === 'sheet' ? () => { p.dataset.k = ''; if (L) pauseSheet(); } : null); p.append(z); t('Dla leworęcznych', 'flip'); t('Gałka pojawia się pod palcem', 'float'); t('Skok gałką w górę', 'up'); if (navigator.vibrate) t('Wibracje', 'vib'); }

$('tabs').onclick = e => { const t = e.target.dataset.t; if (t) { tab = t; crop = null; $('page').scrollTop = 0; header(); page(); } };
$('name').value = me.name; $('name').oninput = () => { me.name = $('name').value; profile(); }; $('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('ready').onclick = () => { ready = !ready; vib(20); cmd('ready', ready); header(); if (ready) goFull(); };
// Pełny ekran bez pasków. Android: od pierwszego dotknięcia. iPhone: strona musi być dodana do ekranu początkowego.
const docEl = document.documentElement, fsReq = docEl.requestFullscreen || docEl.webkitRequestFullscreen, PHONE = 'ontouchstart' in window, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || navigator.standalone || (window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches));
function goFull(force) { if (!fsReq || !force && !PHONE) return; if (isFull()) return turn(); try { const r = fsReq.call(docEl, { navigationUI: 'hide' }); if (r && r.then) r.then(turn).catch(() => { }); } catch { } }
// W walce poziomo, w menu jak kto trzyma telefon.
function turn() { const o = screen.orientation; if (!o || !o.lock) return; try { if (playing) { const q = o.lock('landscape'); if (q && q.catch) q.catch(() => { }); } else o.unlock(); } catch { } }
function fullBtn() { const b = $('full'); b.hidden = !PHONE || !!isFull(); b.textContent = fsReq ? '⛶ Pełny ekran' : '⛶ Ukryj paski'; }
$('full').onclick = () => { if (fsReq) return goFull(true); const s = $('sheet'); s.dataset.k = 'full'; s.hidden = false; s.textContent = ''; s.append(el('h2', '', 'Pełny ekran na iPhonie')); for (const t of ['1. Otwórz tę stronę w Safari.', '2. Dotknij przycisku Udostępnij (kwadrat ze strzałką w górę).', '3. Wybierz „Do ekranu początkowego” i „Dodaj”.', '4. Uruchom WYLOT! z nowej ikony. Pasków już nie będzie.']) s.append(el('p', '', t)); const b = el('button', 'big', 'Rozumiem'); b.onclick = () => { s.hidden = true; }; s.append(b); };
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { fullBtn(); turn(); layout(); });

// ——— Kontroler ———
let editing = false, sel = null; let barY = 74, rot = false, VW = innerWidth, VH = innerHeight; const BT = { a: $('b-a'), s: $('b-s'), j: $('b-j'), d: $('b-d'), u: $('b-u') }, IDX = { j: 0, a: 1, s: 2, d: 3, u: 4 }; let geo = {}, stick = { r: 60 }, bits = 0, cnt = [0, 0, 0, 0, 0], sx = 0, sy = 0, dirty = false, lastSend = 0, touches = new Map(), stickId = null, upHeld = false;
function layout() {
  // Telefon trzymany pionowo (albo z blokadą obrotu): obracamy sam kontroler, żeby zawsze był poziomy.
  rot = (playing || editing) && innerHeight > innerWidth; document.body.classList.toggle('rot', rot); VW = rot ? innerHeight : innerWidth; VH = rot ? innerWidth : innerHeight; document.documentElement.style.setProperty('--vw', innerWidth + 'px'); document.documentElement.style.setProperty('--vh', innerHeight + 'px');
  const W = VW, H = VH, sa = getComputedStyle($('safe')), px = v => parseFloat(v) || 0, SL = px(sa.paddingLeft), SR = px(sa.paddingRight), SB = px(sa.paddingBottom), land = W > H, base = Math.min(land ? H * .31 : W * .25, 132, W * .155 + (land ? 0 : 60)) * cfg.size, r = base / 2, top = 76 + px(sa.paddingTop), side = Math.max(SL, SR), ex = (land ? Math.max(18, Math.min(56, W * .03)) : 10) + side, bot = Math.max(SB + 12, land ? 26 : Math.min(120, H * .11)), f = x => cfg.flip ? W - x : x;
  // Łuk pod prawym kciukiem: cios największy i najbliżej, SUPER osobno u góry
  const ax = W - ex - r * 1.1, ay = H - bot - r * 1.12; geo = { a: [ax, ay, r * 1.12], j: [ax - r * 2.3, ay + r * .12, r], s: [ax - r * .35, ay - r * 2.24, r], d: [ax - r * 2.62, ay - r * 1.94, r * .86] }; const uy = Math.max(top + r * .8, ay - r * 4.15); geo.u = land && ay - r * 4.15 < top + r * .4 ? [ax - r * 4.45, Math.max(top + r * .9, ay - r * 2.3), r * .82] : [ax - r * 1.95, uy, r * .82];
  // Własne ustawienie gracza: położenie jako ułamek ekranu, wielkość jako mnożnik.
  const fit = (x, y, q) => [Math.max(q + 2, Math.min(W - q - 2, x)), Math.max(top + q - 4, Math.min(H - q - 6, y))];
  for (const k in geo) { const P = (cfg.pos || {})[k]; if (P) { const q = Math.min(geo[k][2] * (P.s || 1), (H - top) / 2 - 4), [x, y] = fit(P.x != null ? P.x * W : geo[k][0], P.y != null ? P.y * H : geo[k][1], q); geo[k] = [x, y, q]; } }
  for (const k in geo) { geo[k][0] = f(geo[k][0]); const [x, y, q] = geo[k], b = BT[k]; b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = q * 2 + 'px'; }
  const Q = (cfg.pos || {}).stick || {}, sr = Math.min(Math.min(76, Math.max(46, (land ? H * .19 : W * .13))) * cfg.size * (Q.s || 1), (H - top) / 2 - 4), hp = fit(Q.x != null ? Q.x * W : ex + sr * 1.45, Q.y != null ? Q.y * H : H - bot - sr * 1.35, sr); stick = { ...stick, r: sr, hx: f(hp[0]), hy: hp[1] }; barY = top - 6; if (stickId == null) place(stick.hx, stick.hy); const s = $('stick'); s.style.width = s.style.height = sr * 2 + 'px';
}
function place(x, y) { stick.x = x; stick.y = y; $('stick').style.left = x + 'px'; $('stick').style.top = y + 'px'; }
const leftSide = x => stick.hx < VW / 2 ? x < VW * .48 : x > VW * .52; // połowa ekranu, na której leży gałka
// Prawa strona nie ma martwych miejsc: liczy się najbliższy przycisk. SUPER trzeba trafić, żeby nie odpalić go przypadkiem.
function near(x, y, cur) { let b = null, bd = 1e9; for (const k in geo) { const [gx, gy, r] = geo[k], d = Math.hypot(x - gx, y - gy) / r * (k === cur ? .82 : 1); if (k === 'u' && d > 1.3) continue; if (d < bd) { bd = d; b = k; } } return b; }
function setBtn(id, k) { const o = touches.get(id); if (o === k) return; touches.set(id, k); if (o && ![...touches.values()].includes(o)) { bits &= ~(1 << IDX[o]); BT[o].classList.remove('on'); } if (k) { if (!(bits & 1 << IDX[k])) { cnt[IDX[k]] = (cnt[IDX[k]] + 1) & 15; vib(9); } bits |= 1 << IDX[k]; BT[k].classList.add('on'); } flush(true); }
function lift() { stickId = null; sx = sy = 0; if (upHeld) { upHeld = false; if (!BT.j.classList.contains('on')) bits &= ~1; } place(stick.hx, stick.hy); $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; flush(true); }
// Jeden palec: nowy albo znany. Lewa połowa to gałka (tam, gdzie dotkniesz), prawa to przyciski.
function finger(id, X, Y) { const x = rot ? Y : X, y = rot ? innerWidth - X : Y; if (id === stickId) return move(x, y); if (touches.has(id)) { if (touches.get(id)) setBtn(id, near(x, y, touches.get(id))); return; } if (y < barY) return; if (leftSide(x) && !Object.keys(geo).some(k => Math.hypot(x - geo[k][0], y - geo[k][1]) < geo[k][2])) { if (stickId != null) return; stickId = id; const m = stick.r * .9; if (cfg.float === false) place(stick.hx, stick.hy); else place(Math.max(m, Math.min(VW - m, x)), Math.min(VH - m * .8, y)); $('stick').classList.add('on'); move(x, y); } else setBtn(id, near(x, y)); }
function gone(id) { if (id === stickId) lift(); else if (touches.has(id)) { setBtn(id, null); touches.delete(id); } }
function move(x, y) {
  let dx = x - stick.x, dy = y - stick.y, d = Math.hypot(dx, dy); const r = stick.r; if (cfg.float !== false && d > r * 1.25) { const k = (d - r * 1.25) / d; place(stick.x + dx * k, stick.y + dy * k); dx = x - stick.x; dy = y - stick.y; d = Math.hypot(dx, dy); }
  const m = Math.min(1, d / r), dz = .2, v = m < dz ? 0 : (m - dz) / (1 - dz) * .9 + .1, a = d || 1; sx = dx / a * Math.min(1, v * 1.15); sy = dy / a * Math.min(1, v * 1.15); const q = Math.min(1, r * .92 / a); $('stick').firstElementChild.style.transform = `translate(${dx * q}px,${dy * q}px)`;
  if (cfg.up) { const u = sy < -.62; if (u && !upHeld) { cnt[0] = (cnt[0] + 1) & 15; bits |= 1; } if (!u && upHeld && !BT.j.classList.contains('on')) bits &= ~1; upHeld = u; } flush();
}
function release() { for (const id of [...touches.keys()]) { setBtn(id, null); touches.delete(id); } lift(); }
// Nadajemy oszczędnie: przyciski od razu, gałka najwyżej 30 razy na sekundę i tylko, gdy naprawdę się zmieniła. Wi-Fi dławi się liczbą pakietów.
let fT = 0, lastKey = ''; const gap = () => ping > 120 || ws && ws.bufferedAmount ? 66 : 33, q12 = v => Math.round(v * 12) / 12;
function flush(now) { if (now) return out(); if (!fT) fT = setTimeout(() => { fT = 0; out(); }, Math.max(0, gap() - (performance.now() - lastSend))); }
function out(force) { if (!ws || ws.readyState !== 1 || !playing || ws.bufferedAmount > 400) return; const x = Math.round(127 + q12(sx) * 120), y = Math.round(127 + q12(sy) * 120), key = [x, y, bits, ...cnt].join(); if (!force && key === lastKey) return; lastKey = key; lastSend = performance.now(); ws.send(new Uint8Array([1, x, y, bits, cnt[0] | cnt[1] << 4, cnt[2] | cnt[3] << 4, cnt[4]])); }
// Podtrzymanie: gdy trzymasz coś wciśnięte, co 0,2 s, w spoczynku co 0,6 s.
setInterval(() => { if (playing && performance.now() - lastSend > (sx || sy || bits ? 190 : 580)) out(true); }, 100);
const C = $('ctl');
// Dotyk: przy każdym zdarzeniu porównujemy pełną listę palców, więc żaden nie „zawiśnie” ani się nie zgubi.
const TOUCH = 'ontouchstart' in window;
function sync(e) { if (e.target.closest && e.target.closest('#opt,#ed')) return; if (e.cancelable) e.preventDefault(); if (editing) { const t = e.touches[0]; return t ? grab(t.clientX, t.clientY) : drop1(); } if (!playing) return; const on = new Set(); for (const t of e.touches) if (C.contains(t.target) && t.target.id !== 'opt') { on.add('t' + t.identifier); finger('t' + t.identifier, t.clientX, t.clientY); } if (stickId != null && !on.has(stickId)) gone(stickId); for (const id of [...touches.keys()]) if (!on.has(id)) gone(id); }
for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) C.addEventListener(t, sync, { passive: false });
// Mysz (test na komputerze)
const mouse = e => !TOUCH || e.pointerType === 'mouse'; C.addEventListener('pointerdown', e => { if (mouse(e) && editing && !e.target.closest('#ed')) return grab(e.clientX, e.clientY); if (mouse(e) && playing && !editing && e.target.id !== 'opt') finger(e.pointerId, e.clientX, e.clientY); }); addEventListener('pointermove', e => { if (mouse(e) && editing && drag) return grab(e.clientX, e.clientY); if (mouse(e) && (e.pointerId === stickId || touches.has(e.pointerId))) finger(e.pointerId, e.clientX, e.clientY); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (!mouse(e)) return; if (editing) drop1(); gone(e.pointerId); });
for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(t, e => { if (!e.target.matches || !e.target.matches('input')) e.preventDefault(); });
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250));

function play(v) { theme(); if (v === playing) return; editEnd(true); if (!v) release(); playing = v; $('ctl').hidden = !v; $('menu').hidden = v; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (v) { layout(); icon($('face'), { ...me, col: teamCol }); goFull(); out(); } else { $('sheet').hidden = true; turn(); layout(); header(); page(); } }
let wasQ = 0; function state(m) { st = m; if (m.q && !wasQ) { note('Odwrócone sterowanie!'); vib([20, 20, 20]); } wasQ = m.q; const d = $('dmg'); d.textContent = m.x === 2 ? 'OUT' : m.d + '%'; d.style.color = m.d < 50 ? '#f3e3bb' : m.d < 100 ? '#e8b84a' : m.d < 150 ? '#e0802e' : '#e0483a'; $('lives').textContent = m.l != null ? (m.l > 5 ? '● ×' + m.l : '●'.repeat(Math.max(0, m.l))) : m.s + ' pkt'; const f = m.u >= 100; $('meter').firstElementChild.style.width = m.u + '%'; $('meter').classList.toggle('full', f); if (f && !BT.u.classList.contains('full')) vib([20, 30, 20]); BT.u.classList.toggle('full', f); BT.s.classList.toggle('cd', m.c.includes('n') && m.c.includes('s') && m.c.includes('d')); if (m.h) note(`Przedmiot: jeszcze ${m.h} ×`); over(m.x === 2 ? 'Wyleciałeś z gry.\nPatrz na ekran!' : m.x === 1 ? 'Zaraz wracasz' : ''); }
let nT; function note(s) { $('note').textContent = s; clearTimeout(nT); nT = setTimeout(() => { $('note').textContent = ''; }, 2600); } function over(s) { if ($('over').textContent !== s) { $('over').textContent = s; $('over').style.whiteSpace = 'pre-line'; } }
function vib(p) { if (cfg.vib && navigator.vibrate) try { navigator.vibrate(p); } catch { } }
function hit(m) { if (m.won) { note('Wyleciał! +1'); vib([30, 30, 60]); return; } vib(m.ko ? [120, 50, 200] : Math.min(130, 14 + m.p * 4)); const h = $('hit'); if (h.animate) h.animate([{ opacity: Math.min(.9, .25 + m.p / 34) }, { opacity: 0 }], { duration: 170 + m.p * 9 }); }
function resultBtn() { release(); const s = $('sheet'); if (L.cap === pid) { s.hidden = false; s.textContent = ''; s.append(el('h2', '', $('over').textContent || 'Koniec rundy')); over(''); const b = el('button', 'big', 'Dalej'); b.onclick = () => { s.hidden = true; cmd('next'); }; s.append(b); s.dataset.k = 'res'; } }
function pauseSheet() { const s = $('sheet'); if (editing) { if (L.paused || !playing) return; editEnd(true); } if (L.paused && playing) { if (s.dataset.k === 'pause' && !s.hidden) return; release(); s.dataset.k = 'pause'; s.hidden = false; s.textContent = ''; s.append(el('h2', '', 'Pauza')); if (L.cap === pid) { const a = el('button', 'big', 'Gramy dalej'), q = el('button', '', 'Zakończ mecz'); a.onclick = () => cmd('resume'); q.onclick = () => cmd('quit'); s.append(a, q); } else { const a = el('button', 'big', 'Gramy dalej'); a.onclick = () => cmd('pause'); s.append(a); } settings(s, ''); } else if (s.dataset.k === 'pause' || L.phase === 'intro' || L.phase === 'lobby') s.hidden = true; }
$('opt').onclick = e => { e.preventDefault(); cmd('pause'); };

// ——— Podgląd postaci ———
function preview(now) { requestAnimationFrame(preview); if (playing) return; const c = $('prev'), d = Math.min(devicePixelRatio || 1, 3), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), t = now / 1000, k = Math.min(h / 172, w / 128); g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2 - 5 * k, h * .94); g.scale(k, k); drawFighter(g, me, ready ? winPose(t, 1) : poseOf({ run: 0, vx: 0, vy: 0, face: 1, id: 1, st: {}, ground: 1, act: 'free' }, t), t); g.restore(); }
theme(); header(); page(); layout(); fullBtn(); connect(); requestAnimationFrame(preview); if (document.fonts) document.fonts.load("20px 'Grenze Gotisch'", 'Aą');
// ——— Edytor: każdy układa przyciski po swojemu ———
const NAMES = { a: 'CIOS', s: 'MOC', j: 'SKOK', d: 'TARCZA', u: 'SUPER', stick: 'Gałka' }; let drag = null, edBack = null;
const node = k => k === 'stick' ? $('stick') : BT[k], spot = k => k === 'stick' ? [stick.hx, stick.hy, stick.r] : geo[k], keep = () => mem.set('wylot-cfg', JSON.stringify(cfg));
function edit(back) { release(); editing = true; edBack = back; sel = null; document.body.classList.add('edit'); $('menu').hidden = true; $('sheet').hidden = true; $('ctl').hidden = false; layout(); edShow(); }
function editEnd(quiet) { if (!editing) return; editing = false; drag = null; sel = null; document.body.classList.remove('edit'); for (const k in NAMES) node(k).classList.remove('sel'); keep(); $('ctl').hidden = !playing; $('menu').hidden = playing; layout(); const b = edBack; edBack = null; if (!quiet && b) b(); }
function grab(X, Y) { const x = rot ? Y : X, y = rot ? innerWidth - X : Y; if (!drag) { let b = null, bd = 1.35; for (const k in NAMES) { const [gx, gy, r] = spot(k), d = Math.hypot(x - gx, y - gy) / r; if (d < bd) { bd = d; b = k; } } if (!b) { if (y > barY) { sel = null; edShow(); } return; } const [gx, gy] = spot(b); drag = { k: b, dx: gx - x, dy: gy - y }; sel = b; vib(9); edShow(); return; } const px = x + drag.dx, py = y + drag.dy; cfg.pos = { ...cfg.pos, [drag.k]: { ...(cfg.pos || {})[drag.k], x: (cfg.flip ? VW - px : px) / VW, y: py / VH } }; layout(); place(stick.hx, stick.hy); }
function drop1() { if (!drag) return; const k = drag.k, [x, y] = spot(k); if (cfg.pos && cfg.pos[k]) cfg.pos[k] = { ...cfg.pos[k], x: (cfg.flip ? VW - x : x) / VW, y: y / VH }; drag = null; keep(); }
function zoom(q) { const cl = v => Math.max(.6, Math.min(1.8, Math.round(v * 100) / 100)); if (sel) { cfg.pos = { ...cfg.pos, [sel]: { ...(cfg.pos || {})[sel], s: cl((((cfg.pos || {})[sel] || {}).s || 1) + q) } }; } else cfg.size = cl(cfg.size + q); layout(); place(stick.hx, stick.hy); edShow(); keep(); }
function edShow() { for (const k in NAMES) node(k).classList.toggle('sel', k === sel); $('ed-n').textContent = (sel ? NAMES[sel] : 'Wszystko') + ' ' + Math.round((sel ? ((cfg.pos || {})[sel] || {}).s || 1 : cfg.size) * 100) + '%'; }
$('ed-m').onclick = () => zoom(-.1); $('ed-p').onclick = () => zoom(.1); $('ed-r').onclick = () => { cfg.pos = {}; cfg.size = 1; sel = null; layout(); place(stick.hx, stick.hy); edShow(); keep(); vib(20); }; $('ed-ok').onclick = () => editEnd(); $('lay').onclick = () => { goFull(); edit(); };

window.__pad = { at: (x, y) => rot ? [innerWidth - y, x] : [x, y], get state() { return { pid, playing, ready, L, st }; }, geo: () => geo, stick: () => stick };
