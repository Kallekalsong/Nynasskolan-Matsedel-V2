# Nynässkolan Matsedel V2 – verifieringsrapport

**Verifierad:** 17 december 2026  
**Testad branch:** `fix/production-ready-v2`  
**Senaste testade commit:** `3f2a028e1c8a8f54f66d989030e866f0e5778157`

## Resultat

- 17 statiska tester godkända.
- 17 Chromium-baserade webbläsartester godkända.
- axe-core WCAG 2.1 AA godkänd i ljust och mörkt tema.
- Responsiv layout kontrollerad vid 320, 375, 390, 768, 1366 och 1920 px.
- Ingen horisontell overflow vid någon testad bredd.
- Meny, veckoväljare, delbara veckolänkar, vädervisning, kalender, inställningar, tangentbord och utskrift testade.
- Skärmbilder för 390 px mobil och 1366 px desktop genererade och manuellt granskade.

## Menydata

Den incheckade menyfilen validerades för Nynässkolan och innehöll fyra veckor: 2026 vecka 51–53 och 2027 vecka 1. Den senaste hämtningstidpunkten i filen var 17 december 2026 14:20 UTC.

Själva uppdateringsskriptet `scripts/fetch_menu.py` är kopierat från den fungerande och testade V1-pipelinen. V2:s automatiska livehämtning och Pages-publicering ska slutverifieras i master-branchens publiceringskörning.

## Viktig avgränsning

Denna rapport avser den testade V2-branchen. Den är inte ett påstående om att den nya versionen redan är publicerad på GitHub Pages. Publicering räknas som verifierad först när master-branchens deploy-jobb har slutförts med resultatet `success` och den publicerade URL:en har kontrollerats.
