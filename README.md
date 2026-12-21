# Nanulak — zaślepka, koncept 02 („Nanulak śpi”)

Tymczasowa strona Publicznego Przedszkola Niesamorządowego Nanulak w Krakowie:
śpiący kremowy miś na ciemnym tle i latające kolorowe „Z”.
Statyczny HTML + CSS + JS, bez frameworka, bez budowania i bez bazy danych.
Projekt: Figma „Scratchpad”, strona „Nanulak www”, sekcja 07 Geologica (1645:1462),
zachowania wg oryginału 05a (1637:3121).

Podgląd: https://piolun-00.github.io/nanulak_02/

## Uruchomienie lokalne

```sh
python3 -m http.server 8080
# http://localhost:8080
```

Ścieżki są względne (działa w katalogu głównym domeny i pod podścieżką GitHub Pages).
Przy każdej zmianie CSS/JS podbij `?v=` w `index.html`, żeby przeglądarki nie trzymały starej wersji.

## Struktura

```
index.html               jedna strona, BEM; miś (SVG) wpisany w HTML
assets/css/main.css      tokeny, układy: mobile / pion / poziom
assets/js/main.js        status, miś, „Z”, kolorowanie tekstu
assets/js/bear-frames.js klatki animacji misia (oddech, ucho)
assets/img/zzz/          4 litery „Z” (SVG z Figmy, odchudzone svgo: 840 KB → 130 KB)
assets/img/icons/        status otwarte / zamknięte
assets/fonts/            Geologica 400–500 (Google Fonts, SIL OFL 1.1, patrz OFL.txt)
og-image.png             podgląd do udostępniania (1200 × 630), eksport z Figmy (sekcja 04 · Ikony, 1651:4085)
favicon*, icon-*, apple-touch-icon.png   ikony z tej samej sekcji Figmy (?v=2 w index.html i manifeście)
```

## Układy

| Widok | Warunek | Co się dzieje |
|---|---|---|
| Poziom (desktop, tablet poziomo) | ≥ 1000 px, poziomo, ≥ 567 px wysokości | Miś przyklejony do prawego dolnego rogu, skala `--u` (1 px przy 1440 × 810 i 1194 × 834; rośnie do 1,6 na dużych ekranach, maleje, zanim głowa wejdzie na kontakty) |
| Pion / wąsko (tablet pionowo) | ≥ 600 px | Tytuł 34, kontakty w dwóch kolumnach (prawa 181 px), miś nad kontaktami |
| Pion (mobile, tablet) | aspect ≤ 1 | Bez przewijania: wszystko w 100dvh; miś wypełnia miejsce między tytułem a kontaktami, na mobile tekst maleje do 13 px na niskich ekranach |
| Mobile | < 600 px | Tytuł 26, każda informacja w osobnym wierszu, tekst 16/19 |

## Zachowanie

- **„Z”** krążą po ekranie (łagodnie skręcają) i odbijają się od krawędzi. Część jest za tekstem
  i misiem (`.zzz--back`), część przed nimi (`.zzz--front`, bez klikania). Im dłużej miś śpi,
  tym więcej „Z” wylatuje mu z głowy, pojedynczo (co ok. 5 s, najwyżej 18); nowa wylatuje
  dopiero, gdy nad głową jest wolne miejsce. „Z” odbijają się od siebie, więc nie nachodzą
  na siebie. Gdy miś się budzi, wszystkie ulatują w górę i stają przy górnej krawędzi
  (w całości widoczne, w razie potrzeby w kilku rzędach); gdy zaśnie, znów krążą.
  Na starcie od razu 8–14 „Z” (zależnie od ekranu) rozsianych bez nakładania; potem dochodzą znad głowy, najwyżej 14–25. Wyłaniają się spokojnie (ok. 2,8 s rosną i nabierają krycia), losowane z 4 kształtów makiety
  i 13 nowych (Figma, sekcja z-tki 1647:4053; szary nie barwi linków). Nie da się ich złapać,
  przeciągnąć ani odepchnąć. Przełączniki i liczby: obiekt `ZZZ` w `main.js`.
- **Miś** domyślnie śpi i oddycha. Mysz: hover na misiu albo na dowolnym tekście go budzi
  (ucho drga, powieka się unosi, oko śledzi kursor), „Z” ulatują pod krawędź; po zjechaniu zasypia.
  Dotyk: tap w misia budzi go na ok. 3 s (licząc od puszczenia palca), oko patrzy na miejsce
  dotyku. Tap w link nie budzi misia na stałe (focus budzi tylko z klawiatury). Szczegóły niżej.
- **Linki** (telefony, mail, adres, Facebook) na hover / focus / tap biorą kolor jednej z „Z”,
  nigdy tego samego dwa razy z rzędu. Zwykły tekst nie zmienia koloru, tylko budzi misia.
  Focus z klawiatury: dodatkowo ramka 2 px, promień 4, odstęp 6/1.
- **Wielkość tekstu** na poziomie: 14 px przy 1194, 16 px przy 1440, 18 px przy 1920,
  od 2560 co najmniej 21 px (płynnie). Tytuł i cały blok kontaktów skalują się razem z tekstem.
- **Status** otwarte/zamknięte liczony w czasie Warszawy (pon.–pt. 7:00–17:30), z polskimi świętami.
  Stopka „Nanulak © 2026” w ostatnim wierszu, w prawej kolumnie (linia telefonów i maila), w wierszu z Facebookiem (bez hovera); na mobile osobny wiersz z linią.
- **Ograniczony ruch** (`prefers-reduced-motion`): „Z” stoją, miś nie oddycha i nie rusza uchem, kolor na hover zostaje.

## Animacja misia

Trzy animacje Radka z Figmy (Animacje, 1647:4025) spięte w jeden ciąg (decyzja Radka 21.12):

```
Resting (oddech, pętla 4,2 s) → hover/tap → Wake up (ucho + powieka, 2,5 s)
  → obudzony: oko śledzi kursor (dotyk: ostatnie miejsce dotyku)
  → zjazd kursora / 3 s po tapnięciu → Fall asleep (przeciąganie się, 5 s) → Resting
```

- Każda animacja kończy się tam, gdzie zaczyna następna (powieka zamknięta ↔ otwarta), więc nie ma skoków.
- Bez przeskoków (Radek 21.12): budzenie w połowie oddechu najpierw przewija oddech do klatki b00 (ok. 0,2 s);
  ponowne budzenie w trakcie zasypiania wraca z bieżącego przeciągnięcia i powieki płynnie, a zasypianie
  rusza dopiero, gdy ciało wróci do pozycji wyjściowej.
- Szybkie najechanie i zjechanie: miś najpierw otwiera oko, dopiero potem zasypia.
  Najechanie w trakcie zasypiania wraca do „obudzony” od bieżącej pozycji powieki.
- „Z” ulatują pod górną krawędź na początku budzenia i ruszają w kółko, gdy powieka prawie opadnie (ok. 2,9 s zasypiania); 0,4 s później znad głowy wychodzi pierwsza nowa „Z”.
- Klatki ciała (oddech b00–b24, ucho u1–u16 / d1–d16) są w `assets/js/bear-frames.js`
  (ścieżki z Figmy, odchudzone svgo), czasy klatek i krzywe powieki w `main.js`, sekcja „Miś”.
- Ograniczony ruch: bez oddechu, ucha i przeciągania się; powieka przeskakuje od razu.
- Na zewnątrz: `data-state="asleep|awake"`, `data-phase` i zdarzenie `sleeper:change` na `.sleeper`,
  `window.nanulakBear.wake(ms)` / `.sleep()` / `.state` / `.phase`.
- Klatki kończą się na 609 jednostkach szerokości, dlatego widać najwyżej 605–608 jednostek misia.

## Do zrobienia

- Odstęp 4 px między telefonami — do potwierdzenia przez Radka.
- Linki BIP i deklaracji dostępności dopiero w docelowej stronie.
- Adres Map Google: wyszukiwanie po nazwie i adresie; podmienić na link do wpisu.
- Po przeniesieniu na docelową domenę podmienić adresy w meta OG / canonical.
