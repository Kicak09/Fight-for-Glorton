# WYLOT!

Mroczna, gotycka bijatyka na telewizor, sterowana telefonami. Im więcej obrażeń ma przeciwnik, tym dalej leci. Wyrzuć go poza ekran.

To oryginalna gra w duchu dawnych przeglądarkowych bijatyk na arenie: własne postacie, plansze, grafika i muzyka.

## Uruchomienie

**Windows, bez instalowania czegokolwiek:**

1. Pobierz [**WYLOT.exe**](https://github.com/Kicak09/Fight-for-Glorton/releases/download/gra/WYLOT.exe) na komputer podłączony do telewizora.
2. Kliknij go dwa razy. Jeśli Windows pokaże niebieskie okno, wybierz **Więcej informacji → Uruchom mimo to** (plik nie ma płatnego podpisu).
3. Gdy zapyta o zaporę, zezwól na **sieci prywatne**. Bez tego telefony się nie połączą.
4. Gra otworzy się w przeglądarce. Kliknij **Zaczynamy**, potem **Pełny ekran**.
5. Gracze skanują kod QR telefonem. Muszą być w **tej samej sieci Wi-Fi** co komputer.

Czarne okno z adresem to serwer gry: zostaw je otwarte, zamknięcie kończy zabawę.

**Mac, Linux albo wersja z kodu:** **Code → Download ZIP**, rozpakuj i kliknij dwa razy **START-Mac-Linux.command** (na Windows **START-Windows.bat**). Jeśli brakuje Node.js, skrypt sam pobierze go do folderu gry.

Podczas gry internet nie jest potrzebny. Najlepiej działa w Chrome lub Edge.

## Gdy telefon się nie łączy

- **Windows pyta o zaporę**: zaznacz sieci prywatne i zezwól.
- **Kod prowadzi pod zły adres**: kliknij „Nie działa? Pokaż inny adres” pod kodem.
- **Sieć dla gości** często blokuje połączenia między urządzeniami. Użyj zwykłej sieci albo hotspotu.

- **Dużo graczy**: komputer podłącz do routera **kablem**, a telefony trzymaj w sieci 5 GHz. To pomaga najbardziej. Internet nie ma znaczenia, liczy się samo Wi-Fi.
- **Połączenie się rwie**: kolorowa kropka u góry kontrolera pokazuje jego jakość. Podejdź bliżej routera i wyłącz oszczędzanie baterii w telefonie. Po zerwaniu telefon sam wraca do walki.

Każdy może ustawić przyciski po swojemu: w menu telefonu **Ułóż przyciski**. Przeciągnij przycisk w wygodne miejsce, a − i + zmieniają jego wielkość. Telefon to zapamiętuje.

## Pełny ekran na telefonie

- **Android**: włącza się sam po pierwszym dotknięciu.
- **iPhone**: otwórz stronę w Safari, potem **Udostępnij → Do ekranu początkowego** i uruchom grę z ikony. Przeglądarka na iPhonie nie pozwala stronie ukryć pasków. Ikona pamięta adres komputera, więc gdy się zmieni, dodaj ją ponownie.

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

- **24 postacie**, każda z 4 mocami i SUPER (razem 120)
- **12 plansz** z własnymi pułapkami, które poszerzają się przy większej liczbie graczy
- **8 trybów**, w tym drużynowe, plus turniej
- **18 przedmiotów** i **10 utrudnień**
- Kolory, czapki, dodatki, okrzyk i **własne zdjęcie zamiast twarzy**
- Do **16 graczy**, brakujących zastąpią boty

Pierwszy podłączony telefon to kapitan: ustawia grę w zakładce „Gra ★”. Zdjęcia zostają w telefonie i w pamięci komputera na czas gry.

## Dla osoby technicznej

Bez instalowania zależności. `node tools/build.mjs win` składa WYLOT.exe, a GitHub Actions robi to po każdym wypchnięciu zmian. Serwer tylko przekazuje wiadomości, a rozgrywka liczy się w przeglądarce ekranu głównego.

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

Biblioteki w repozytorium: ws, qrcode-generator i NoSleep.js (MIT), kroje Grenze Gotisch i Grenze (OFL).
