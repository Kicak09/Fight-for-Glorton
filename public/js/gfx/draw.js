// Podstawy rysunku: gruby tusz + cień i światło wewnątrz kształtu.
export const INK = '#0b070c', TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgbC = new Map();
export function rgb(h) { let c = rgbC.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16, n >> 8 & 255, n & 255]; rgbC.set(h, c); } return c; }
export function mix(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + [0, 1, 2].map(i => Math.round(lerp(x[i], y[i], t)).toString(16).padStart(2, '0')).join(''); }
export const dark = (c, t = .3) => mix(c, '#0d070e', t), lite = (c, t = .3) => mix(c, '#f3dcab', t);
export const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export const ell = (g, x, y, a, b = a, r = 0) => { g.moveTo(x + Math.cos(r) * a, y + Math.sin(r) * a); g.ellipse(x, y, a, b, r, 0, TAU); };
export const poly = (g, p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };

// Strona cienia wewnątrz kształtów: plansze mają światło z lewej, postacie z przodu.
let SIDE = -1; export const side = v => { SIDE = v; };
const inv = (g, path, dx, dy, col) => { g.beginPath(); g.rect(-3000, -3000, 9000, 9000); g.save(); g.translate(dx, dy); path(g); g.restore(); g.fillStyle = col; g.fill('evenodd'); };
// Kształt z konturem, twardym cieniem i przygaszonym światłem.
export function shape(g, path, fill, o = {}) {
  const lw = o.lw == null ? 3 : o.lw, sh = o.shade == null ? .28 : o.shade, d = o.d == null ? 6 : o.d;
  g.beginPath(); path(g); g.fillStyle = fill; g.fill();
  if (sh || o.light !== 0) {
    g.save(); g.clip();
    if (o.inside) o.inside(g);
    if (sh) { inv(g, path, d * SIDE, -d, `rgba(12,6,14,${Math.min(.8, sh * 1.9)})`); inv(g, path, d * .45 * SIDE, -d * .45, `rgba(8,4,10,${Math.min(.85, sh * 2)})`); }
    if (o.light !== 0) inv(g, path, -d * .34 * SIDE, d * .34, `rgba(255,226,170,${(o.light || .3) * .8})`);
    g.restore();
  }
  if (lw) { g.beginPath(); path(g); g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = o.ink || INK; g.stroke(); }
}
// Pociągnięcie pędzla: klin od grubego do zera.
export function nick(g, x, y, l, a, w, col = INK) { const c = Math.cos(a), s = Math.sin(a); g.fillStyle = col; g.beginPath(); g.moveTo(x - s * w / 2, y + c * w / 2); g.lineTo(x + c * l, y + s * l); g.lineTo(x + s * w / 2, y - c * w / 2); g.closePath(); g.fill(); }
// Poszarpany brzeg od (x0,y) do (x1,y).
export function rag(h, x0, x1, y, n, amp, seed = 3) { const r = rng(seed * 91 + n); for (let i = 1; i <= n; i++) { h.lineTo(lerp(x0, x1, (i - .55) / n), y + amp * (.35 + r() * .65)); h.lineTo(lerp(x0, x1, i / n), y - amp * r() * .5); } }

// „Tusz”: gotowy rysunek dostaje drżącą kreskę, stłumione barwy, czarny cień z zadziorami
// po stronie odwróconej od światła i ciepły brzeg od strony ognia. Działa na pikselach, więc tylko przy pieczeniu.
const NZ = new Float32Array(1024), HZ = new Float32Array(1024); { const r = rng(11), k = []; for (let i = 0; i < 64; i++) k.push(r() * 2 - 1); for (let i = 0; i < 1024; i++) { const q = i / 16, a = q | 0, f = q - a, u = f * f * (3 - 2 * f); NZ[i] = lerp(k[a & 63], k[(a + 1) & 63], u); HZ[i] = r(); } }
export function ink(cv, S, o = {}) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), I = g.getImageData(0, 0, w, h), s = I.data, O = g.createImageData(w, h), d = O.data;
  const { sh = 3.5, sp = 9, per = 5.5, sat = .8, dim = 1, lw = 2.4, wob = .55, rim = .85, low = 0, lx = .8, ly = -.6 } = o, wS = wob * S, fq = 16 / (5 * S), R = o.rimCol || [255, 176, 92], r0 = (lw + 1.9) * S, k4 = low / h;
  const at = (x, y) => { x |= 0; y |= 0; return x < 0 || y < 0 || x >= w || y >= h ? 0 : s[(y * w + x) * 4 + 3]; };
  for (let y = 0; y < h; y++) {
    const n1 = NZ[(y * fq) & 1023] * wS, bot = 1 - k4 * y;
    for (let x = 0; x < w; x++) {
      const X = Math.round(x + n1 + NZ[(y * fq * .4 + x * fq * .5 + 300) & 1023] * wS * .5), Y = Math.round(y + NZ[(x * fq + 600) & 1023] * wS); if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const q = (Y * w + X) * 4, a = s[q + 3]; if (!a) continue; const p = (y * w + x) * 4; let r = s[q], v = s[q + 1], b = s[q + 2]; const l = r * .3 + v * .59 + b * .11;
      r = l + (r - l) * sat; v = l + (v - l) * sat; b = l + (b - l) * sat; r = ((r - 110) * 1.14 + 106) * 1.03 * dim * bot; v = ((v - 110) * 1.14 + 104) * .96 * dim * bot; b = ((b - 110) * 1.14 + 102) * .86 * dim * bot;
      let dk = 0; if (sh || sp) { const u = (X * -ly + Y * lx) / S / per + 40, i = u | 0, f = u - i, t = (sh + sp * HZ[i & 1023] * Math.max(0, 1 - Math.abs(f - .5) * 2.3)) * S; if (at(X - lx * t, Y - ly * t) < 40) { dk = 1; r = r * .1 + 8; v = v * .08 + 4; b = b * .1 + 9; } }
      if (!dk && rim && l > 34 && at(X + lx * r0, Y + ly * r0) < 40) { r += (R[0] - r) * rim; v += (R[1] - v) * rim; b += (R[2] - b) * rim; }
      else if (HZ[(x * 7 + y * 131) & 1023] > .985) { r *= .72; v *= .7; b *= .7; }
      d[p] = r; d[p + 1] = v; d[p + 2] = b; d[p + 3] = a;
    }
  }
  g.putImageData(O, 0, 0); return cv;
}
export function line(g, pts, w, col, ink = 3) { const p = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); }; g.lineCap = g.lineJoin = 'round'; if (ink) { p(); g.lineWidth = w + ink * 2; g.strokeStyle = INK; g.stroke(); } p(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
export function star(g, x, y, r, n = 5, q = .45, a0 = -Math.PI / 2) { for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, R = i % 2 ? r * q : r; i ? g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) : g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); }
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function text(g, s, x, y, size, col, o = {}) { g.font = `700 ${size * 1.12}px ${o.font || "'Grenze Gotisch'"}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.ink !== 0) { g.lineWidth = o.ink || size * .2; g.lineJoin = 'round'; g.strokeStyle = o.inkCol || INK; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
