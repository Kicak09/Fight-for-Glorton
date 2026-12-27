// Zawodnicy i ich moce. Każda moc to typ (patrz sim/moves.js) + parametry.
// Sloty: n = moc bez kierunku, s = w bok, u = w górę (ratunek), d = w dół, x = SUPER.
export const FIGHTERS = {
  halina: {
    name: 'Babcia Halina', tag: 'Karmi i karci', w: 96, spd: 1, jump: 1, pow: 1.12, h: 84, prop: 'walek', c: '#c86bd6',
    moves: {
      n: { name: 'Gorący pieróg', type: 'shot', sprite: 'pierog', dmg: 8, kb: 5, speed: 11, grav: .22, vy: -3, r: 13, life: 80, status: ['burn', 60], cd: 28 },
      s: { name: 'Wózek na zakupy', type: 'dash', sprite: 'wozek', dmg: 11, kb: 8, ang: 50, speed: 13, dur: 24, cd: 70 },
      u: { name: 'Parasolka', type: 'rise', sprite: 'parasol', dmg: 7, kb: 7, ang: 80, vy: -16, vx: 3, dur: 16, glide: 90, cd: 20 },
      d: { name: 'Kałuża rosołu', type: 'trap', sprite: 'rosol', puddle: true, dmg: 2.2, kb: 1, r: 52, life: 260, status: ['slow', 40], max: 2, cd: 110 },
      x: { name: 'Niedzielny obiad', type: 'rain', sprite: 'pierog', count: 26, every: 4, dmg: 9, kb: 9, r: 20, status: ['burn', 60] },
    },
  },
  zbychu: {
    name: 'Zbychu Grill', tag: 'Mistrz rusztu', w: 112, spd: .92, jump: .97, pow: 1.1, h: 90, prop: 'szczypce', c: '#ff8a1f',
    moves: {
      n: { name: 'Kiełbasa powrotna', type: 'shot', sprite: 'kielbasa', dmg: 7, kb: 6, speed: 13, back: 26, r: 16, life: 90, pierce: true, cd: 50 },
      s: { name: 'Podpałka', type: 'beam', sprite: 'ogien', dmg: 1.7, kb: 2.2, len: 170, wide: 46, dur: 34, tick: 6, status: ['burn', 70], cd: 80 },
      u: { name: 'Wybuch butli', type: 'rise', sprite: 'ogien', dmg: 10, kb: 9, ang: 85, vy: -18, vx: 2.5, dur: 14, cd: 20 },
      d: { name: 'Rozsypany węgiel', type: 'shot', sprite: 'wegiel', dmg: 5, kb: 4, speed: 5, vy: -8, grav: .5, count: 5, spread: 80, r: 10, life: 100, bounce: 2, status: ['burn', 90], cd: 90 },
      x: { name: 'Wielkie grillowanie', type: 'burst', sprite: 'ogien', dmg: 26, kb: 15, r: 270, delay: 30, status: ['burn', 180], armor: true },
    },
  },
  blorp: {
    name: 'Blorp', tag: 'Turysta z daleka', w: 90, spd: 1.06, jump: 1.08, pow: 1.2, h: 80, prop: 'laser', c: '#9b5cff',
    moves: {
      n: { name: 'Laser turystyczny', type: 'shot', sprite: 'laser', dmg: 5, kb: 4, speed: 20, r: 9, life: 48, pierce: true, cd: 20 },
      s: { name: 'Skok czasoprzestrzenny', type: 'blink', dist: 230, dmg: 9, kb: 8, ang: 60, r: 60, cd: 75 },
      u: { name: 'Mini spodek', type: 'rise', sprite: 'spodek', dmg: 5, kb: 6, ang: 90, vy: -13, vx: 5, dur: 28, cd: 20 },
      d: { name: 'Studnia grawitacyjna', type: 'trap', sprite: 'dziura', well: true, dmg: 2, kb: .5, r: 135, life: 130, max: 1, arm: 14, cd: 170 },
      x: { name: 'Porwanie', type: 'mega', sprite: 'ufo', dmg: 3.2, kb: 3, len: 1000, wide: 210, dur: 90, tick: 6, down: true, end: 15 },
    },
  },
  pralkomat: {
    name: 'Pralkomat 3000', tag: 'Wiruje bez litości', w: 126, spd: .84, jump: .94, pow: 1.1, h: 88, prop: 'none', c: '#19c9c9',
    moves: {
      n: { name: 'Bąbel', type: 'shot', sprite: 'babel', dmg: 4, kb: 1, speed: 6, grav: -.04, r: 22, life: 110, status: ['bubble', 70], cd: 80 },
      s: { name: 'Zaginiona skarpeta', type: 'shot', sprite: 'skarpeta', dmg: 6, kb: 5, speed: 12, count: 3, spread: 22, r: 12, life: 55, cd: 48 },
      u: { name: 'Wirowanie 1400', type: 'spin', sprite: 'woda', dmg: 2.4, kb: 3, end: 8, r: 72, dur: 38, tick: 6, vy: -10.5, speed: 4, cd: 20 },
      d: { name: 'Program ciężki', type: 'slam', dmg: 14, kb: 11, r: 110, cd: 70 },
      x: { name: 'Awaria pralki', type: 'spin', sprite: 'woda', dmg: 4, kb: 5, end: 16, r: 155, dur: 120, tick: 8, speed: 8.5, armor: true },
    },
  },
  golab: {
    name: 'Kapitan Gołąb', tag: 'Obrońca rynku', w: 82, spd: 1.15, jump: 1.02, pow: 1.12, h: 78, prop: 'none', jumps: 4, c: '#8fb8ff',
    moves: {
      n: { name: 'Pióra', type: 'shot', sprite: 'pioro', dmg: 3.5, kb: 3, speed: 15, count: 3, spread: 18, r: 9, life: 40, cd: 26 },
      s: { name: 'Lot patrolowy', type: 'dash', dmg: 9, kb: 8, ang: 45, speed: 16, dur: 18, air: true, cd: 60 },
      u: { name: 'Podryw', type: 'rise', sprite: 'pioro', dmg: 6, kb: 6, ang: 85, vy: -17, vx: 4, dur: 14, glide: 70, cd: 20 },
      d: { name: 'Niespodzianka', type: 'shot', sprite: 'kupa', dmg: 9, kb: 6, speed: 0, vy: 5, grav: .5, r: 13, life: 90, status: ['slow', 90], ang: 270, cd: 40 },
      x: { name: 'Wezwanie stada', type: 'flock', sprite: 'golab', count: 34, every: 3, dmg: 6, kb: 8, r: 20, speed: 17 },
    },
  },
  listonosz: {
    name: 'Ninja Listonosz', tag: 'Awizo z zaskoczenia', w: 86, spd: 1.18, jump: 1.08, pow: 1.02, h: 84, prop: 'list', c: '#2f8cff',
    moves: {
      n: { name: 'Ostre listy', type: 'shot', sprite: 'list', dmg: 4, kb: 3, speed: 17, count: 2, spread: 10, r: 10, life: 45, cd: 20 },
      s: { name: 'Doręczenie ekspres', type: 'dash', dmg: 10, kb: 8, ang: 55, speed: 19, dur: 13, ghost: true, cd: 60 },
      u: { name: 'Zwrot do nadawcy', type: 'blink', up: true, dist: 250, dmg: 8, kb: 8, ang: 85, r: 62, cd: 20 },
      d: { name: 'Podejrzana paczka', type: 'trap', sprite: 'paczka', dmg: 15, kb: 11, r: 90, trig: 46, life: 900, arm: 40, max: 2, cd: 80 },
      x: { name: 'Szczyt świąteczny', type: 'rain', sprite: 'paczka', count: 20, every: 5, dmg: 12, kb: 11, r: 26, explode: 85 },
    },
  },
  kaktus: {
    name: 'Kaktus Edek', tag: 'Szuka przytulenia', w: 104, spd: .9, jump: .98, pow: 1.12, h: 90, prop: 'none', c: '#2fc65b',
    moves: {
      n: { name: 'Igły', type: 'shot', sprite: 'igla', dmg: 3, kb: 2.5, speed: 16, count: 5, spread: 34, r: 7, life: 26, cd: 34 },
      s: { name: 'Kolczasty uścisk', type: 'hook', sprite: 'pnacze', dmg: 9, kb: 7, ang: 65, len: 250, cd: 75 },
      u: { name: 'Nagły wzrost', type: 'rise', sprite: 'lisc', dmg: 9, kb: 9, ang: 88, vy: -18.5, vx: 1.5, dur: 15, cd: 20 },
      d: { name: 'Najeżenie', type: 'counter', dur: 38, dmg: 13, kb: 12, cd: 90 },
      x: { name: 'Dżungla', type: 'burst', sprite: 'igla', dmg: 9, kb: 9, r: 210, delay: 16, repeat: 4, gap: 22, armor: true, needles: 14 },
    },
  },
  helga: {
    name: 'Helga Młotoręka', tag: 'Przypłynęła, zostanie', w: 114, spd: .94, jump: .98, pow: 1.22, h: 92, prop: 'topor', c: '#ffc21f',
    moves: {
      n: { name: 'Topór z powrotem', type: 'shot', sprite: 'topor', dmg: 9, kb: 7, speed: 14, back: 24, r: 20, life: 90, pierce: true, cd: 62 },
      s: { name: 'Taran z tarczą', type: 'dash', sprite: 'tarcza', dmg: 13, kb: 10, ang: 42, speed: 11, dur: 24, armor: true, cd: 80 },
      u: { name: 'Młynek', type: 'spin', dmg: 2.4, kb: 3, end: 8, r: 76, dur: 32, tick: 6, vy: -12, speed: 4.5, cd: 20 },
      d: { name: 'Róg bitewny', type: 'burst', sprite: 'fala', dmg: 9, kb: 11, flat: true, r: 150, delay: 12, buff: ['rage', 240], cd: 130 },
      x: { name: 'Gniew nieba', type: 'rain', sprite: 'piorun', count: 14, every: 8, dmg: 15, kb: 13, r: 42, bolt: true },
    },
  },
  basior: {
    name: 'DJ Basior', tag: 'Gra do rana', w: 92, spd: 1.05, jump: 1.05, pow: 1.05, h: 86, prop: 'mikrofon', c: '#ff7ac2',
    moves: {
      n: { name: 'Fala basu', type: 'shot', sprite: 'nuta', dmg: 6, kb: 6, speed: 9, grow: .5, r: 14, life: 50, pierce: true, cd: 34 },
      s: { name: 'Winyl', type: 'shot', sprite: 'winyl', dmg: 8, kb: 6, speed: 13, bounce: 5, r: 16, life: 130, grav: .3, vy: -2, cd: 55 },
      u: { name: 'Głośnik w górę', type: 'rise', sprite: 'nuta', dmg: 8, kb: 8, ang: 85, vy: -17, vx: 3.5, dur: 14, cd: 20 },
      d: { name: 'Zmiana rytmu', type: 'burst', sprite: 'fala', dmg: 4, kb: 2, r: 130, delay: 10, status: ['confuse', 110], cd: 150 },
      x: { name: 'Bass drop', type: 'burst', sprite: 'fala', dmg: 9, kb: 9, r: 320, delay: 14, repeat: 4, gap: 26, status: ['confuse', 80], armor: true },
    },
  },
  fuszer: {
    name: 'Fuszer Wspaniały', tag: 'Dyplom z internetu', w: 84, spd: .98, jump: 1.04, pow: 1.05, h: 86, prop: 'rozdzka', c: '#c7264f',
    moves: {
      n: { name: 'Coś z kapelusza', type: 'random', cd: 36, pool: [
        { type: 'shot', sprite: 'krolik', dmg: 9, kb: 7, speed: 8, vy: -7, grav: .5, bounce: 6, r: 16, life: 130 },
        { type: 'shot', sprite: 'gwiazda', dmg: 11, kb: 9, speed: 11, homing: .5, r: 14, life: 100 },
        { type: 'shot', sprite: 'lod', dmg: 5, kb: 1, speed: 13, r: 14, life: 60, status: ['freeze', 60] },
        { type: 'shot', sprite: 'kowadlo', dmg: 16, kb: 12, speed: 6, vy: -11, grav: .7, r: 22, life: 100 },
        { type: 'shot', sprite: 'karta', dmg: 3, kb: 3, speed: 15, count: 7, spread: 60, r: 9, life: 40 } ] },
      s: { name: 'Szukacz', type: 'shot', sprite: 'gwiazda', dmg: 8, kb: 7, speed: 8, homing: .55, r: 13, life: 130, cd: 62 },
      u: { name: 'Znikam!', type: 'blink', up: true, dist: 240, dmg: 7, kb: 7, ang: 80, r: 58, cd: 20 },
      d: { name: 'Mały problem', type: 'burst', sprite: 'gwiazda', dmg: 4, kb: 3, r: 105, delay: 12, status: ['tiny', 260], cd: 170 },
      x: { name: 'Zakazana sztuczka', type: 'rain', sprite: 'mix', count: 24, every: 4, dmg: 12, kb: 11, r: 24 },
    },
  },
  nurek: {
    name: 'Nurek Stefan', tag: 'Bez wody też umie', w: 116, spd: .86, jump: .96, pow: 1.08, h: 90, prop: 'harpun', c: '#b88a3e',
    moves: {
      n: { name: 'Harpun', type: 'hook', sprite: 'lina', dmg: 8, kb: 5, ang: 75, len: 330, cd: 62 },
      s: { name: 'Wściekły rekin', type: 'summon', sprite: 'rekin', dmg: 12, kb: 10, speed: 9, life: 100, r: 28, max: 1, cd: 90 },
      u: { name: 'Gejzer', type: 'rise', sprite: 'woda', dmg: 8, kb: 9, ang: 88, vy: -17.5, vx: 3, dur: 16, cd: 20 },
      d: { name: 'Kotwica', type: 'slam', sprite: 'kotwica', dmg: 16, kb: 11, r: 90, fast: 22, cd: 75 },
      x: { name: 'Tsunami', type: 'wave', sprite: 'fala', dmg: 22, kb: 17, h: 330, speed: 14 },
    },
  },
  yeti: {
    name: 'Yeti Mrożon', tag: 'Zawsze mu gorąco', w: 124, spd: .9, jump: .96, pow: 1.08, h: 94, prop: 'none', c: '#eaf6ff',
    moves: {
      n: { name: 'Śnieżka gigant', type: 'shot', sprite: 'sniezka', dmg: 7, kb: 6, speed: 10, vy: -4, grav: .32, grow: .25, r: 14, life: 90, status: ['slow', 60], cd: 34 },
      s: { name: 'Zjazd na brzuchu', type: 'dash', sprite: 'lod', dmg: 13, kb: 10, ang: 48, speed: 15, dur: 26, cd: 66 },
      u: { name: 'Skok lawinowy', type: 'rise', sprite: 'lod', dmg: 9, kb: 9, ang: 85, vy: -18, vx: 3.5, dur: 14, cd: 20 },
      d: { name: 'Mroźny oddech', type: 'beam', sprite: 'mroz', dmg: 1.4, kb: .6, len: 150, wide: 54, dur: 36, tick: 6, chill: 5, cd: 130 },
      x: { name: 'Epoka lodowcowa', type: 'burst', sprite: 'lod', dmg: 14, kb: 2, r: 340, delay: 24, status: ['freeze', 130], armor: true },
    },
  },
  mucka: {
    name: 'Krowa Mućka', tag: 'Nie z tej łąki', w: 120, spd: .93, jump: .97, pow: 1.0, h: 88, prop: 'none', c: '#f2b48c',
    moves: {
      n: { name: 'Strumień mleka', type: 'beam', sprite: 'mleko', dmg: 1.5, kb: 3.4, len: 220, wide: 34, dur: 30, tick: 5, cd: 66 },
      s: { name: 'Na rogi!', type: 'dash', dmg: 14, kb: 11, ang: 60, speed: 14.5, dur: 22, cd: 85 },
      u: { name: 'Napęd gazowy', type: 'rise', sprite: 'gaz', dmg: 6, kb: 6, ang: 270, vy: -18.5, vx: 3, dur: 16, cloud: true, cd: 20 },
      d: { name: 'Placek polny', type: 'trap', sprite: 'placek', slip: true, dmg: 4, kb: 5, r: 30, trig: 34, life: 1200, arm: 20, max: 3, status: ['stun', 45], cd: 60 },
      x: { name: 'Szarża stada', type: 'flock', sprite: 'krowa', count: 13, every: 8, dmg: 14, kb: 13, r: 42, speed: 13, ground: true },
    },
  },
  beton: {
    name: 'Pan Beton', tag: 'Wylany na budowie', w: 142, spd: 0.74, jump: .9, pow: 1.02, h: 96, prop: 'lopata', c: '#9aa0ad',
    moves: {
      n: { name: 'Cegła', type: 'shot', sprite: 'cegla', dmg: 10, kb: 8, speed: 11, vy: -6, grav: .5, r: 15, life: 90, cd: 42 },
      s: { name: 'Ścianka działowa', type: 'wall', w: 34, h: 120, life: 260, dmg: 8, kb: 9, max: 2, cd: 110 },
      u: { name: 'Winda towarowa', type: 'rise', sprite: 'kurz', dmg: 10, kb: 10, ang: 88, vy: -18, vx: 2, dur: 18, armor: true, cd: 20 },
      d: { name: 'Zagęszczarka', type: 'slam', dmg: 13, kb: 11, r: 100, cd: 110 },
      x: { name: 'Wylewka', type: 'rain', sprite: 'cegla', count: 20, every: 4, dmg: 8, kb: 9, r: 22 },
    },
  },
  // ——— Nasi ludzie ———
  babasia: {
    name: 'Babcia Basia', tag: 'Dla każdego ma prezent', w: 98, spd: .99, jump: 1, pow: .96, h: 82, prop: 'torba', c: '#c0392b',
    moves: {
      n: { name: 'Prezent niespodzianka', type: 'random', cd: 34, pool: [
        { type: 'shot', sprite: 'prezent', dmg: 9, kb: 8, speed: 12, grav: .22, vy: -3, r: 15, life: 80 },
        { type: 'shot', sprite: 'prezent', dmg: 6, kb: 4, speed: 12, grav: .22, vy: -3, r: 15, life: 80, status: ['burn', 90] },
        { type: 'shot', sprite: 'prezent', dmg: 4, kb: 1, speed: 12, grav: .22, vy: -3, r: 15, life: 80, status: ['freeze', 60] },
        { type: 'shot', sprite: 'skarpeta', dmg: 5, kb: 5, speed: 13, count: 3, spread: 22, r: 12, life: 55 }] },
      s: { name: 'Szalik na drutach', type: 'hook', sprite: 'szalik', dmg: 9, kb: 6, ang: 65, len: 270, cd: 75 },
      u: { name: 'Balony urodzinowe', type: 'rise', sprite: 'prezent', dmg: 7, kb: 7, ang: 85, vy: -16.5, vx: 3.5, dur: 15, glide: 80, cd: 20 },
      d: { name: 'Nie otwieraj przed świętami', type: 'trap', sprite: 'prezent', dmg: 14, kb: 11, r: 90, trig: 46, life: 900, arm: 40, max: 2, cd: 85 },
      x: { name: 'Gwiazdka przyszła wcześniej', type: 'rain', sprite: 'prezent', count: 22, every: 5, dmg: 11, kb: 10, r: 25, explode: 80 },
    },
  },
  dziadek: {
    name: 'Dziadek Kazik', tag: 'Wszystko wie za babcię', w: 88, spd: 1.02, jump: 1.02, pow: .99, h: 72, prop: 'laska', c: '#b5763a',
    moves: {
      n: { name: 'Dobra rada', type: 'shot', sprite: 'dymek', dmg: 6, kb: 5, speed: 9, homing: .55, r: 14, life: 75, cd: 36 },
      s: { name: 'Encyklopedia, tom trzeci', type: 'shot', sprite: 'ksiazka', dmg: 11, kb: 9, speed: 13, vy: -4, grav: .32, r: 17, life: 90, cd: 58 },
      u: { name: 'Znam skrót', type: 'blink', up: true, dist: 245, dmg: 8, kb: 8, ang: 85, r: 62, cd: 20 },
      d: { name: 'A nie mówiłem?', type: 'counter', dur: 38, dmg: 13, kb: 12, cd: 90 },
      x: { name: 'Wszystko wie za babcię', type: 'rain', sprite: 'dymek', count: 26, every: 4, dmg: 9, kb: 9, r: 22, status: ['confuse', 60] },
    },
  },
  michal: {
    name: 'Michał Tenisista', tag: 'Gem, set i po meczu', w: 108, spd: 1.06, jump: 1.02, pow: 1.04, h: 90, prop: 'rakieta', c: '#3a7a4a',
    moves: {
      n: { name: 'As serwisowy', type: 'shot', sprite: 'tenis', dmg: 7, kb: 6, speed: 21, bounce: 1, r: 11, life: 55, cd: 30 },
      s: { name: 'Forhend z rozbiegu', type: 'dash', dmg: 12, kb: 9, ang: 42, speed: 16, dur: 18, cd: 66 },
      u: { name: 'Smecz z wyskoku', type: 'rise', sprite: 'gwiazda', dmg: 9, kb: 9, ang: 82, vy: -17.5, vx: 4, dur: 14, cd: 20 },
      d: { name: 'Return', type: 'counter', dur: 34, dmg: 13, kb: 12, cd: 90 },
      x: { name: 'Maszyna do piłek', type: 'flock', sprite: 'tenis', count: 36, every: 3, dmg: 6, kb: 8, r: 16, speed: 19 },
    },
  },
  ignacy: {
    name: 'Ignacy Barista', tag: 'Podwójne, bez cukru', w: 94, spd: 1.1, jump: 1.04, pow: 1.06, h: 96, prop: 'kolba', c: '#8a5a34',
    moves: {
      n: { name: 'Gorące espresso', type: 'shot', sprite: 'filizanka', dmg: 7, kb: 5, speed: 13, vy: -3, grav: .24, r: 13, life: 80, status: ['burn', 70], cd: 30 },
      s: { name: 'Para z dyszy', type: 'beam', sprite: 'para', dmg: 1.6, kb: 2.4, len: 175, wide: 46, dur: 32, tick: 6, status: ['burn', 40], cd: 80 },
      u: { name: 'Kop kofeinowy', type: 'rise', sprite: 'kawa', dmg: 8, kb: 8, ang: 85, vy: -18, vx: 3.5, dur: 14, cd: 20 },
      d: { name: 'Rozlana latte', type: 'trap', sprite: 'latte', puddle: true, dmg: 2.2, kb: 1, r: 54, life: 260, status: ['slow', 50], max: 2, cd: 110 },
      x: { name: 'Potrójne na wynos', type: 'rain', sprite: 'filizanka', count: 26, every: 4, dmg: 9, kb: 9, r: 20, status: ['burn', 70] },
    },
  },
  basia: {
    name: 'Doktor Basia', tag: 'Następny proszę', w: 92, spd: 1.06, jump: 1.05, pow: 1.2, h: 84, prop: 'strzykawka', c: '#3f8f8a',
    moves: {
      n: { name: 'Zastrzyk', type: 'shot', sprite: 'strzykawka', dmg: 6, kb: 4, speed: 17, r: 10, life: 50, status: ['slow', 60], cd: 26 },
      s: { name: 'Stetoskop', type: 'hook', sprite: 'lina', dmg: 9, kb: 6, ang: 70, len: 280, cd: 72 },
      u: { name: 'Dyżur bez snu', type: 'rise', sprite: 'leczenie', dmg: 7, kb: 8, ang: 85, vy: -17.5, vx: 3.5, dur: 14, cd: 20 },
      d: { name: 'Opatrunek', type: 'burst', sprite: 'leczenie', dmg: 6, kb: 7, r: 105, delay: 16, heal: 14, cd: 300 },
      x: { name: 'Karetki na sygnale', type: 'flock', sprite: 'karetka', count: 11, every: 9, dmg: 13, kb: 12, r: 40, speed: 14, ground: true },
    },
  },
  bartek: {
    name: 'Doktor Bartek', tag: 'Zaboli tylko trochę', w: 108, spd: .98, jump: .99, pow: 1.3, h: 90, prop: 'mlotek', c: '#4a6a94',
    moves: {
      n: { name: 'Nieczytelna recepta', type: 'shot', sprite: 'recepta', dmg: 4.5, kb: 3.8, speed: 17, count: 3, spread: 16, r: 13, life: 50, cd: 28 },
      s: { name: 'Nosze, z drogi!', type: 'dash', dmg: 12, kb: 9, ang: 48, speed: 14, dur: 22, cd: 70 },
      u: { name: 'Winda na oddział', type: 'rise', sprite: 'piorun', dmg: 9, kb: 9, ang: 86, vy: -18, vx: 2.8, dur: 15, cd: 20 },
      d: { name: 'Defibrylator', type: 'burst', sprite: 'piorun', dmg: 9, kb: 7, r: 115, delay: 16, status: ['stun', 34], cd: 100 },
      x: { name: 'Odsunąć się! Trzysta!', type: 'rain', sprite: 'piorun', count: 14, every: 8, dmg: 14, kb: 13, r: 42, bolt: true },
    },
  },
  zuzia: {
    name: 'Zuzia Położna', tag: 'Oddychamy spokojnie', w: 94, spd: 1.05, jump: 1.06, pow: 1.0, h: 84, prop: 'butelka', c: '#a8506e',
    moves: {
      n: { name: 'Smoczek', type: 'shot', sprite: 'smoczek', dmg: 6, kb: 5, speed: 14, bounce: 2, grav: .2, vy: -2, r: 12, life: 80, cd: 26 },
      s: { name: 'Pieluchomerang', type: 'shot', sprite: 'pielucha', dmg: 8, kb: 7, speed: 14, back: 22, r: 17, life: 90, pierce: true, cd: 56 },
      u: { name: 'Bocian podrzuci', type: 'rise', sprite: 'pioro', dmg: 6, kb: 7, ang: 85, vy: -17, vx: 4, dur: 14, glide: 80, cd: 20 },
      d: { name: 'Kołysanka', type: 'burst', sprite: 'fala', dmg: 4, kb: .5, r: 120, delay: 18, status: ['stun', 52], cd: 190 },
      x: { name: 'Nalot bocianów', type: 'flock', sprite: 'bocian', count: 26, every: 4, dmg: 8, kb: 9, r: 25, speed: 16 },
    },
  },
  filip: {
    name: 'Filip Psycholog', tag: 'I co pan wtedy poczuł?', w: 92, spd: 1.04, jump: 1.04, pow: 1.08, h: 88, prop: 'notes', c: '#7a4a8a',
    moves: {
      n: { name: 'Trudne pytanie', type: 'shot', sprite: 'pytanie', dmg: 6, kb: 5, speed: 10, grow: .35, r: 13, life: 55, pierce: true, cd: 34 },
      s: { name: 'Kozetka', type: 'summon', sprite: 'kozetka', dmg: 11, kb: 9, speed: 9, life: 90, r: 27, max: 1, cd: 88 },
      u: { name: 'Przełom w terapii', type: 'rise', sprite: 'gwiazda', dmg: 8, kb: 8, ang: 86, vy: -17.5, vx: 3.5, dur: 14, cd: 20 },
      d: { name: 'Hipnoza', type: 'burst', sprite: 'fala', dmg: 5, kb: 2, r: 135, delay: 14, status: ['confuse', 110], cd: 150 },
      x: { name: 'Terapia grupowa', type: 'burst', sprite: 'fala', dmg: 11, kb: 9, r: 290, delay: 28, repeat: 3, gap: 26, status: ['confuse', 150], armor: true },
    },
  },
  pilot: {
    name: 'Kazik Pilot', tag: 'Mówi wasz kapitan', w: 100, spd: 1.06, jump: 1.02, pow: 1.1, h: 90, prop: 'smiglo', c: '#8a3a2e',
    moves: {
      n: { name: 'Papierowy samolocik', type: 'shot', sprite: 'samolocik', dmg: 6, kb: 5, speed: 11, homing: .5, r: 12, life: 80, cd: 32 },
      s: { name: 'Lot koszący', type: 'dash', dmg: 10, kb: 8, ang: 45, speed: 16, dur: 20, air: true, cd: 64 },
      u: { name: 'Katapulta i spadochron', type: 'rise', sprite: 'parasol', dmg: 7, kb: 7, ang: 85, vy: -18, vx: 3, dur: 14, glide: 110, cd: 20 },
      d: { name: 'Zgubiony bagaż', type: 'shot', sprite: 'walizka', dmg: 11, kb: 8, speed: 0, vy: 4, grav: .5, r: 17, life: 90, ang: 60, cd: 46 },
      x: { name: 'Luk bagażowy', type: 'rain', sprite: 'walizka', count: 20, every: 5, dmg: 12, kb: 11, r: 26, explode: 80 },
    },
  },
  stachu: {
    name: 'Stachu Unemployed', tag: 'Oddzwonią na pewno', w: 98, spd: 1.03, jump: 1.03, pow: 1.05, h: 90, prop: 'podanie', c: '#6a5a8a',
    moves: {
      n: { name: 'Job application', type: 'shot', sprite: 'podanie', dmg: 7, kb: 6, speed: 14, r: 15, life: 60, cd: 28 },
      s: { name: 'CV wraca z odmową', type: 'shot', sprite: 'podanie', dmg: 8, kb: 7, speed: 15, back: 22, r: 17, life: 90, pierce: true, cd: 58 },
      u: { name: 'Lot na skórze', type: 'rise', sprite: 'kurz', dmg: 7, kb: 8, ang: 85, vy: -17, vx: 4, dur: 14, glide: 90, cd: 20 },
      d: { name: 'Drzemka do czternastej', type: 'burst', sprite: 'leczenie', dmg: 5, kb: 6, r: 95, delay: 22, heal: 12, cd: 300 },
      x: { name: 'Sto podań dziennie', type: 'rain', sprite: 'podanie', count: 30, every: 4, dmg: 9, kb: 9, r: 24, status: ['slow', 60] },
    },
  },
};
export const FIGHTER_IDS = Object.keys(FIGHTERS);
