// Tryby gry i modyfikatory: opisy dla menu. Zasady liczą sim/modes.js.
export const MODES = {
  zycia: { name: 'Ostatni na arenie', desc: 'Każdy ma kilka żyć. Wygrywa ten, kto zostanie.', teams: true, lives: true, min: 2 },
  czas: { name: 'Na czas', desc: 'Punkt za każde wyrzucenie, minus za wypadnięcie.', teams: true, time: true, min: 2 },
  korona: { name: 'Złodzieje korony', desc: 'Noś koronę jak najdłużej. Uderzeniem ją odbierzesz.', teams: true, time: true, min: 2 },
  wzgorze: { name: 'Król wzgórza', desc: 'Stój w świecącej strefie. Strefa wędruje.', teams: true, time: true, min: 2 },
  bomba: { name: 'Gorący kartofel', desc: 'Kto trzyma bombę, gdy wybuchnie, traci życie. Podaj ją ciosem!', lives: true, min: 2 },
  zaraza: { name: 'Zaraza', desc: 'Jeden zarażony, reszta ucieka. Złapany przechodzi na drugą stronę.', time: true, min: 3 },
  pilka: { name: 'Kopanina', desc: 'Dwie drużyny, jedna piłka, dwie obręcze. Wszystkie chwyty dozwolone.', time: true, force: 2, min: 2 },
  boss: { name: 'Szef wszystkich szefów', desc: 'Razem przeciw olbrzymowi. Uwaga, jest nerwowy.', lives: true, min: 1 },
};
export const MODE_IDS = Object.keys(MODES);
export const MUTATORS = {
  grawitacja: { name: 'Księżycowa grawitacja', desc: 'Skacz wyżej, spadaj wolniej' },
  olbrzymy: { name: 'Olbrzymy', desc: 'Wszyscy są więksi' },
  mrowki: { name: 'Mrówki', desc: 'Wszyscy są maleńcy' },
  turbo: { name: 'Turbo', desc: 'Szybciej biegasz i bijesz' },
  lodowisko: { name: 'Lodowisko', desc: 'Każda podłoga jest śliska' },
  mocarze: { name: 'Mocny cios', desc: 'Odrzut mocniejszy o połowę' },
  deszcz: { name: 'Deszcz przedmiotów', desc: 'Przedmioty lecą bez przerwy' },
  super: { name: 'Superładowanie', desc: 'SUPER ładuje się trzy razy szybciej' },
  ciemnosc: { name: 'Awaria prądu', desc: 'Widać tylko okolice graczy' },
  odbicie: { name: 'Gumowe ściany', desc: 'Od boków ekranu można się odbić' },
};
export const MUTATOR_IDS = Object.keys(MUTATORS);
export const DEFAULTS = { mode: 'zycia', arena: 'losowa', lives: 3, time: 180, teams: 0, items: 2, bots: 0, botLevel: 2, mutators: [], roulette: false, rounds: 5, party: false, friendly: false };
