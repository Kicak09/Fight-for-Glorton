// Przedmioty spadające na arenę. buff = efekt na czas, held = zastępuje zwykły atak, inst = działa od razu.
export const ITEMS = {
  kanapka: { name: 'Kanapka', inst: 'heal', v: 35, p: 9 },
  kawa: { name: 'Podwójna kawa', buff: 'speed', dur: 480, p: 9 },
  chili: { name: 'Papryczka', buff: 'fire', dur: 420, p: 7 },
  zelazko: { name: 'Żelazna dieta', buff: 'metal', dur: 420, p: 6 },
  drozdze: { name: 'Drożdże', buff: 'giant', dur: 480, p: 7 },
  duch: { name: 'Prześcieradło', buff: 'ghost', dur: 360, p: 5 },
  sprezyny: { name: 'Sprężyny', buff: 'spring', dur: 600, p: 6 },
  wampir: { name: 'Sok z buraka', buff: 'vamp', dur: 540, p: 6 },
  tarcza: { name: 'Pokrywka', buff: 'bubbleShield', dur: 600, p: 7 },
  bateria: { name: 'Bateria', inst: 'charge', v: 60, p: 6 },
  packa: { name: 'Packa na muchy', held: 'packa', uses: 4, p: 7 },
  kapusta: { name: 'Kapustomiot', held: 'kapusta', uses: 6, p: 7 },
  petarda: { name: 'Petarda', held: 'petarda', uses: 2, p: 8 },
  zamrazarka: { name: 'Zamrażacz', held: 'zamrazarka', uses: 4, p: 5 },
  bumerang: { name: 'Wieszak', held: 'wieszak', uses: 5, p: 6 },
  budzik: { name: 'Budzik', inst: 'timestop', v: 130, p: 3 },
  magnes: { name: 'Magnes', inst: 'magnet', v: 0, p: 4 },
  zamiana: { name: 'Zamiana z najbliższym', inst: 'swap', v: 0, p: 4 },
};
export const ITEM_IDS = Object.keys(ITEMS);
