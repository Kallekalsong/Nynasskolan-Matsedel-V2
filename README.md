# Nynässkolan Matsedel V2

En snabb, responsiv och tillgänglig matsedel för Nynässkolan i Gävle.

## Funktioner

- Aktuell veckomeny och publicerade kommande veckor från Skolmaten.
- Veckoväljare, föregående/nästa vecka och delbara veckolänkar.
- Eftermiddagsbussar: måndag 15:40, tisdag 15:40, onsdag 15:10, torsdag 15:20 och fredag 15:20.
- Väderprognos för Gävle via Open-Meteo.
- Månadskalender med kända studiedagar 7–8 januari 2027.
- Ljust/mörkt läge, större text, utskriftsläge och tangentbordsvänlig navigation.

## Lokal utveckling

Kräver Python 3 och Node.js.

```bash
npm start
```

Öppna http://localhost:3001/.

## Tester

```bash
npm test
npm run test:browser
```

- Statiska tester kontrollerar HTML-struktur, unika ID:n, lokala resurser, CSS-variabler, responsiva regler och menydata.
- Chromium-tester kontrollerar menyinläsning, veckonavigering, väder, kalender, inställningar, felhantering, utskrift, tangentbord och delbara länkar.
- Responsiviteten testas vid 320, 375, 390, 768, 1366 och 1920 pixlar.
- axe-core kontrollerar WCAG 2.1 AA i ljust och mörkt tema.

## Publicering och data

GitHub Actions testar sidan och publicerar endast produktionsfilerna från `dist/` till GitHub Pages. Vid publicering och schemalagda körningar hämtas menydata från Skolmaten. Den nya datan valideras och sparas innan webbplatsen publiceras.

Menyhämtningen använder `scripts/fetch_menu.py`. Den genererade `data/menu.json` är en statisk fil, så webbplatsen behöver ingen backend i produktion.

## Filer

- `index.html` – GitHub Pages entry point.
- `app.html` – samma applikationsskal för lokal utveckling.
- `app.js` – meny, väder, kalender och inställningar.
- `styles.css` – responsiv design och utskriftsregler.
- `data/menu.json` – senast hämtade matsedel.
- `scripts/fetch_menu.py` – uppdaterar menydata.
- `tests/` – offline- och webbläsartester.
