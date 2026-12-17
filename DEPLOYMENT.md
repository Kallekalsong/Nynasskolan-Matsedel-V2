# Deployment

V2 publiceras som en statisk webbplats på GitHub Pages.

## Automatisk process

1. GitHub Actions hämtar källkoden.
2. Schemalagda och manuella körningar uppdaterar `data/menu.json` från Skolmaten.
3. JavaScript-, HTML-, CSS- och datatester körs.
4. Menydata valideras mot Nynässkolan och ISO-veckorna.
5. Endast `index.html`, `app.js`, `styles.css` och `data/menu.json` kopieras till `dist/`.
6. GitHub Pages publicerar `dist/`.

En push till `master` kör tester och publicerar befintlig verifierad menydata. Den schemalagda körningen uppdaterar först menyn.

## Lokal kontroll

Kör `npm start` och öppna http://localhost:3001/. Kör `npm test` före en ändring.

Webbplatsen använder ingen server i produktion. Väder hämtas direkt från Open-Meteo; menyn hämtas från den versionshanterade JSON-filen som uppdateras av GitHub Actions.
