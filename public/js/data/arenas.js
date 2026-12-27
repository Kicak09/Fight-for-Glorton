// Plansze. x=0 to środek, y=0 główna podłoga, y rośnie w dół. k = poszerzenie dla wielu graczy.
// P(x, y, szerokość, opcje): x to środek platformy.
const P = (x, y, w, o = {}) => ({ x, y, w, h: o.h || (o.solid ? 60 : 18), ...o });
const rnd = (w, a, b) => a + w.rand() * (b - a);

export const ARENAS = {
  blok: {
    name: 'Blok pod Krwawym Księżycem', desc: 'Wichura spycha z dachu. Winda jeździ, choć nikt jej nie wołał.', diff: 1, tempo: 112,
    make: k => ({ plats: [
      P(0, 0, 900 * k, { solid: 1, h: 420, skin: 'blok' }), P(-300 * k, -150, 200 * k, { skin: 'balkon' }), P(300 * k, -150, 200 * k, { skin: 'balkon' }),
      P(0, -290, 220 * k, { skin: 'reklama' }), P(-590 * k, -60, 130 * k, { skin: 'winda', path: { t: 'v', amp: 170, per: 420 } }), P(590 * k, -60, 130 * k, { skin: 'winda', path: { t: 'v', amp: 170, per: 420, ph: .5 } })] }),
    tick(w) {
      const c = w.t % 900;
      if (c === 560) { w.gust = w.rand() < .5 ? -1 : 1; w.emit('warn', { text: w.gust > 0 ? 'WICHURA ▶' : '◀ WICHURA' }); }
      w.wind = c > 620 && c < 860 ? w.gust * .16 : 0;
    },
  },
  pociag: {
    name: 'Pociąg do nikąd', desc: 'Nikt nie sprzedaje biletów powrotnych. Uważaj na znaki.', diff: 2, tempo: 140,
    make: k => ({ plats: [
      P(-430 * k, 0, 390 * k, { solid: 1, h: 120, skin: 'wagon', path: { t: 'v', amp: 5, per: 46 } }), P(0, 0, 390 * k, { solid: 1, h: 120, skin: 'wagon2', path: { t: 'v', amp: 5, per: 46, ph: .33 } }), P(430 * k, 0, 390 * k, { solid: 1, h: 120, skin: 'lokomotywa', path: { t: 'v', amp: 5, per: 46, ph: .66 } }),
      P(-430 * k, -140, 190 * k, { skin: 'skrzynia' }), P(0, -165, 220 * k, { skin: 'skrzynia' }), P(430 * k, -140, 170 * k, { skin: 'skrzynia' })],
      floor: { y: 175, kb: 17, dmg: 12, vx: -15 } }),
    tick(w) {
      const c = w.t % 720;
      if (c === 380) { w.signY = w.rand() < .5 ? -75 : -230; w.emit('warn', { text: w.signY < -100 ? 'ZNAK! KUCNIJ NIŻEJ' : 'ZNAK! SKACZ' }); }
      if (c === 470) w.addHaz({ sprite: 'znak', x: w.arena.blast.r - 40, y: w.signY, vx: -15, w: 40, h: 105, dmg: 14, kb: 13, ang: 150, life: 260 });
    },
  },
  wulkan: {
    name: 'Wulkan Pierdzioch', desc: 'Lawa regularnie podchodzi pod same buty.', diff: 3, tempo: 128,
    make: k => ({ plats: [
      P(0, 0, 420 * k, { solid: 1, h: 90, skin: 'skala' }), P(-460 * k, -70, 260 * k, { solid: 1, h: 70, skin: 'skala' }), P(460 * k, -70, 260 * k, { solid: 1, h: 70, skin: 'skala' }),
      P(-230 * k, -200, 170 * k, { skin: 'skalka' }), P(230 * k, -200, 170 * k, { skin: 'skalka' }), P(0, -330, 230 * k, { skin: 'skalka' }), P(-540 * k, -290, 130 * k, { skin: 'skalka' }), P(540 * k, -290, 130 * k, { skin: 'skalka' })],
      liquid: { type: 'lawa', y: 190, dmg: 13, kb: 19 } }),
    tick(w) {
      const c = w.t % 1200, L = w.arena.liquid;
      if (c === 640) w.emit('warn', { text: 'LAWA IDZIE W GÓRĘ!' });
      const target = c > 720 && c < 1010 ? -45 : 190;
      L.y += Math.max(-2.2, Math.min(2.6, target - L.y));
      if (w.t % 170 === 90) w.addHaz({ sprite: 'bomba-lawa', x: rnd(w, -600, 600) * w.arena.k, y: L.y, vx: rnd(w, -3, 3) * w.arena.k, vy: -rnd(w, 15, 21), g: .4, r: 20, dmg: 9, kb: 9, ang: 80, life: 200, status: ['burn', 90] });
    },
  },
  okret: {
    name: 'Szkuner „Zgaga”', desc: 'Sztorm, fale i kula armatnia za kulą.', diff: 2, tempo: 118,
    make: k => ({ plats: [
      P(0, 0, 820 * k, { solid: 1, h: 110, skin: 'poklad', path: { t: 'v', amp: 26, per: 330 } }), P(-500 * k, -95, 220 * k, { solid: 1, h: 160, skin: 'rufa', path: { t: 'v', amp: 32, per: 330, ph: .1 } }),
      P(-90 * k, -210, 250 * k, { skin: 'reja', path: { t: 'v', amp: 26, per: 330 } }), P(-90 * k, -375, 150 * k, { skin: 'reja', path: { t: 'v', amp: 26, per: 330 } }), P(280 * k, -160, 170 * k, { skin: 'reja', path: { t: 'v', amp: 26, per: 330 } }), P(560 * k, -60, 130 * k, { skin: 'beczka', path: { t: 'v', amp: 40, per: 260 } })],
      liquid: { type: 'morze', y: 185, dmg: 6, kb: 15 } }),
    tick(w) {
      if (w.t % 600 === 380) { w.emit('warn', { text: 'OGNIA!' }); w.cannon = 4; }
      if (w.cannon > 0 && w.t % 28 === 0) { w.cannon--; const d = w.rand() < .5 ? 1 : -1; w.addHaz({ sprite: 'kula', x: d * (w.arena.blast.l + 60), y: rnd(w, -330, -60), vx: d * 13, vy: -3, g: .1, r: 19, dmg: 11, kb: 11, ang: 45, life: 180 }); }
    },
  },
  stacja: {
    name: 'Stacja „Poczekalnia”', desc: 'Mało grawitacji, dużo meteorów. Coś patrzy.', diff: 2, tempo: 104, grav: .52,
    make: k => ({ plats: [
      P(0, 0, 460 * k, { solid: 1, h: 70, skin: 'modul' }), P(-450 * k, 40, 240 * k, { solid: 1, h: 50, skin: 'modul' }), P(450 * k, 40, 240 * k, { solid: 1, h: 50, skin: 'modul' }),
      P(0, -230, 170 * k, { skin: 'panel', path: { t: 'c', amp: 270 * k, ry: 110, per: 900 } }), P(0, -230, 170 * k, { skin: 'panel', path: { t: 'c', amp: 270 * k, ry: 110, per: 900, ph: .5 } }), P(0, -230, 140, { skin: 'panel' })] }),
    tick(w) {
      if (w.t % 540 === 330) { w.emit('warn', { text: 'DESZCZ METEORÓW' }); w.met = 8; }
      if (w.met > 0 && w.t % 16 === 0) { w.met--; w.addHaz({ sprite: 'meteor', x: rnd(w, -700, 700) * w.arena.k, y: w.arena.blast.t + 40, vx: rnd(w, -4, 4) * w.arena.k, vy: 10, g: .05, r: 24, dmg: 12, kb: 11, ang: 70, life: 200, boom: true }); }
    },
  },
  lodowiec: {
    name: 'Kruchy lodowiec', desc: 'Ślisko, a lód pęka pod nogami.', diff: 3, tempo: 122,
    make: k => ({ plats: [
      P(0, 20, 330 * k, { solid: 1, h: 150, skin: 'lod', ice: 1 }), ...[-1, 1].flatMap(s => [P(s * 255 * k, 20, 170 * k, { skin: 'kra', ice: 1, crumble: 70, h: 34 }), P(s * 435 * k, 0, 170 * k, { skin: 'kra', ice: 1, crumble: 70, h: 34 }), P(s * 610 * k, -40, 150 * k, { solid: 1, h: 90, skin: 'lod', ice: 1 }), P(s * 340 * k, -170, 180 * k, { skin: 'kra', ice: 1 })]), P(0, -190, 200 * k, { skin: 'kra', ice: 1, crumble: 80 }), P(0, -340, 150 * k, { skin: 'kra', ice: 1 })],
      liquid: { type: 'woda', y: 230, dmg: 5, kb: 15, status: ['slow', 60] } }),
    tick(w) {
      if (w.t % 420 === 260) { const x = rnd(w, -550, 550) * w.arena.k; for (let i = -1; i <= 1; i++) w.addHaz({ sprite: 'sopel', x: x + i * 90, y: w.arena.blast.t + 60, vy: 0, g: 0, wait: 55 + i * 8, g2: .55, r: 20, dmg: 12, kb: 8, ang: 270, life: 260, boom: true, warnX: true }); }
    },
  },
  pierogarnia: {
    name: 'Fabryka pierogów', desc: 'Taśma jedzie, prasa nie pyta.', diff: 2, tempo: 132,
    make: k => ({ plats: [
      P(-330 * k, 0, 460 * k, { solid: 1, h: 60, skin: 'tasma', conv: 2.6 }), P(330 * k, 0, 460 * k, { solid: 1, h: 60, skin: 'tasma', conv: -2.6 }), P(0, 130, 260 * k, { solid: 1, h: 60, skin: 'kociol', bounce: 21 }),
      P(-430 * k, -170, 230 * k, { skin: 'polka', conv: -2 }), P(430 * k, -170, 230 * k, { skin: 'polka', conv: 2 }), P(0, -170, 230 * k, { skin: 'polka' }), P(-210 * k, -320, 170 * k, { skin: 'polka' }), P(210 * k, -320, 170 * k, { skin: 'polka' })] }),
    tick(w) {
      const k = w.arena.k;
      if (!w.press) w.press = [-1, 1].map(s => w.addHaz({ sprite: 'prasa', x: s * 330 * k, y: -520, w: 120, h: 90, dmg: 18, kb: 14, ang: 80, life: Infinity, on: false, solidArt: true }));
      const c = w.t % 480;
      if (c === 300) w.emit('warn', { text: 'PRASA!', small: true });
      for (const p of w.press) { p.shake = c > 300 && c < 360; p.on = c >= 360 && c < 374; const ty = c >= 360 && c < 400 ? -92 : -520; p.y += Math.max(-7, Math.min(40, ty - p.y)); if (c === 369) w.emit('boom', { x: p.x, y: 0, r: 70, dust: true }); }
    },
  },
  kuchnia: {
    name: 'Kuchnia olbrzyma', desc: 'W słojach coś mruga. Palnik grzeje, toster strzela.', diff: 2, tempo: 116,
    make: k => ({ plats: [
      P(0, 0, 1120 * k, { solid: 1, h: 140, skin: 'blat' }), P(-370 * k, -120, 250 * k, { skin: 'patelnia' }), P(400 * k, -180, 200 * k, { solid: 1, h: 180, skin: 'toster' }), P(20 * k, -230, 260 * k, { skin: 'deska' }), P(-330 * k, -330, 190 * k, { skin: 'chochla', path: { t: 'h', amp: 120, per: 500 } })] }),
    tick(w) {
      const k = w.arena.k, c = w.t % 780;
      if (!w.burner) w.burner = w.addHaz({ sprite: 'palnik', x: -30 * k, y: -26, w: 190 * k, h: 52, dmg: 7, kb: 10, ang: 88, life: Infinity, on: false, status: ['burn', 90], re: 30 });
      w.burner.warn = c > 380 && c < 470; w.burner.on = c >= 470 && c < 690;
      if (w.t % 520 === 180) w.emit('warn', { text: 'TOST!', small: true });
      if (w.t % 520 === 225) for (const f of w.alive()) if (Math.abs(f.x - 400 * k) < 100 * k && f.y <= -170 && f.y > -230) { w.launch(f, 0, -25); }
      if (w.t % 520 === 225) for (const s of [-1, 1]) w.addHaz({ sprite: 'tost', x: 400 * k + s * 42, y: -190, vx: s * 2.4, vy: -19, g: .5, r: 28, dmg: 9, kb: 9, ang: 85, life: 150 });
    },
  },
  wesele: {
    name: 'Wesele upiorów', desc: 'Goście siedzą od stu lat. Stoły odbijają, orkiestra nie zna litości.', diff: 1, tempo: 144,
    make: k => ({ plats: [
      P(0, 0, 1000 * k, { solid: 1, h: 60, skin: 'parkiet' }), P(-350 * k, -95, 210 * k, { skin: 'stol', bounce: 19 }), P(350 * k, -95, 210 * k, { skin: 'stol', bounce: 19 }), P(0, -140, 230 * k, { skin: 'tort' }), P(-200 * k, -300, 170 * k, { skin: 'girlanda' }), P(200 * k, -300, 170 * k, { skin: 'girlanda' }), P(-610 * k, -210, 150 * k, { skin: 'girlanda' }), P(610 * k, -210, 150 * k, { skin: 'girlanda' })] }),
    tick(w) {
      if (w.t % 560 === 400) { w.emit('warn', { text: 'OCZEPINY!', small: true }); w.corks = 10; }
      if (w.corks > 0 && w.t % 10 === 0) { w.corks--; const d = w.rand() < .5 ? 1 : -1; w.addHaz({ sprite: 'korek', x: -d * 660 * w.arena.k, y: -30, vx: d * rnd(w, 8, 17), vy: -rnd(w, 6, 14), g: .35, r: 13, dmg: 6, kb: 8, ang: 60, life: 160 }); }
    },
  },
  zegar: {
    name: 'Wieża zegarowa', desc: 'Platformy kręcą się razem z trybami.', diff: 3, tempo: 120,
    make: k => ({ plats: [
      P(0, 60, 300 * k, { solid: 1, h: 60, skin: 'trybik' }),
      ...[0, 1, 2, 3, 4, 5].map(i => P(0, -130, 165 * k, { skin: 'zab', path: { t: 'c', amp: 420 * k, ry: 215, per: 1500, ph: i / 6 } })), P(0, -150, 210 * k, { skin: 'trybik2' }), P(-650 * k, 0, 150 * k, { solid: 1, h: 50, skin: 'trybik' }), P(650 * k, 0, 150 * k, { solid: 1, h: 50, skin: 'trybik' })] }),
    tick(w) {
      const c = w.t % 700;
      if (c === 430) w.emit('warn', { text: 'BIJE DWUNASTA!', small: true });
      if (c === 520) { w.emit('bell', {}); for (const f of w.alive()) if (!f.inv && f.ground) w.launch(f, 0, -11); }
      if (c === 200) { const d = w.rand() < .5 ? 1 : -1; w.addHaz({ sprite: 'wahadlo', x: 0, y: -640, swing: { a: d * 1.25, len: 560, t: 0, per: 150 }, r: 48, dmg: 15, kb: 14, ang: 45, life: 300 }); }
    },
  },
  balony: {
    name: 'Ostatnie balony', desc: 'Kosz opada pod ciężarem win. I graczy.', diff: 3, tempo: 108,
    make: k => ({ plats: [
      P(0, 0, 360 * k, { solid: 1, h: 70, skin: 'gondola', sink: .35 }), P(-380 * k, -60, 230 * k, { solid: 1, h: 60, skin: 'gondola', sink: .7 }), P(380 * k, -60, 230 * k, { solid: 1, h: 60, skin: 'gondola', sink: .7 }),
      P(-200 * k, -210, 150 * k, { skin: 'chmura', bounce: 17 }), P(200 * k, -210, 150 * k, { skin: 'chmura', bounce: 17 }), P(-600 * k, -190, 150 * k, { skin: 'chmura' }), P(600 * k, -190, 150 * k, { skin: 'chmura' }), P(0, -350, 190 * k, { skin: 'chmura', path: { t: 'h', amp: 260, per: 700 } })] }),
    tick(w) {
      if (w.t % 500 === 300) { const d = w.rand() < .5 ? 1 : -1, y = rnd(w, -300, -60); w.emit('warn', { text: d > 0 ? 'KLUCZ GĘSI ▶' : '◀ KLUCZ GĘSI', small: true }); for (let i = 0; i < 5; i++) w.addHaz({ sprite: 'ges', x: -d * (900 + i * 62), y: y + (i % 2 ? 1 : -1) * i * 14, vx: d * 9, r: 20, dmg: 8, kb: 10, ang: 50, life: 330 }); }
    },
  },
  wieloryb: {
    name: 'Grzbiet wieloryba', desc: 'Nurkuje, kiedy chce. A fontanna wyrzuca w niebo.', diff: 3, tempo: 100,
    make: k => ({ plats: [
      P(0, 0, 980 * k, { solid: 1, h: 220, skin: 'wieloryb', whale: true }), P(-330 * k, -165, 180 * k, { skin: 'tratwa' }), P(330 * k, -165, 180 * k, { skin: 'tratwa' }), P(0, -300, 210 * k, { skin: 'tratwa' }), P(-600 * k, -270, 150 * k, { skin: 'tratwa', path: { t: 'v', amp: 60, per: 400 } }), P(600 * k, -270, 150 * k, { skin: 'tratwa', path: { t: 'v', amp: 60, per: 400, ph: .5 } })],
      liquid: { type: 'morze', y: 120, dmg: 5, kb: 16 } }),
    tick(w) {
      const c = w.t % 1300, p = w.plats[0], k = w.arena.k;
      if (!w.spout) w.spout = w.addHaz({ sprite: 'fontanna', x: 180 * k, y: -200, w: 96, h: 400, dmg: 6, kb: 17, ang: 90, life: Infinity, on: false, re: 30 });
      w.spout.x = 180 * k; w.spout.warn = (c > 260 && c < 340); w.spout.on = c >= 340 && c < 420; w.spout.y = p.y - 200;
      if (c === 800) w.emit('warn', { text: 'WIELORYB NURKUJE!' });
      p.ty = c > 890 && c < 1130 ? 210 : 0;
    },
  },
};
export const ARENA_IDS = Object.keys(ARENAS);
export const TIPS = {};

// Dodatkowe platformy przy 9 i więcej graczach: walka rozchodzi się w górę zamiast tłoczyć na podłodze.
const two = (x, y, w, o) => k => [P(-x * k, y, w * k, { ...o }), P(x * k, y, w * k, { ...o })];
export const MORE = {
  blok: two(520, -320, 150, { skin: 'balkon' }), pociag: two(215, -310, 170, { skin: 'deska' }), wulkan: two(370, -410, 150, { skin: 'skalka' }),
  statek: k => [P(-400 * k, -270, 170 * k, { skin: 'reja', path: { t: 'v', amp: 26, per: 330 } }), P(320 * k, -330, 170 * k, { skin: 'reja', path: { t: 'v', amp: 26, per: 330 } })],
  kosmos: two(470, -140, 170, { skin: 'panel' }), lodowiec: two(170, -340, 160, { skin: 'kra', ice: 1 }), fabryka: two(560, -330, 140, { skin: 'polka' }),
  kuchnia: k => [P(-590 * k, -230, 140 * k, { skin: 'deska' }), P(260 * k, -350, 170 * k, { skin: 'deska' })],
  wesele: two(420, -400, 150, { skin: 'girlanda' }), zegar: two(650, -170, 140, { skin: 'zab' }), balony: two(410, -370, 140, { skin: 'chmura', bounce: 17 }), wieloryb: two(310, -420, 150, { skin: 'tratwa' }),
};
