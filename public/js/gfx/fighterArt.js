// Rysowanie zawodników. Głowa i tułów są pieczone do bitmap, kończyny rysowane na żywo.
import { FIGHTERS } from '../data/fighters.js';
import { COLORS } from '../data/cosmetics.js';
import { INK, TAU, canvas, shape, line, ell, rr, poly, star, dark, lite, mix, rgba, lerp, clamp } from './draw.js';

const S = 3, HC = 96; // skala i połowa bitmapy głowy
const circ = (x, y, r, b) => g => ell(g, x, y, r, b);

// ——— Twarze: e = 'ok' | 'atak' | 'bol' ———
function eye(g, x, y, r, e, o = {}) {
  if (e === 'bol') { g.lineWidth = 3.2; g.strokeStyle = o.ink || INK; g.beginPath(); g.moveTo(x - r * .6, y - r * .6); g.lineTo(x + r * .6, y + r * .6); g.moveTo(x + r * .6, y - r * .6); g.lineTo(x - r * .6, y + r * .6); g.stroke(); return; }
  shape(g, circ(x, y, r, r * 1.12), o.white || '#fff', { lw: 2.2, shade: .12, d: 2 });
  g.fillStyle = o.iris || INK; g.beginPath(); ell(g, x + r * .3, y + r * .08, r * .5, r * .62); g.fill(); g.fillStyle = '#fff'; g.beginPath(); ell(g, x + r * .48, y - r * .2, r * .17); g.fill();
  if (e === 'atak' || o.lid) { g.save(); g.beginPath(); ell(g, x, y, r + .5, r * 1.12 + .5); g.clip(); g.fillStyle = o.skin || '#f3b98d'; g.beginPath(); const s = o.flip ? -1 : 1, k = e === 'atak' ? .55 : .25; poly(g, [x - r * 2, y - r * 2, x + r * 2, y - r * 2, x + r * 2, y - r * (.2 - k * s) - r * .15, x - r * 2, y - r * (.2 + k * s) - r * .15]); g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); g.restore(); }
}
function mouth(g, x, y, w, e, o = {}) {
  g.lineWidth = 2.8; g.strokeStyle = INK; g.lineCap = 'round';
  if (e === 'ok') { g.beginPath(); g.moveTo(x - w, y - 1); g.quadraticCurveTo(x + w * .2, y + w * .75, x + w, y - w * .35); g.stroke(); return; }
  if (e === 'atak') { shape(g, h => { h.moveTo(x - w, y - 3); h.quadraticCurveTo(x, y - 5, x + w, y - 5); h.quadraticCurveTo(x + w, y + w, x, y + w * .85); h.quadraticCurveTo(x - w, y + w * .7, x - w, y - 3); }, '#7a1f3d', { lw: 2.6, shade: 0, light: 0, inside: h => { h.fillStyle = '#fff'; h.fillRect(x - w, y - 7, w * 2, 6); h.fillStyle = '#ff7b8b'; h.beginPath(); ell(h, x, y + w * .8, w * .6, w * .35); h.fill(); } }); return; }
  shape(g, circ(x, y + 2, w * .55, w * .7), '#7a1f3d', { lw: 2.6, shade: 0, light: 0 });
}
const brow = (g, x, y, w, s, col) => { g.lineWidth = 4.5; g.lineCap = 'round'; g.strokeStyle = col || INK; g.beginPath(); g.moveTo(x - w, y - s); g.lineTo(x + w, y + s); g.stroke(); };
const cheeks = (g, x1, x2, y, c = '#ff6f7d') => { g.fillStyle = rgba(c, .4); g.beginPath(); ell(g, x1, y, 5, 3.4); ell(g, x2, y, 5, 3.4); g.fill(); };
const SK = '#f7c49b';

// Głowy: base = czaszka, face(e) = twarz, hair = to, co zostaje nad zdjęciem, hat = domyślne nakrycie. p = środek i promień zdjęcia.
const HEADS = {
  halina: { p: [2, 0, 24], base(g) { shape(g, circ(-19, -16, 13), '#d9d4e6'); shape(g, circ(0, 0, 26, 25), '#f3bd98'); },
    face(g, e) { cheeks(g, -8, 17, 9); eye(g, -3, -2, 7, e); eye(g, 14, -2, 7, e, { flip: 1 }); if (e !== 'bol') { g.lineWidth = 2.6; g.strokeStyle = '#8a3fa0'; g.beginPath(); ell(g, -3, -2, 10); ell(g, 14, -2, 10); g.stroke(); } shape(g, circ(7, 7, 4.5, 3.6), '#eda383', { lw: 2.2, d: 2 }); mouth(g, 7, 15, 7, e); },
    hair(g) { shape(g, h => { h.moveTo(-27, 2); h.quadraticCurveTo(-30, -28, 0, -28); h.quadraticCurveTo(26, -28, 26, -6); h.quadraticCurveTo(16, -18, 2, -17); h.quadraticCurveTo(-14, -16, -18, 4); h.closePath(); }, '#e6e1f2'); for (const [x, y] of [[-14, -23], [1, -28], [16, -23]]) shape(g, h => rr(h, x - 7, y - 5, 14, 10, 4), '#ff8fbf', { lw: 2.4, d: 3 }); }, hat() {} },
  zbychu: { p: [3, 0, 25], base(g) { shape(g, circ(0, 0, 28, 26), '#f0a987'); shape(g, circ(-20, 4, 6, 8), '#e89a78', { d: 2 }); },
    face(g, e) { g.fillStyle = 'rgba(90,60,80,.25)'; g.beginPath(); ell(g, 6, 14, 19, 11); g.fill(); eye(g, -1, -4, 6.5, e, { lid: 1, skin: '#e89a78' }); eye(g, 15, -4, 6.5, e, { lid: 1, flip: 1, skin: '#e89a78' }); mouth(g, 9, 17, 7, e); shape(g, circ(9, 5, 7, 6), '#ff8d76', { lw: 2.4, d: 3 }); shape(g, h => { h.moveTo(8, 9); h.quadraticCurveTo(-4, 7, -12, 16); h.quadraticCurveTo(0, 19, 9, 13); h.quadraticCurveTo(18, 19, 27, 14); h.quadraticCurveTo(20, 7, 8, 9); }, '#5b3423', { lw: 2.4, d: 2 }); }, hair() {},
    hat(g, c) { shape(g, h => { h.moveTo(-28, -6); h.quadraticCurveTo(-28, -33, 0, -33); h.quadraticCurveTo(26, -33, 27, -8); h.closePath(); }, c); shape(g, h => rr(h, -46, -12, 26, 8, 4), dark(c), { d: 3 }); shape(g, circ(0, -21, 7), '#fff3dc', { lw: 2, d: 2 }); g.fillStyle = '#ff6b2c'; g.beginPath(); star(g, 0, -21, 5); g.fill(); } },
  blorp: { p: [2, 2, 23], base(g) { shape(g, h => { h.moveTo(-26, -6); h.bezierCurveTo(-26, -34, 28, -34, 28, -6); h.bezierCurveTo(28, 16, 14, 27, 2, 27); h.bezierCurveTo(-14, 27, -26, 14, -26, -6); }, '#f28bd0'); g.fillStyle = 'rgba(150,50,190,.35)'; g.beginPath(); ell(g, -15, 8, 4); ell(g, -18, -3, 3); ell(g, -10, 16, 2.5); g.fill(); },
    face(g, e) { eye(g, 6, -4, 14, e, { iris: '#2a7d6d', skin: '#d66bb9' }); mouth(g, 7, 17, 8, e); },
    hair(g) { for (const [x, y, q] of [[-12, -42, -16], [18, -42, 18]]) { line(g, [q * .4, -24, x - 2, -34, x, y], 3.5, '#f28bd0', 2.4); shape(g, circ(x, y, 6.5), '#ffe14d', { lw: 2.4, d: 2 }); } }, hat() {} },
  pralkomat: { p: [2, 1, 21], base(g) { shape(g, h => rr(h, -28, -25, 58, 50, 13), '#e9eef7'); shape(g, h => rr(h, -20, -18, 44, 37, 9), '#153a4f', { shade: .3, light: .1, d: 4 }); },
    face(g, e) { g.strokeStyle = '#5ff2e0'; g.fillStyle = '#5ff2e0'; g.lineWidth = 4; g.lineCap = 'round'; if (e === 'bol') { for (const x of [-7, 11]) { g.beginPath(); g.moveTo(x - 4, -8); g.lineTo(x + 4, 0); g.moveTo(x + 4, -8); g.lineTo(x - 4, 0); g.stroke(); } } else for (const [x, s] of [[-7, 1], [11, -1]]) { g.beginPath(); e === 'atak' ? poly(g, [x - 5, -7 - s * 3, x + 5, -7 + s * 3, x + 5, 3, x - 5, 3]) : rr(g, x - 4, -9, 8, 12, 4); g.fill(); } g.beginPath(); if (e === 'ok') { g.arc(2, 6, 7, .2, Math.PI - .2); } else { g.moveTo(-7, 12); for (let i = 1; i < 6; i++) g.lineTo(-7 + i * 3.6, i % 2 ? 7 : 12); } g.stroke(); },
    hair(g) { line(g, [2, -26, 2, -38], 3, '#aab4c8', 2.2); shape(g, circ(2, -42, 6), '#ff4b3e', { lw: 2.4, d: 2 }); }, hat() {} },
  golab: { p: [2, 0, 23], base(g) { shape(g, circ(0, 0, 25, 25), '#8d9cc0'); },
    face(g, e) { shape(g, h => { h.moveTo(-25, -8); h.quadraticCurveTo(0, -14, 26, -9); h.lineTo(26, 3); h.quadraticCurveTo(0, 6, -25, 2); h.closePath(); }, '#ff4b3e', { d: 3 }); eye(g, 0, -3, 7, e, { iris: '#e2561b', skin: '#d6362c' }); eye(g, 16, -3, 7, e, { iris: '#e2561b', flip: 1, skin: '#d6362c' }); shape(g, h => { h.moveTo(8, 3); h.quadraticCurveTo(32, 4, 37, 12); h.quadraticCurveTo(24, 15, 9, e === 'atak' ? 11 : 14); h.closePath(); }, '#ffb02e', { lw: 2.6, d: 3 }); if (e !== 'ok') shape(g, h => { h.moveTo(9, 13); h.lineTo(29, 19); h.lineTo(12, 22); h.closePath(); }, '#e8912a', { lw: 2.4, d: 2 }); },
    hair(g) { shape(g, h => { h.moveTo(-10, -22); h.quadraticCurveTo(-20, -38, -28, -36); h.quadraticCurveTo(-20, -32, -18, -26); h.quadraticCurveTo(-32, -30, -36, -24); h.quadraticCurveTo(-24, -22, -20, -14); h.closePath(); }, '#6f7da6', { d: 3 }); }, hat() {} },
  listonosz: { p: [3, 0, 24], base(g) { shape(g, circ(0, 0, 25, 25), '#28335f'); },
    face(g, e) { shape(g, h => rr(h, -10, -11, 36, 17, 8), SK, { lw: 2.4, d: 3 }); eye(g, 0, -3, 6, e, { skin: '#28335f' }); eye(g, 16, -3, 6, e, { flip: 1, skin: '#28335f' }); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 12); g.quadraticCurveTo(4, 18, 21, 11); g.stroke(); },
    hair(g) { shape(g, h => { h.moveTo(-22, -8); h.quadraticCurveTo(-44, -16, -50, -4); h.lineTo(-40, -2); h.quadraticCurveTo(-46, 6, -44, 14); h.quadraticCurveTo(-32, 4, -22, 0); h.closePath(); }, '#ff4b3e', { d: 3 }); },
    hat(g, c) { shape(g, h => { h.moveTo(-26, -10); h.lineTo(-30, -31); h.quadraticCurveTo(0, -44, 30, -31); h.lineTo(26, -11); h.closePath(); }, c); shape(g, h => { h.moveTo(-4, -13); h.quadraticCurveTo(22, -18, 38, -6); h.quadraticCurveTo(20, -8, -4, -9); h.closePath(); }, INK, { d: 2 }); shape(g, h => rr(h, 1, -32, 17, 11, 2), '#fff', { lw: 2, d: 2 }); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(1, -32); g.lineTo(9.5, -25); g.lineTo(18, -32); g.stroke(); } },
  kaktus: { p: [2, 2, 23], base(g) { shape(g, h => rr(h, -25, -30, 52, 58, 25), '#4fb85c', { inside: h => { h.strokeStyle = 'rgba(20,80,50,.4)'; h.lineWidth = 3; for (const x of [-15, -4, 9, 20]) { h.beginPath(); h.moveTo(x, -28); h.quadraticCurveTo(x * 1.25, 0, x, 28); h.stroke(); } } }); needles(g, 27, 30, 14); },
    face(g, e) { cheeks(g, -8, 19, 9, '#ff9a3c'); eye(g, -2, -3, 7.5, e, { skin: '#3a9a4b' }); eye(g, 15, -3, 7.5, e, { flip: 1, skin: '#3a9a4b' }); mouth(g, 8, 12, 8, e); },
    hair(g) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; shape(g, circ(2 + Math.cos(a) * 8, -33 + Math.sin(a) * 6, 6, 5), '#ff6fae', { lw: 2.2, d: 2 }); } shape(g, circ(2, -33, 4.5), '#ffd84d', { lw: 2, d: 1 }); }, hat() {} },
  helga: { p: [3, 1, 24], base(g) { shape(g, circ(0, 0, 26, 26), SK); },
    face(g, e) { cheeks(g, -7, 18, 9); eye(g, -2, -1, 6.5, e, { iris: '#2f6fd0', skin: SK }); eye(g, 14, -1, 6.5, e, { flip: 1, iris: '#2f6fd0', skin: SK }); brow(g, -3, -10, 6, 1.5, '#e0a020'); brow(g, 15, -10, 6, -1.5, '#e0a020'); g.strokeStyle = '#d98b6a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(5, 3); g.quadraticCurveTo(12, 7, 6, 8); g.stroke(); mouth(g, 7, 15, 8, e); },
    hair(g) { for (const [x, s] of [[-25, -1], [22, 1]]) for (let i = 0; i < 4; i++) shape(g, circ(x + s * i * 1.5 - 1, 8 + i * 9, 7 - i * .6, 6), i === 3 ? '#ff4b3e' : '#ffc93d', { lw: 2.4, d: 3 }); shape(g, h => { h.moveTo(-26, 2); h.quadraticCurveTo(-26, -24, 2, -24); h.quadraticCurveTo(26, -24, 26, 0); h.quadraticCurveTo(14, -14, 3, -15); h.quadraticCurveTo(-14, -13, -26, 2); }, '#ffc93d', { d: 3 }); },
    hat(g, c) { for (const s of [-1, 1]) shape(g, h => { h.moveTo(s * 22, -18); h.quadraticCurveTo(s * 44, -18, s * 41, -46); h.quadraticCurveTo(s * 32, -32, s * 17, -30); h.closePath(); }, '#fff0cf', { d: 4 }); shape(g, h => { h.moveTo(-28, -10); h.quadraticCurveTo(-26, -39, 0, -39); h.quadraticCurveTo(26, -39, 28, -10); h.closePath(); }, '#a8b2c8'); shape(g, h => rr(h, -30, -15, 60, 9, 4), c, { d: 3 }); } },
  basior: { p: [2, 1, 23], base(g) { for (const [x, r] of [[-15, -.25], [15, .2]]) shape(g, h => { h.moveTo(x - 11, -14); h.lineTo(x + r * 40, -46); h.lineTo(x + 12, -16); h.closePath(); }, '#6b6f8f'); shape(g, h => { h.moveTo(-26, 4); h.lineTo(-33, 12); h.lineTo(-22, 13); h.quadraticCurveTo(-10, 27, 4, 25); h.quadraticCurveTo(27, 22, 26, -2); h.quadraticCurveTo(24, -27, 0, -26); h.quadraticCurveTo(-26, -24, -26, 4); }, '#7f84a6'); },
    face(g, e) { shape(g, h => { h.moveTo(0, 4); h.quadraticCurveTo(16, -4, 38, 6); h.quadraticCurveTo(40, 14, 28, 18); h.quadraticCurveTo(8, 25, 0, 16); h.closePath(); }, '#cfd3e6', { d: 4 }); eye(g, -2, -5, 7, e, { iris: '#e8b500', skin: '#6b6f8f' }); eye(g, 14, -5, 7, e, { flip: 1, iris: '#e8b500', skin: '#6b6f8f' }); shape(g, circ(35, 5, 6, 4.6), INK, { d: 2 }); mouth(g, 19, 14, 9, e); if (e !== 'bol') { g.fillStyle = '#fff'; g.beginPath(); poly(g, [24, 13, 29, 11, 27, 19]); g.fill(); } },
    hair(g) { shape(g, circ(-23, 0, 8, 11), '#ff4fa3', { d: 4 }); }, hat(g, c) { g.lineCap = 'round'; for (const [w, q] of [[11, INK], [6, c]]) { g.lineWidth = w; g.strokeStyle = q; g.beginPath(); g.arc(0, -3, 29, Math.PI * 1.02, Math.PI * 1.85); g.stroke(); } } },
  fuszer: { p: [3, 0, 23], base(g) { shape(g, circ(0, 0, 25, 25), '#f2c6a5'); },
    face(g, e) { eye(g, -1, -4, 7.5, e, { iris: '#7a3fd0' }); eye(g, 15, -5, 5.5, e, { flip: 1, iris: '#7a3fd0' }); brow(g, -2, -14, 6, -1, '#d8d3ea'); brow(g, 15, -13, 5, 1, '#d8d3ea'); mouth(g, 9, 12, 7, e); shape(g, circ(10, 4, 6, 5), '#ef9d86', { lw: 2.4, d: 2 }); },
    hair(g) { shape(g, h => { h.moveTo(-24, 6); h.quadraticCurveTo(-14, 12, -4, 14); h.quadraticCurveTo(8, 24, 22, 12); h.quadraticCurveTo(28, 26, 16, 40); h.quadraticCurveTo(12, 46, 4, 56); h.quadraticCurveTo(0, 42, -10, 38); h.quadraticCurveTo(-26, 26, -24, 6); }, '#e3dff2', { d: 5 }); },
    hat(g, c) { shape(g, h => { h.moveTo(-25, -13); h.quadraticCurveTo(-16, -44, -4, -58); h.quadraticCurveTo(-16, -72, -34, -62); h.quadraticCurveTo(8, -84, 14, -54); h.quadraticCurveTo(20, -34, 27, -14); h.closePath(); }, c); shape(g, circ(1, -13, 38, 8), dark(c, .15), { d: 3 }); g.fillStyle = '#ffd84d'; g.beginPath(); star(g, 5, -32, 7); star(g, -8, -26, 4); g.fill(); } },
  nurek: { p: [6, 1, 18], base(g) { shape(g, circ(0, 0, 30, 29), '#d99b3a'); shape(g, circ(6, 1, 22, 21), '#9c6420', { d: 3 }); shape(g, circ(6, 1, 18, 17), '#bfe9ef', { lw: 2.6, d: 4 }); },
    face(g, e) { eye(g, 0, -1, 5, e); eye(g, 13, -1, 5, e, { flip: 1 }); mouth(g, 7, 9, 5, e); shape(g, h => { h.moveTo(7, 5); h.quadraticCurveTo(-3, 3, -7, 9); h.quadraticCurveTo(3, 11, 7, 8); h.quadraticCurveTo(12, 11, 20, 9); h.quadraticCurveTo(17, 3, 7, 5); }, '#c9653a', { lw: 2, d: 1 }); },
    hair(g) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .4; shape(g, circ(6 + Math.cos(a) * 20.5, 1 + Math.sin(a) * 19.5, 2.4), '#ffd98a', { lw: 1.5, shade: 0 }); } g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.arc(6, 1, 13, Math.PI * 1.1, Math.PI * 1.45); g.stroke(); shape(g, h => rr(h, -10, -37, 16, 10, 3), '#9c6420', { d: 3 }); }, hat() {} },
  yeti: { p: [3, 2, 21], base(g) { shape(g, h => fluff(h, 0, 0, 31, 30, 15), '#f4fbff'); shape(g, circ(4, 3, 20, 18), '#7fb7e8', { lw: 2.6, d: 4 }); },
    face(g, e) { eye(g, -3, -2, 6.5, e, { skin: '#6aa2d6' }); eye(g, 13, -2, 6.5, e, { flip: 1, skin: '#6aa2d6' }); mouth(g, 5, 11, 9, e); if (e !== 'bol') { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.8; for (const x of [0, 11]) { g.beginPath(); poly(g, [x - 3, 13, x + 3, 13, x, 7]); g.fill(); g.stroke(); } } },
    hair(g) { for (const s of [-1, 1]) shape(g, h => { h.moveTo(s * 14, -24); h.quadraticCurveTo(s * 27, -28, s * 26, -43); h.quadraticCurveTo(s * 13, -39, s * 6, -28); h.closePath(); }, '#6f86b0', { d: 3 }); shape(g, h => { h.moveTo(-16, -20); h.lineTo(-10, -6); h.lineTo(-3, -17); h.lineTo(4, -7); h.lineTo(10, -17); h.lineTo(17, -9); h.lineTo(22, -21); h.quadraticCurveTo(2, -36, -16, -20); }, '#f4fbff', { d: 3 }); }, hat() {} },
  mucka: { p: [2, 0, 23], base(g) { for (const s of [-1, 1]) shape(g, h => { h.moveTo(s * 20, -10); h.quadraticCurveTo(s * 42, -16, s * 42, -2); h.quadraticCurveTo(s * 34, 6, s * 20, 0); h.closePath(); }, '#f7efe6', { d: 3 }); shape(g, h => rr(h, -25, -26, 51, 50, 21), '#f7efe6', { inside: h => { h.fillStyle = '#4b3550'; h.beginPath(); ell(h, -16, -12, 15, 17, .4); h.fill(); } }); },
    face(g, e) { eye(g, -4, -6, 7, e, { skin: '#d8c8c4' }); eye(g, 15, -6, 7, e, { flip: 1, skin: '#d8c8c4' }); shape(g, h => rr(h, -10, 5, 39, 20, 10), '#ffb0b5', { d: 4 }); g.fillStyle = '#a34e66'; g.beginPath(); ell(g, 2, 11, 3, 2.4); ell(g, 18, 11, 3, 2.4); g.fill(); mouth(g, 10, 18, 7, e === 'atak' ? 'ok' : e); },
    hair(g) { for (const s of [-1, 1]) shape(g, h => { h.moveTo(s * 9, -23); h.quadraticCurveTo(s * 27, -26, s * 24, -44); h.quadraticCurveTo(s * 13, -36, s * 1, -28); h.closePath(); }, '#ffe3a8', { d: 3 }); shape(g, h => { h.moveTo(-9, -26); h.quadraticCurveTo(0, -36, 10, -26); h.quadraticCurveTo(7, -16, 3, -13); h.quadraticCurveTo(0, -20, -3, -14); h.quadraticCurveTo(-8, -18, -9, -26); }, '#8a5a3c', { d: 2 }); }, hat() {} },
  beton: { p: [3, 1, 24], base(g) { shape(g, h => poly(h, [-27, -22, 24, -26, 29, 20, 20, 27, -24, 25]), '#a7adba', { inside: h => { h.fillStyle = 'rgba(60,50,90,.25)'; h.beginPath(); for (const [x, y, r] of [[-18, 10, 3], [-12, 18, 2], [22, -10, 2.4], [-20, -8, 2], [14, 21, 2.6]]) ell(h, x, y, r); h.fill(); h.strokeStyle = 'rgba(50,35,80,.6)'; h.lineWidth = 2; h.beginPath(); h.moveTo(-26, -2); h.lineTo(-17, 2); h.lineTo(-20, 9); h.stroke(); } }); },
    face(g, e) { shape(g, h => rr(h, -9, -9, 34, 13, 4), '#5d6275', { lw: 2.4, shade: 0, light: 0 }); eye(g, 0, -2, 5.5, e, { white: '#ffe27a', skin: '#5d6275' }); eye(g, 16, -2, 5.5, e, { flip: 1, white: '#ffe27a', skin: '#5d6275' }); if (e === 'ok') { g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-3, 14); g.lineTo(19, 13); g.stroke(); } else mouth(g, 8, 12, 9, e); }, hair() {},
    hat(g, c) { shape(g, h => { h.moveTo(-27, -15); h.quadraticCurveTo(-26, -42, 0, -42); h.quadraticCurveTo(26, -42, 28, -16); h.closePath(); }, '#ffc21f'); shape(g, h => rr(h, -31, -20, 72, 8, 4), '#ffc21f', { d: 3 }); shape(g, h => rr(h, -4, -44, 9, 25, 4), c, { d: 3 }); } },
};
function fluff(h, x, y, a, b, n) { for (let i = 0; i <= n; i++) { const t = i / n * TAU, px = x + Math.cos(t) * a, py = y + Math.sin(t) * b; if (!i) h.moveTo(px, py); else { const m = (i - .5) / n * TAU; h.quadraticCurveTo(x + Math.cos(m) * a * 1.22, y + Math.sin(m) * b * 1.22, px, py); } } h.closePath(); }
function needles(g, a, b, n) { g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU, c = Math.cos(t), s = Math.sin(t); g.moveTo(c * a, s * b); g.lineTo(c * (a + 6), s * (b + 6)); } g.stroke(); }

const HAT = {
  cylinder(g, c) { shape(g, h => rr(h, -18, -62, 38, 46, 4), '#2b2440'); shape(g, h => rr(h, -19, -30, 40, 10, 2), c, { d: 3 }); shape(g, circ(1, -18, 32, 7), '#2b2440', { d: 3 }); },
  korona(g) { shape(g, h => poly(h, [-23, -16, -28, -46, -13, -33, 1, -52, 15, -33, 30, -46, 25, -16]), '#ffd23d'); for (const [x, q] of [[-13, '#ff4b3e'], [1, '#2f8cff'], [15, '#2fc65b']]) shape(g, circ(x, -23, 4), q, { lw: 2, d: 1 }); },
  daszek(g, c) { shape(g, h => { h.moveTo(-26, -9); h.quadraticCurveTo(-26, -36, 0, -36); h.quadraticCurveTo(25, -36, 26, -12); h.closePath(); }, c); shape(g, h => { h.moveTo(4, -15); h.quadraticCurveTo(34, -20, 47, -8); h.quadraticCurveTo(26, -8, 4, -8); h.closePath(); }, dark(c), { d: 2 }); shape(g, circ(0, -36, 3.5), lite(c), { lw: 2 }); },
  kowboj(g) { shape(g, h => { h.moveTo(-20, -18); h.quadraticCurveTo(-22, -50, -8, -48); h.quadraticCurveTo(1, -40, 10, -48); h.quadraticCurveTo(24, -50, 22, -18); h.closePath(); }, '#b06b35'); shape(g, h => { h.moveTo(-46, -26); h.quadraticCurveTo(-22, -10, 1, -12); h.quadraticCurveTo(24, -10, 48, -26); h.quadraticCurveTo(36, -2, 1, -5); h.quadraticCurveTo(-34, -2, -46, -26); }, '#c98045', { d: 4 }); },
  mikolaj(g) { shape(g, h => { h.moveTo(-24, -14); h.quadraticCurveTo(-14, -52, 14, -44); h.quadraticCurveTo(-24, -58, -44, -26); h.quadraticCurveTo(30, -70, 27, -14); h.closePath(); }, '#e8303f'); shape(g, circ(-43, -24, 8), '#fff', { d: 3 }); shape(g, h => rr(h, -30, -20, 61, 13, 6), '#fff', { d: 4 }); },
  garnek(g) { shape(g, h => rr(h, -27, -44, 56, 32, 7), '#8fa0b8'); shape(g, h => rr(h, 27, -36, 26, 8, 4), INK, { d: 2 }); shape(g, h => rr(h, -31, -18, 64, 8, 4), '#b8c6d9', { d: 3 }); },
  pacholek(g) { shape(g, h => poly(h, [-17, -16, -4, -66, 7, -66, 20, -16]), '#ff7a1f', { inside: h => { h.fillStyle = '#fff'; h.fillRect(-40, -46, 80, 10); h.fillRect(-40, -30, 80, 8); } }); shape(g, h => rr(h, -27, -19, 57, 8, 3), '#e0600f', { d: 3 }); },
  kucharz(g) { shape(g, h => { h.moveTo(-20, -24); h.bezierCurveTo(-46, -30, -34, -58, -16, -52); h.bezierCurveTo(-10, -70, 14, -68, 17, -53); h.bezierCurveTo(38, -58, 46, -30, 22, -24); h.closePath(); }, '#fff'); shape(g, h => rr(h, -21, -29, 44, 16, 3), '#f1ecff', { d: 3 }); },
  aureola(g) { g.lineCap = 'round'; for (const [w, q] of [[11, INK], [6, '#ffe14d']]) { g.lineWidth = w; g.strokeStyle = q; g.beginPath(); g.ellipse(1, -43, 22, 6.5, 0, 0, TAU); g.stroke(); } },
  rogi(g) { for (const s of [-1, 1]) shape(g, h => { h.moveTo(s * 8, -22); h.quadraticCurveTo(s * 12, -40, s * 27, -46); h.quadraticCurveTo(s * 27, -28, s * 20, -16); h.closePath(); }, '#e8303f', { d: 3 }); },
  kaczka(g) { shape(g, h => { h.moveTo(-24, -34); h.quadraticCurveTo(-24, -20, -4, -19); h.quadraticCurveTo(20, -19, 20, -34); h.quadraticCurveTo(4, -40, -8, -34); h.closePath(); }, '#ffd23d'); shape(g, circ(12, -44, 12), '#ffd23d', { d: 4 }); shape(g, h => rr(h, 20, -45, 14, 7, 3), '#ff8a1f', { lw: 2.4, d: 2 }); g.fillStyle = INK; g.beginPath(); ell(g, 15, -48, 2.4); g.fill(); },
  sombrero(g, c) { shape(g, h => { h.moveTo(-18, -20); h.quadraticCurveTo(-14, -58, 1, -58); h.quadraticCurveTo(16, -58, 20, -20); h.closePath(); }, '#ffd27a'); shape(g, circ(1, -18, 52, 11), '#ffd27a', { d: 4 }); shape(g, h => rr(h, -18, -31, 38, 8, 3), c, { d: 2 }); },
  smiglo(g, c) { shape(g, h => { h.moveTo(-26, -9); h.quadraticCurveTo(-26, -37, 1, -37); h.quadraticCurveTo(26, -37, 27, -10); h.closePath(); }, c, { inside: h => { h.fillStyle = '#ffd23d'; h.fillRect(-9, -40, 19, 34); } }); line(g, [1, -37, 1, -48], 3, '#8fa0b8', 2); shape(g, circ(-14, -49, 15, 4.5, -.1), '#ff4b3e', { lw: 2.4, d: 2 }); shape(g, circ(16, -49, 15, 4.5), '#2f8cff', { lw: 2.4, d: 2 }); },
  irokez(g, c) { shape(g, h => poly(h, [-28, -6, -40, -20, -26, -22, -32, -40, -15, -34, -12, -56, 0, -38, 12, -54, 14, -34, 28, -38, 20, -20]), c); },
  donut(g) { shape(g, circ(1, -31, 27, 14), '#e8a85a'); shape(g, h => { h.moveTo(-25, -33); h.quadraticCurveTo(-20, -46, 1, -46); h.quadraticCurveTo(24, -46, 27, -33); h.quadraticCurveTo(20, -24, 13, -30); h.quadraticCurveTo(6, -22, -2, -29); h.quadraticCurveTo(-12, -22, -25, -33); }, '#ff8fc7', { d: 3 }); for (const [x, y, q] of [[-14, -37, '#fff'], [-3, -41, '#ffe14d'], [9, -38, '#4fd6ff'], [18, -35, '#fff']]) { g.strokeStyle = q; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 2); g.stroke(); } },
  arbuz(g) { shape(g, h => { h.moveTo(-30, -8); h.arc(0, -10, 31, Math.PI, 0); h.closePath(); }, '#2fa84f', { inside: h => { h.strokeStyle = '#176b38'; h.lineWidth = 5; for (const x of [-20, -7, 7, 20]) { h.beginPath(); h.moveTo(x * .3, -42); h.quadraticCurveTo(x * 1.2, -26, x, -6); h.stroke(); } } }); },
  fez(g) { shape(g, h => poly(h, [-19, -15, -14, -46, 16, -46, 21, -15]), '#c22a44'); line(g, [1, -46, -16, -50, -22, -34], 2.5, '#ffd23d', 2); shape(g, circ(-22, -30, 4, 6), '#ffd23d', { lw: 2, d: 1 }); },
  jajko(g) { shape(g, h => { h.moveTo(-32, -18); h.bezierCurveTo(-42, -40, -16, -34, -10, -42); h.bezierCurveTo(6, -54, 18, -36, 30, -36); h.bezierCurveTo(44, -28, 30, -14, 18, -16); h.bezierCurveTo(2, -8, -12, -20, -32, -18); }, '#fffdf4', { d: 4 }); shape(g, circ(2, -31, 11, 9), '#ffb81f', { lw: 2.4, d: 4 }); },
};
const ACC = {
  okulary(g) { shape(g, h => { rr(h, -14, -12, 20, 14, 4); rr(h, 9, -12, 18, 14, 4); }, '#1c1330', { light: .35, d: 4 }); g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(-26, -8); g.lineTo(26, -9); g.stroke(); },
  monokl(g) { g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); ell(g, 15, -3, 11); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#ffd23d'; g.stroke(); g.fillStyle = 'rgba(190,235,255,.35)'; g.fill(); g.lineWidth = 1.8; g.beginPath(); g.moveTo(25, 2); g.quadraticCurveTo(30, 20, 20, 32); g.stroke(); },
  wasy(g) { shape(g, h => { h.moveTo(9, 8); h.bezierCurveTo(0, 3, -10, 18, -21, 8); h.bezierCurveTo(-17, 23, 2, 21, 9, 14); h.bezierCurveTo(16, 21, 32, 23, 36, 8); h.bezierCurveTo(27, 18, 18, 3, 9, 8); }, '#3a2433', { lw: 2.4, d: 2 }); },
  opaska(g) { g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(-25, -14); g.lineTo(25, -5); g.stroke(); shape(g, h => { h.moveTo(5, -13); h.lineTo(25, -9); h.quadraticCurveTo(24, 6, 14, 6); h.quadraticCurveTo(4, 2, 5, -13); }, '#2b2440', { d: 3 }); },
  klaun(g) { shape(g, circ(10, 5, 9), '#ff3b3b', { d: 4 }); }, 
  maska(g, c) { shape(g, h => { h.moveTo(-25, -12); h.quadraticCurveTo(4, -20, 27, -12); h.quadraticCurveTo(28, 6, 16, 5); h.quadraticCurveTo(7, -2, -2, 5); h.quadraticCurveTo(-18, 7, -25, -12); }, c, { d: 3 }); g.fillStyle = '#fff'; g.beginPath(); ell(g, -3, -4, 6, 4.4, .2); ell(g, 16, -4, 5.4, 4.2, -.2); g.fill(); g.fillStyle = INK; g.beginPath(); ell(g, -1, -4, 2.4); ell(g, 17, -4, 2.4); g.fill(); },
  broda(g) { shape(g, h => { h.moveTo(-24, 4); h.quadraticCurveTo(-8, 10, 0, 8); h.quadraticCurveTo(10, 5, 18, 8); h.lineTo(26, 2); h.quadraticCurveTo(28, 30, 6, 37); h.quadraticCurveTo(-22, 32, -24, 4); }, '#7a4526', { d: 5 }); mouth(g, 8, 16, 6, 'ok'); },
  kujon(g) { g.fillStyle = 'rgba(200,240,255,.3)'; g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); ell(g, -3, -3, 10); ell(g, 16, -3, 10); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(4, -6, 5, 6); g.strokeRect(5, -5, 3, 4); },
  lizak(g) { line(g, [16, 14, 34, 20], 2.4, '#fff', 2); shape(g, circ(39, 21, 8), '#ff5fa2', { d: 3 }); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(39, 21, 4, 0, 4.5); g.stroke(); },
  serca(g) { for (const x of [-4, 16]) shape(g, h => { h.moveTo(x, 6); h.bezierCurveTo(x - 17, -6, x - 9, -16, x, -8); h.bezierCurveTo(x + 9, -16, x + 17, -6, x, 6); }, '#ff3b6b', { lw: 2.6, d: 3 }); },
  plaster(g) { g.save(); g.translate(-9, 8); g.rotate(-.6); shape(g, h => rr(h, -10, -4, 20, 8, 4), '#ffd9a8', { lw: 2.2, d: 2 }); g.fillStyle = '#e8b27a'; g.fillRect(-3, -3, 6, 6); g.restore(); },
};

// ——— Tułów ———
const BODIES = {
  halina: { w: 34, col: c => c, deco(g, c) { shape(g, h => { h.moveTo(-10, -26); h.lineTo(14, -26); h.lineTo(19, 9); h.lineTo(-12, 9); h.closePath(); }, '#fff3dc', { lw: 2.4, d: 3 }); g.fillStyle = '#ff6fae'; for (const [x, y] of [[-3, -14], [9, -8], [0, 0], [12, 3]]) { g.beginPath(); star(g, x, y, 4, 5, .5); g.fill(); } }, skirt: 1, limb: '#f3bd98', shoe: '#7a4b8a' },
  zbychu: { w: 42, col: () => '#fff3dc', deco(g, c) { shape(g, h => { h.moveTo(-12, -24); h.lineTo(17, -24); h.lineTo(22, 10); h.lineTo(-14, 10); h.closePath(); }, c, { lw: 2.6, d: 4 }); g.fillStyle = '#fff'; g.beginPath(); star(g, 4, -7, 9, 8, .55); g.fill(); }, limb: '#f0a987', shoe: '#5b3423', leg: '#4a5a8a' },
  blorp: { w: 30, col: c => c, deco(g) { shape(g, circ(3, -10, 8), '#ffe14d', { lw: 2.4, d: 3 }); }, limb: '#f28bd0', shoe: '#5a3a9a' },
  pralkomat: { w: 50, box: 1, col: () => '#e9eef7', deco(g, c) { shape(g, h => rr(h, -20, -32, 42, 8, 2), c, { lw: 2.4, d: 2 }); shape(g, circ(2, -7, 15), '#7a8aa8', { d: 3 }); shape(g, circ(2, -7, 11), '#5ec8ea', { lw: 2.4, d: 4 }); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); ell(g, -2, -10, 3); ell(g, 6, -4, 2); g.fill(); }, limb: '#aab4c8', shoe: '#5d6a86' },
  golab: { w: 34, col: () => '#a9b6d6', deco(g, c) { g.fillStyle = 'rgba(80,190,140,.5)'; g.beginPath(); ell(g, 0, -28, 17, 7); g.fill(); shape(g, h => poly(h, [-7, -20, 15, -20, 4, -3]), c, { lw: 2.6, d: 2 }); g.fillStyle = '#fff'; g.font = "13px 'Titan One'"; g.textAlign = 'center'; g.fillText('G', 4, -9); }, limb: '#8d9cc0', shoe: '#ff8a4a', leg: '#ff8a4a', thin: 1 },
  listonosz: { w: 32, col: () => '#28335f', deco(g, c) { line(g, [-14, -29, 17, 2], 5, c, 2); shape(g, h => rr(h, 8, -4, 19, 15, 3), '#b8763a', { lw: 2.6, d: 3 }); g.fillStyle = c; g.fillRect(-20, 4, 26, 5); }, limb: '#28335f', shoe: '#1c2344' },
  kaktus: { w: 36, col: () => '#4fb85c', deco(g, c) { g.strokeStyle = 'rgba(20,80,50,.4)'; g.lineWidth = 3; for (const x of [-10, 0, 10]) { g.beginPath(); g.moveTo(x, -30); g.lineTo(x * 1.1, 6); g.stroke(); } shape(g, h => { h.moveTo(-23, -2); h.lineTo(24, -2); h.lineTo(19, 14); h.lineTo(-18, 14); h.closePath(); }, c, { d: 3 }); }, limb: '#4fb85c', shoe: '#a5673f', spikes: 1 },
  helga: { w: 40, col: () => '#8a5a3c', deco(g, c) { shape(g, h => fluff(h, 2, -27, 20, 7, 9), '#f3e3c8', { d: 3 }); shape(g, h => rr(h, -22, -1, 46, 8, 3), c, { d: 3 }); shape(g, circ(2, 3, 6), '#ffd23d', { lw: 2.4, d: 2 }); }, limb: SK, shoe: '#6a4028' },
  basior: { w: 34, col: c => c, deco(g) { shape(g, h => poly(h, [-6, -32, 14, -32, 8, 8, 0, 8]), '#fff', { lw: 2.4, d: 3 }); line(g, [-6, -28, 4, -14, 13, -28], 2.6, '#ffd23d', 1.8); shape(g, circ(4, -17, 5), '#ffd23d', { lw: 2, d: 2 }); }, limb: '#7f84a6', shoe: '#fff' },
  fuszer: { w: 34, col: c => c, deco(g) { g.fillStyle = '#ffd84d'; g.beginPath(); star(g, 11, -2, 5); star(g, -8, 3, 4); star(g, -10, -14, 3.4); g.fill(); }, skirt: 1, limb: null, shoe: '#4a2f6a' },
  nurek: { w: 42, col: () => '#c9b183', deco(g, c) { shape(g, h => rr(h, -19, -34, 42, 12, 6), '#d99b3a', { d: 3 }); shape(g, h => rr(h, -23, 0, 48, 8, 2), c, { d: 3 }); shape(g, h => rr(h, -4, -15, 15, 11, 2), '#7d8596', { lw: 2.4, d: 3 }); }, limb: '#c9b183', shoe: '#7d8596' },
  yeti: { w: 46, fur: 1, col: () => '#f4fbff', deco(g, c) { shape(g, h => { h.moveTo(-22, -32); h.quadraticCurveTo(0, -20, 26, -32); h.lineTo(25, -23); h.quadraticCurveTo(2, -11, -22, -23); h.closePath(); }, c, { lw: 2.6, d: 3 }); shape(g, h => rr(h, -13, -20, 11, 22, 3), c, { lw: 2.6, d: 3 }); }, limb: '#e3f2fc', shoe: '#7fb7e8' },
  mucka: { w: 44, col: () => '#f7efe6', deco(g, c) { g.fillStyle = '#4b3550'; g.beginPath(); ell(g, -14, -6, 10, 12, .3); ell(g, 18, 5, 7, 6); g.fill(); shape(g, h => rr(h, -16, -34, 38, 7, 3), c, { lw: 2.4, d: 2 }); shape(g, h => { h.moveTo(-3, -26); h.lineTo(12, -26); h.lineTo(15, -11); h.lineTo(-6, -11); h.closePath(); }, '#ffd23d', { lw: 2.4, d: 3 }); }, limb: '#f7efe6', shoe: '#6a4a3a' },
  beton: { w: 52, box: 1, col: () => '#a7adba', deco(g, c) { shape(g, h => { h.moveTo(-25, -34); h.lineTo(-7, -34); h.lineTo(-4, 9); h.lineTo(-25, 9); h.closePath(); }, c, { lw: 2.6, d: 3 }); shape(g, h => { h.moveTo(26, -34); h.lineTo(13, -34); h.lineTo(12, 9); h.lineTo(26, 9); h.closePath(); }, c, { lw: 2.6, d: 3 }); g.fillStyle = '#fff3b0'; g.fillRect(-24, -14, 19, 6); g.fillRect(13, -14, 12, 6); }, limb: '#8e94a3', shoe: '#ffc21f' },
};
function bakeBody(char, col) {
  const b = BODIES[char], c = canvas(110 * S, 100 * S), g = c.getContext('2d'); g.scale(S, S); g.translate(55, 58); const w = b.w / 2, f = b.col(col);
  shape(g, h => { if (b.box) rr(h, -w, -36, w * 2 + 2, 48, 8); else if (b.fur) fluff(h, 1, -12, w, 23, 12); else if (b.skirt) { h.moveTo(-w + 5, -34); h.quadraticCurveTo(1, -38, w - 4, -34); h.quadraticCurveTo(w + 2, -10, w + 8, 14); h.quadraticCurveTo(0, 20, -w - 7, 14); h.quadraticCurveTo(-w - 1, -10, -w + 5, -34); } else { h.moveTo(-w + 3, -31); h.quadraticCurveTo(1, -40, w - 1, -31); h.quadraticCurveTo(w + 5, -8, w - 2, 9); h.quadraticCurveTo(0, 17, -w + 2, 9); h.quadraticCurveTo(-w - 4, -8, -w + 3, -31); } }, f, { d: 7, inside: h => { b.deco(h, col); } });
  if (b.spikes) { g.save(); g.translate(1, -12); needles(g, w + 1, 22, 10); g.restore(); }
  return c;
}
function bakeHead(look, col, e) {
  const H = HEADS[look.char], c = canvas(HC * 2 * S, HC * 2 * S), g = c.getContext('2d'); g.scale(S, S); g.translate(HC, HC + 14);
  H.base(g);
  if (look.img) { const [x, y, r] = H.p; g.save(); g.beginPath(); ell(g, x, y, r + .5, r + 1.5); g.clip(); const k = Math.min(look.img.width, look.img.height); g.drawImage(look.img, (look.img.width - k) / 2, (look.img.height - k) / 2, k, k, x - r - 1, y - r - 2, r * 2 + 2, r * 2 + 4); if (e === 'bol') { g.fillStyle = 'rgba(255,40,60,.28)'; g.fillRect(-60, -60, 120, 120); } g.restore(); g.beginPath(); ell(g, x, y, r + .5, r + 1.5); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  else H.face(g, e);
  if (look.acc && ACC[look.acc]) ACC[look.acc](g, col);
  H.hair(g);
  if (look.hat && look.hat !== 'brak') { if (HAT[look.hat]) { g.save(); g.translate(0, 2); HAT[look.hat](g, col); g.restore(); } else H.hat(g, col); }
  return c;
}

// ——— Broń w dłoni (rysowana wzdłuż osi x) ———
const PROPS = {
  walek(g) { shape(g, h => rr(h, -10, -3, 52, 6, 3), '#a5673f', { lw: 2.4, d: 2 }); shape(g, h => rr(h, 1, -7, 32, 14, 5), '#e0a868', { d: 4 }); },
  szczypce(g) { line(g, [0, -1, 36, -6], 3, '#b8c6d9', 2); line(g, [0, 1, 36, 6], 3, '#b8c6d9', 2); shape(g, h => rr(h, 30, -5, 18, 10, 5), '#c4532c', { lw: 2.4, d: 3 }); },
  laser(g) { shape(g, h => rr(h, -2, -6, 26, 11, 4), '#5a3a9a', { d: 3 }); shape(g, circ(27, -1, 5), '#7dffb0', { lw: 2.4, d: 1 }); },
  list(g) { shape(g, h => rr(h, 4, -8, 26, 17, 2), '#fff8e8', { lw: 2.4, d: 3 }); g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(4, -8); g.lineTo(17, 2); g.lineTo(30, -8); g.stroke(); },
  topor(g) { shape(g, h => rr(h, -14, -3, 58, 6, 3), '#8a5a3c', { lw: 2.4, d: 2 }); shape(g, h => { h.moveTo(28, -4); h.quadraticCurveTo(24, -22, 32, -28); h.quadraticCurveTo(52, -14, 44, 8); h.quadraticCurveTo(38, 0, 28, -4); }, '#c9d4e6', { d: 4 }); },
  mikrofon(g) { shape(g, h => rr(h, -2, -3, 22, 7, 3), '#3a3f5a', { lw: 2.4, d: 2 }); shape(g, circ(25, 0, 8), '#d4dae8', { d: 3 }); },
  rozdzka(g) { line(g, [-4, 0, 34, 0], 3.6, '#3a2433', 2); shape(g, h => star(h, 38, 0, 11, 5, .5, 0), '#ffe14d', { lw: 2.4, d: 3 }); },
  harpun(g) { line(g, [-12, 0, 44, 0], 3.6, '#7d8596', 2.2); shape(g, h => poly(h, [40, -8, 60, 0, 40, 8, 45, 0]), '#d4dae8', { lw: 2.4, d: 2 }); },
  lopata(g) { line(g, [-16, 0, 34, 0], 4.4, '#8a5a3c', 2.2); shape(g, h => rr(h, 32, -11, 24, 22, 7), '#9fb0c8', { d: 4 }); },
  packa(g) { line(g, [-6, 0, 50, 0], 4, '#8a5a3c', 2.2); shape(g, h => rr(h, 46, -24, 48, 48, 9), '#ff5fa2', { d: 5, inside: h => { h.strokeStyle = 'rgba(80,0,60,.45)'; h.lineWidth = 2; for (let i = 0; i < 5; i++) { h.beginPath(); h.moveTo(50 + i * 10, -24); h.lineTo(50 + i * 10, 24); h.moveTo(46, -18 + i * 9); h.lineTo(94, -18 + i * 9); h.stroke(); } } }); },
  kapusta(g) { shape(g, h => rr(h, -16, -11, 58, 22, 9), '#4c7a45', { d: 5 }); shape(g, circ(42, 0, 7, 13), '#223a26', { d: 2 }); },
  petarda(g) { shape(g, h => rr(h, 0, -8, 30, 15, 4), '#ff3b3b', { d: 4 }); line(g, [30, 0, 40, -10], 2, '#ffd23d', 1.6); },
  zamrazarka(g) { shape(g, h => rr(h, -6, -9, 36, 18, 7), '#8fe3ff', { d: 4 }); shape(g, h => rr(h, 28, -5, 14, 10, 3), '#fff', { d: 2 }); },
  wieszak(g) { g.lineCap = 'round'; for (const [w, c] of [[8, INK], [4, '#d99b3a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(6, -16); g.lineTo(28, 0); g.lineTo(6, 16); g.closePath(); g.moveTo(28, 0); g.quadraticCurveTo(42, 0, 40, -9); g.stroke(); } },
  none() {},
};
const BACK = {
  peleryna(g, c, t, v) { const w = Math.sin(t * 7) * 5; shape(g, h => { h.moveTo(-3, -62); h.quadraticCurveTo(-26 - v * 3, -44, -32 - v * 6, -10 - v * 4 + w); h.quadraticCurveTo(-18 - v * 3, -6 + w * .5, -4, -12); h.closePath(); }, c, { d: 6 }); },
  skrzydla(g, c, t) { const a = Math.sin(t * 9) * .22; g.save(); g.translate(-10, -52); g.rotate(a); shape(g, h => { h.moveTo(0, 0); h.quadraticCurveTo(-22, -34, -50, -28); h.quadraticCurveTo(-42, -20, -46, -12); h.quadraticCurveTo(-34, -10, -34, 0); h.quadraticCurveTo(-22, -2, -18, 10); h.closePath(); }, '#fff', { d: 5 }); g.restore(); },
  nietoperz(g, c, t) { const a = Math.sin(t * 9) * .25; g.save(); g.translate(-10, -52); g.rotate(a); shape(g, h => { h.moveTo(0, 0); h.lineTo(-30, -34); h.lineTo(-56, -20); h.quadraticCurveTo(-44, -14, -44, 0); h.quadraticCurveTo(-32, -8, -26, 6); h.quadraticCurveTo(-16, -2, -6, 12); h.closePath(); }, '#5b3a86', { d: 5 }); g.restore(); },
  plecak(g, c, t, v) { shape(g, h => rr(h, -34, -64, 19, 38, 8), c, { d: 5 }); shape(g, h => poly(h, [-32, -26, -17, -26, -14, -17, -35, -17]), '#5d6a86', { lw: 2.4, d: 2 }); if (v > .3) { g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(-32, -17); g.quadraticCurveTo(-25, 8 + Math.sin(t * 50) * 6, -17, -17); g.fill(); } },
  gitara(g, c) { g.save(); g.translate(-14, -46); g.rotate(-.75); shape(g, h => rr(h, -3, -48, 7, 40, 2), '#8a5a3c', { lw: 2.4, d: 2 }); shape(g, h => { ell(h, 0, -2, 11, 9); }, c, { d: 4 }); shape(g, circ(0, 12, 15, 12), c, { d: 5 }); g.fillStyle = INK; g.beginPath(); ell(g, 0, 5, 4); g.fill(); g.restore(); },
  balon(g, c, t) { const x = -30 + Math.sin(t * 2) * 6; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-8, -40); g.quadraticCurveTo(-22, -70, x, -104); g.stroke(); shape(g, circ(x, -122, 15, 18), c, { d: 5, light: .5 }); },
  ogon(g, c, t) { const w = Math.sin(t * 5) * 8; shape(g, h => { h.moveTo(-8, -26); h.bezierCurveTo(-34, -14, -54, -28 + w, -46, -58 + w); h.bezierCurveTo(-34, -48 + w, -24, -38, -8, -34); h.closePath(); }, '#ff8a3c', { d: 5 }); },
  zolw(g) { shape(g, circ(-15, -42, 17, 23), '#3f9a57', { d: 5 }); g.strokeStyle = 'rgba(15,60,40,.6)'; g.lineWidth = 2.4; g.beginPath(); ell(g, -18, -42, 8, 11); g.stroke(); },
};

const cache = new Map();
const imgs = new Map();
// Zdjęcie gracza: wczytujemy raz, potem odświeżamy bitmapę głowy.
export function photo(src) { if (!src) return null; let i = imgs.get(src); if (!i) { i = new Image(); i.ok = false; i.onload = () => { i.ok = true; }; i.src = src; imgs.set(src, i); if (imgs.size > 60) imgs.delete(imgs.keys().next().value); } return i.ok ? i : null; }
export function sprites(look) {
  const img = photo(look.photo), col = look.col || COLORS[look.color || 0][0], key = [look.char, col, look.hat, look.acc, img ? look.photo.length + look.photo.slice(-60) : 0].join('|');
  let s = cache.get(key);
  if (!s) { if (cache.size > 90) cache.delete(cache.keys().next().value); const L = { ...look, img }; s = { col, body: bakeBody(look.char, col), ok: bakeHead(L, col, 'ok'), atak: bakeHead(L, col, 'atak'), bol: bakeHead(L, col, 'bol') }; cache.set(key, s); }
  return s;
}
// Portret: kadr na głowę z zapasem na czapkę.
export const drawHead = (g, look, x, y, s) => g.drawImage(sprites(look).ok, 48 * S, 48 * S, 96 * S, 96 * S, x, y, s, s);

const REST = { lean: 0, squash: 1, aF: [22, -30], aB: [-14, -28], lF: [8, 0], lB: [-8, 0], prop: .5, head: 0, expr: 'ok', bob: 0, rot: 0 };
export function drawFighter(g, look, P, t, o = {}) {
  if (!FIGHTERS[look.char]) look = { ...look, char: 'halina' };
  const p = { ...REST, ...P }, s = sprites(look), b = BODIES[look.char], limb = b.limb || s.col, legC = b.leg || dark(limb, .12), lw = b.thin ? 5 : 10;
  g.save(); g.rotate(p.lean); g.scale(2 - p.squash > 1.4 ? 1.4 : 2 - p.squash, p.squash); const by = p.bob;
  if (p.rot) { g.translate(0, -46); g.rotate(p.rot); g.translate(0, 46); }
  if (look.back && BACK[look.back]) BACK[look.back](g, s.col, t, o.speed || 0);
  const arm = (a, sx, front) => { const sy = (front ? -46 : -49) + by, ex = a[0], ey = a[1] + by, mx = (sx + ex) / 2 - (front ? 3 : -2), my = (sy + ey) / 2 + 7; line(g, [sx, sy, mx, my, ex, ey], 8.5, front ? limb : dark(limb, .22), 2.8); if (front) { const pr = o.held && PROPS[o.held] ? o.held : FIGHTERS[look.char].prop; g.save(); g.translate(ex, ey); g.rotate(p.prop); if (!p.noProp) PROPS[pr](g); g.restore(); } shape(g, h => ell(h, ex, ey, 8, 7.5), front ? lite(limb, .12) : dark(limb, .15), { lw: 2.8, d: 3 }); };
  const leg = (l, sx, c) => { const kx = (sx + l[0]) / 2 + 4, ky = (-24 + l[1]) / 2; line(g, [sx, -24 + by * .6, kx, ky, l[0], l[1] - 6], lw, c, 2.8); shape(g, h => { h.moveTo(l[0] - 8, l[1] - 1); h.quadraticCurveTo(l[0] - 8, l[1] - 12, l[0] + 2, l[1] - 11); h.quadraticCurveTo(l[0] + 15, l[1] - 9, l[0] + 14, l[1] - 1); h.closePath(); }, b.shoe, { lw: 2.8, d: 3 }); };
  arm(p.aB, -11, false); leg(p.lB, -7, dark(legC, .2)); leg(p.lF, 8, legC);
  g.drawImage(s.body, -55, -58 - 26 + by, 110, 100);
  g.save(); g.translate(3, -78 + by * 1.4); g.rotate(p.head); g.drawImage(s[p.expr] || s.ok, -HC, -HC - 14, HC * 2, HC * 2); g.restore();
  arm(p.aF, 12, true);
  g.restore();
}

// Poza na podstawie stanu z symulacji.
export function poseOf(f, t) {
  const p = {}, ph = f.run * 4.2, sp = Math.abs(f.vx) / 7; const m = f.mv;
  if (f.st.freeze) { p.expr = 'bol'; return p; }
  if (f.hitstun > 0 || f.st.stun || f.st.bubble) { p.expr = 'bol'; const w = Math.sin(t * 30 + f.id); p.aF = [20 + w * 6, -70]; p.aB = [-24, -64 - w * 6]; p.lF = [16, -6 + w * 5]; p.lB = [-15, -8 - w * 5]; if (f.st.stun && f.ground) { p.lean = Math.sin(t * 7) * .12; p.aF = [20, -26]; p.aB = [-18, -24]; p.lF = [9, 0]; p.lB = [-9, 0]; p.head = Math.sin(t * 7) * .2; } else if (f.tumble) p.rot = -t * 13 % TAU; else p.lean = -.3; return p; }
  if (f.act === 'dodge') { p.rot = (1 - f.dodgeT / 22) * TAU * Math.sign(f.dodgeV * f.face || 1); p.squash = .82; p.lF = [10, -12]; p.lB = [-4, -12]; return p; }
  if (f.act === 'shield') { p.squash = .88; p.aF = [22, -56]; p.aB = [14, -46]; p.lF = [13, 0]; p.lB = [-13, 0]; p.expr = 'atak'; p.prop = -1.4; return p; }
  if (f.act === 'normal' && m) {
    const d = m.d, a = m.t < d.s ? -.55 * Math.min(1, m.t / d.s + m.ch / 60) : m.t <= d.e ? 1 : 1 - (m.t - d.e) / (d.end - d.e); p.expr = 'atak'; const k = Math.max(0, a), b = Math.max(0, -a); if (m.ch) p.bob = Math.sin(t * 60) * 1.4;
    p.lF = [14 + k * 6, 0]; p.lB = [-14, 0];
    if (m.k.startsWith('jab')) { const o = m.k === 'jab2'; p.aF = o ? [18, -38] : [20 + k * 32 - b * 16, -46]; p.aB = o ? [-10 + k * 58, -48] : [-10, -36]; p.lean = k * .14; p.prop = -.1; }
    else if (m.k === 'side' || m.k === 'fair' || m.k === 'throw') { p.aF = [24 + k * 34 - b * 58, -48 - b * 26]; p.prop = -.2 + k * .4 - b * 2.6; p.aB = [-18 + b * 26, -40]; p.lean = k * .28 - b * .3; if (m.k === 'fair') { p.lF = [16, -14]; p.lB = [-16, -8]; } }
    else if (m.k === 'up' || m.k === 'uair') { p.aF = [12 + b * 12, -56 - k * 58 + b * 34]; p.prop = -1.5; p.aB = [-16, -40 - k * 20]; p.squash = 1 + k * .1 - b * .14; p.head = -k * .3; }
    else if (m.k === 'down') { p.squash = .82; p.lF = [18 + k * 34, 0]; p.lB = [-18 - k * 28, 0]; p.aF = [28 + k * 10, -22]; p.aB = [-28, -22]; p.prop = .2; }
    else if (m.k === 'dair') { p.lF = [8, 8 + k * 12]; p.lB = [-2, 6 + k * 14]; p.aF = [24, -70]; p.aB = [-22, -70]; p.prop = -1.2; }
    else { p.rot = m.t / d.end * TAU; p.aF = [32, -44]; p.aB = [-28, -44]; p.lF = [18, -6]; p.lB = [-18, -6]; p.prop = 0; }
    return p;
  }
  if (f.act === 'special' && m) {
    const d = m.d, q = Math.min(1, m.t / 8); p.expr = 'atak'; p.prop = -.1;
    switch (d.type) {
      case 'dash': p.lean = .5; p.aF = [38, -48]; p.aB = [-26, -42]; p.lF = [20, -6]; p.lB = [-24, -4]; break;
      case 'rise': p.aF = [10, -108]; p.aB = [-14, -40]; p.prop = -1.5; p.squash = 1.08; p.lF = [4, 2]; p.lB = [-8, 6]; break;
      case 'spin': p.rot = 0; { const a = m.t * .75; p.aF = [Math.cos(a) * 40, -46]; p.aB = [-Math.cos(a) * 40, -46]; p.prop = Math.cos(a) > 0 ? 0 : Math.PI; } break;
      case 'slam': p.aF = [18, -96]; p.aB = [-12, -92]; p.prop = -1.4; p.lF = [10, -10]; p.lB = [-10, -10]; if (m.done) { p.squash = .75; p.aF = [28, -18]; p.aB = [-24, -18]; p.prop = .4; p.lF = [18, 0]; p.lB = [-18, 0]; } break;
      case 'burst': case 'rain': case 'flock': case 'wave': { const u = m.t < (d.delay || 22) ? 0 : 1; p.aF = u ? [38, -58] : [16, -92 - Math.sin(t * 40) * 3]; p.aB = u ? [-34, -58] : [-16, -90]; p.prop = u ? 0 : -1.4; p.squash = u ? 1 : .94; p.lF = [14, 0]; p.lB = [-14, 0]; break; }
      case 'counter': p.aF = [16, -54]; p.aB = [12, -46]; p.squash = .9; p.prop = -1.3; break;
      default: p.aF = [lerp(-8, 46, q), -48]; p.aB = [-16, -38]; p.lean = q * .12; p.lF = [14, 0]; p.lB = [-14, 0];
    } return p;
  }
  if (!f.ground) { const u = clamp(f.vy / 12, -1, 1); p.squash = 1 + Math.min(.12, Math.abs(f.vy) * .008); p.aF = [22, -44 - u * 26]; p.aB = [-20, -42 - u * 26]; p.lF = [12, -10 + u * 6]; p.lB = [-10, -2 - u * 4]; p.lean = clamp(f.vx * .02 * f.face, -.2, .25); p.prop = -.5 - u * .5; return p; }
  if (sp > .12) { const a = Math.sin(ph), c = Math.cos(ph); p.lF = [a * 20, Math.min(0, -c * 13)]; p.lB = [-a * 20, Math.min(0, c * 13)]; p.aF = [10 - a * 18, -34 - Math.abs(a) * 4]; p.aB = [-6 + a * 18, -34]; p.lean = Math.min(.24, sp * .17); p.bob = -Math.abs(c) * 4; p.head = -.06; p.prop = .3; return p; }
  const br = Math.sin(t * 3.2 + f.id); p.bob = br * 1.3; p.aF = [22, -30 + br * 1.5]; p.squash = 1 + br * .008; return p;
}
export const winPose = (t, i) => { const a = Math.abs(Math.sin(t * 5 + i)); return { aF: [36, -84 - a * 14], aB: [-34, -84 - a * 14], prop: -1.3, bob: -a * 5, lF: [10, 0], lB: [-10, 0], expr: 'atak', squash: 1 + a * .04 }; };
