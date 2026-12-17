# Nynässkolan Matsedel V2 – verifieringsrapport

**Publicerad:** 17 december 2026  
**Produktion:** https://kallekalsong.github.io/Nynasskolan-Matsedel-V2/  
**Merge:** PR #1 – `513558518c9da64410db7fb2b32836fba6e5eb51`

## Resultat

- 17 statiska tester godkända.
- 17 Chromium-baserade webbläsartester godkända.
- axe-core WCAG 2.1 AA godkänd i ljust och mörkt tema.
- Responsiv layout kontrollerad vid 320, 375, 390, 768, 1366 och 1920 px.
- Ingen horisontell overflow vid någon testad bredd.
- Meny, veckoväljare, delbara veckolänkar, vädervisning, kalender, inställningar, felhantering, tangentbord och utskrift testade.
- Skärmbilder för 390 px mobil och 1366 px desktop genererade och manuellt granskade.

## Live-publicering

- GitHub Actions hämtade menydata live från Skolmaten.
- Menydata validerades för Nynässkolan, fem dagar och fyra publicerade veckor.
- GitHub Pages-konfiguration, uppladdning och publicering slutfördes utan fel.
- Efter publicering verifierade ett separat smoke-test den riktiga Pages-adressen samt att HTML, JavaScript, CSS och `data/menu.json` gick att hämta.
- Den publicerade menyn hade hämtningstid 17 december 2026 14:44:24 UTC.

**Publiceringskörning:** https://github.com/Kallekalsong/Nynasskolan-Matsedel-V2/actions/runs/50079209300  
**GitHub Pages deploy:** https://github.com/Kallekalsong/Nynasskolan-Matsedel-V2/actions/runs/50079821172

## Automatisk drift

GitHub Actions uppdaterar menyn varje timme vid minut 17. Varje publicering hämtar och validerar menydata, kör statiska tester och Chromium/WCAG-tester, bygger en ren `dist/` med enbart HTML, CSS, JavaScript och menydata, publicerar till GitHub Pages och kontrollerar sedan den live-publicerade sidan.

V1 hålls separat och orörd av V2-ändringarna.
