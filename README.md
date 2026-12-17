# Nynässkolan Matsedel V2

En snabb, responsiv och tillgänglig matsedel för Nynässkolan i Gävle.

## Funktioner

- Aktuell veckomeny och publicerade kommande veckor från Skolmaten.
- Veckoväljare med föregående/nästa vecka.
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
```

Testerna kontrollerar JavaScript-syntax, HTML-struktur och ID:n, lokala resurser, CSS-variabler/responsiva regler samt menyfilens struktur och ISO-veckor.

## Publicering

GitHub Actions testar sidan och publicerar endast produktionsfilerna från `dist/` till GitHub Pages. En schemalagd körning hämtar menydata från Skolmaten varje timme och publicerar den efter godkända tester.

Menyhämtningen använder `scripts/fetch_menu.py`. Den genererade `data/menu.json` är en statisk fil, så själva webbplatsen behöver ingen backend eller lokal server i produktion.

## Filer

- `index.html` – GitHub Pages entry point.
- `app.html` – samma applikationsskal för lokal utveckling.
- `app.js` – meny, väder, kalender och inställningar.
- `styles.css` – responsiv design och utskriftsregler.
- `data/menu.json` – senast hämtade matsedel.
- `scripts/fetch_menu.py` – uppdaterar menydata.
- `tests/` – offline-tester.
