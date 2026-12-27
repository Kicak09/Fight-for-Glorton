# WYLOT!

Imprezowa bijatyka na telewizor, sterowana telefonami. Im więcej obrażeń ma przeciwnik, tym dalej leci. Wyrzuć go poza ekran.

To oryginalna gra w duchu dawnych przeglądarkowych bijatyk na arenie: własne postacie, plansze, grafika i muzyka.

## Uruchomienie

1. Zainstaluj [Node.js](https://nodejs.org) (wersja LTS) na komputerze podłączonym do telewizora. Tylko raz.
2. Na stronie repozytorium wybierz **Code → Download ZIP** i rozpakuj.
3. Kliknij dwa razy **START-Windows.bat** (Windows) albo **START-Mac-Linux.command** (Mac, Linux).
4. Gra otworzy się w przeglądarce. Kliknij **Zaczynamy**, potem **Pełny ekran**.
5. Gracze skanują kod QR telefonem. Muszą być w **tej samej sieci Wi-Fi** co komputer.

Internet nie jest potrzebny. Najlepiej działa w Chrome lub Edge.

## Gdy telefon się nie łączy

- **Windows pyta o zaporę**: zaznacz sieci prywatne i zezwól.
- **Kod prowadzi pod zły adres**: kliknij „Nie działa? Pokaż inny adres” pod kodem.
- **Sieć dla gości** często blokuje połączenia między urządzeniami. Użyj zwykłej sieci albo hotspotu.

## Sterowanie

| Przycisk | Działanie |
|---|---|
| Lewy kciuk | Chodzenie. W dół przez cienką platformę: spadasz. |
| SKOK | Ponownie w powietrzu: drugi skok. |
| CIOS | Zależy od kierunku. Przytrzymany na ziemi ładuje się. |
| MOC | Cztery moce: bez kierunku, w bok, w górę (ratunek), w dół. |
| TARCZA | Blok. Z kierunkiem: unik. Tarcza i cios: rzut. |
| SUPER | Gdy pasek jest pełny. |

Można też grać na klawiaturze (dwie osoby) i padami. Pauza: Esc lub przycisk na telefonie.

## Zawartość

- **14 postaci**, każda z 4 mocami i SUPER (razem 70)
- **12 plansz** z własnymi pułapkami, które poszerzają się przy większej liczbie graczy
- **8 trybów**, w tym drużynowe, plus turniej
- **18 przedmiotów** i **10 utrudnień**
- Kolory, czapki, dodatki, okrzyk i **własne zdjęcie zamiast twarzy**
- Do **16 graczy**, brakujących zastąpią boty

Pierwszy podłączony telefon to kapitan: ustawia grę w zakładce „Gra ★”. Zdjęcia zostają w telefonie i w pamięci komputera na czas gry.

## Dla osoby technicznej

Bez instalowania zależności i bez budowania. Serwer tylko przekazuje wiadomości, a rozgrywka liczy się w przeglądarce ekranu głównego.

```
server/server.js     pliki + WebSocket (telefon ↔ ekran)
public/js/data/      postacie, moce, plansze, przedmioty, tryby
public/js/sim/       silnik, moce, zasady trybów, boty (działa też w Node)
public/js/gfx/       rysunki, kamera, efekty, HUD
public/js/host.js    ekran główny
public/js/pad.js     telefon
tools/balance.mjs    balans postaci na meczach botów
```

Testy: `npm test`. Inny port: zmienna `PORT`.

Biblioteki w repozytorium: ws i qrcode-generator (MIT), kroje Titan One i Barlow (OFL).
