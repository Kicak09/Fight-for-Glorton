// Podstawy rysunku: gruby tusz + cień i światło wewnątrz kształtu.
export const INK = '#1c1330', TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgbC = new Map();
export function rgb(h) { let c = rgbC.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16, n >> 8 & 255, n & 255]; rgbC.set(h, c); } return c; }
export function mix(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + [0, 1, 2].map(i => Math.round(lerp(x[i], y[i], t)).toString(16).padStart(2, '0')).join(''); }
export const dark = (c, t = .3) => mix(c, '#24104a', t), lite = (c, t = .3) => mix(c, '#fff6d8', t);
export const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export const ell = (g, x, y, a, b = a, r = 0) => { g.moveTo(x + Math.cos(r) * a, y + Math.sin(r) * a); g.ellipse(x, y, a, b, r, 0, TAU); };
export const poly = (g, p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };

// Kształt z konturem, cieniem z prawej-dołu i blikiem z lewej-góry.
export function shape(g, path, fill, o = {}) {
  const lw = o.lw == null ? 3 : o.lw, sh = o.shade == null ? .28 : o.shade, d = o.d == null ? 6 : o.d;
  g.beginPath(); path(g); g.fillStyle = fill; g.fill();
  if (sh || o.light !== 0) {
    g.save(); g.clip();
    if (sh) { g.beginPath(); g.rect(-3000, -3000, 9000, 9000); g.save(); g.translate(-d, -d); path(g); g.restore(); g.fillStyle = `rgba(40,14,84,${sh})`; g.fill('evenodd'); }
    if (o.light !== 0) { g.beginPath(); g.rect(-3000, -3000, 9000, 9000); g.save(); g.translate(d * .45, d * .45); path(g); g.restore(); g.fillStyle = `rgba(255,250,225,${o.light || .3})`; g.fill('evenodd'); }
    if (o.inside) o.inside(g);
    g.restore();
  }
  if (lw) { g.beginPath(); path(g); g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = o.ink || INK; g.stroke(); }
}
export function line(g, pts, w, col, ink = 3) { const p = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); }; g.lineCap = g.lineJoin = 'round'; if (ink) { p(); g.lineWidth = w + ink * 2; g.strokeStyle = INK; g.stroke(); } p(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
export function star(g, x, y, r, n = 5, q = .45, a0 = -Math.PI / 2) { for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, R = i % 2 ? r * q : r; i ? g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) : g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); }
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function text(g, s, x, y, size, col, o = {}) { g.font = `${size}px ${o.font || "'Titan One'"}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.ink !== 0) { g.lineWidth = o.ink || size * .22; g.lineJoin = 'round'; g.strokeStyle = o.inkCol || INK; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
