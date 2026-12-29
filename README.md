# Peahood: Osada Groszków

**Zagraj:** https://artlomako.github.io/peahood/

Mała gra przeglądarkowa o osadzie Groszków. Groszki same się zakochują, kłócą, rozstają, ratują nawzajem i wpadają na wynalazki. Ty śledzisz jednego z nich, a potem jego dzieci i wnuki. Nie sterujesz nikim: raz dziennie podejmujesz jedną decyzję dla całej osady.

<img src="docs/screenshot.png" width="300" alt="Osada nad stawem, pod nią pytanie dnia i karta Stefana">

## O co chodzi w grze

- **Pogoda.** Słońce daje jedzenie łące, deszcz pustyni. Gdy jednego jest za dużo, przychodzi susza albo powódź.
- **Sprawy dnia.** Kto ma jeść pierwszy, gdy brakuje jedzenia? Wpuścić głodnych sąsiadów? Często nie ma dobrej odpowiedzi.
- **Boty.** Głosuje z tobą 40 udawanych graczy, którzy dbają głównie o własne rodziny. Można ich wyłączyć.
- **Dziedziczenie.** Groszki mają geny dominujące i recesywne, wzorowane na grochu Mendla. Ukryta cecha może wrócić po kilku pokoleniach.

Jedna decyzja to jeden dzień. Gra zapisuje się w przeglądarce. Statystyki rozgrywki (decyzje i czas namysłu, czas gry, powroty, wersja gry, rodzaj urządzenia i szerokość ekranu, domena strony, z której gracz wchodzi, błędy gry, losowe identyfikatory gracza, świata i wizyty) wysyła do PostHog w Unii Europejskiej tylko wtedy, gdy gracz się na to zgodzi, a wyłączyć je można w każdej chwili w "Więcej > Opinia dla autora". Poza tym jedyne połączenie z siecią to czcionki z Google Fonts, a bez nich gra też działa.

## Uruchomienie u siebie

Potrzebny jest tylko Node.js 20 lub nowszy. Do budowania i testów zasad nie trzeba nic instalować.

```bash
npm run build     # tworzy dist/index.html, który wystarczy otworzyć w przeglądarce
npm test          # testy zasad i zgodności zapisów, około 20 sekund
```

Gotowa gra to jeden plik. Można go wysłać komuś mailem i otworzyć bez internetu.

| Polecenie                   | Co robi                                                                       |
| --------------------------- | ----------------------------------------------------------------------------- |
| `npm run balance -- 60 200` | rozgrywa 60 światów po 200 dni i pokazuje średnie: populację, głód, wynalazki |
| `npm run chronicle -- 5 60` | wypisuje kronikę świata nr 5 przez 60 dni, wygodne do czytania tekstów        |
| `npm run test:browser`      | przeklikuje grę w przeglądarce                                                |
| `npm run format`            | formatuje kod                                                                 |

Dwa ostatnie wymagają wcześniej `npm install`, a test w przeglądarce także `npx playwright install chromium`.

## Publikacja na GitHub Pages

1. Utwórz na GitHubie puste repozytorium `peahood`.
2. W jego ustawieniach wejdź w **Settings > Pages** i jako źródło (**Source**) wybierz **GitHub Actions**.
3. Wyślij kod z katalogu projektu:

   ```bash
   git init -b master
   git add .
   git commit -m "Peahood: pierwsza wersja"
   git remote add origin git@github.com:TWOJ-LOGIN/peahood.git
   git push -u origin master
   ```

Statystyki działają tylko wtedy, gdy w ustawieniach repozytorium (**Settings > Secrets and variables > Actions > Variables**) jest zmienna `POSTHOG_KEY` z kluczem projektu PostHog. Bez niej, także przy budowaniu u siebie, gra niczego nie wysyła.

Każdy push do `master` uruchamia testy, buduje grę i ją publikuje. Gra będzie pod adresem `https://TWOJ-LOGIN.github.io/peahood/`. Postęp widać w zakładce **Actions**.

## Dalszy rozwój z Claude Code

Otwórz katalog w terminalu i uruchom `claude`. Plik `CLAUDE.md` wczyta się sam i wskaże resztę dokumentacji (po angielsku):

| Plik                                         | Zawartość                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                       | najważniejsze zasady pracy, polecenia, mapa kodu                                      |
| [docs/architecture.md](docs/architecture.md) | jak działa zapis i odtwarzanie świata, jak zmieniać zasady bez psucia starych zapisów |
| [docs/game-rules.md](docs/game-rules.md)     | wszystkie zasady i liczby                                                             |
| [docs/design.md](docs/design.md)             | cel gry, wnioski z testów, zasady pisania tekstów                                     |
| [docs/roadmap.md](docs/roadmap.md)           | znane problemy, pomysły, projekt metryk                                               |

Przykład na start: "Przeczytaj docs/roadmap.md i napraw pierwszy znany problem".

## Prawa

Kod jest zastrzeżony (w `package.json`: `UNLICENSED`). Bez osobnej licencji inni nie dostają prawa do używania go, nawet jeśli repozytorium jest publiczne.
