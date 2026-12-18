# Nynässkolan Matsedel V2

En snabb, responsiv och tillgänglig matsedel för Nynässkolan i Gävle.

## Öppna webbplatsen

**[Öppna Nynässkolan Matsedel](https://kallekalsong.github.io/Nynasskolan-Matsedel-V2/)**

Webbplatsen fungerar direkt i webbläsaren – ingen installation behövs.

## På skoldator – rekommenderat sätt

Använd webbversionen och installera den som en webbapp (PWA). Då behöver du **inte ladda ner eller köra en .exe- eller .msi-fil**, och normalt behövs inga administratörsrättigheter.

1. Öppna [Nynässkolan Matsedel](https://kallekalsong.github.io/Nynasskolan-Matsedel-V2/) i Microsoft Edge eller Google Chrome.
2. **Edge:** öppna menyn (⋯) och välj **Appar → Installera den här webbplatsen som en app**.  
   **Chrome:** öppna menyn (⋮) och välj **Casta, spara och dela → Installera sidan som app** (menynamnen kan skilja sig mellan versioner).
3. Bekräfta installationen. Webbplatsen öppnas sedan i ett eget appfönster och kan finnas i Start-menyn.

Om skolan har låst installation av webbappar kan du fortfarande använda webbplatsen direkt i webbläsaren. Skolans IT-regler avgör vilka installationer som tillåts; ingen metod kan garantera att en skoldator accepterar en app.

## Andra nedladdningar

Windows-installationsfilerna nedan är främst avsedda för privata datorer. De är inte kodsignerade, så Windows kan visa en SmartScreen-varning eller så kan skolans säkerhetspolicy blockera dem. Installera dem inte på en skoldator utan skolans godkännande.

- [Windows – installationsfil (.exe)](https://github.com/Kallekalsong/Nynasskolan-Matsedel-V2/releases/download/windows-latest/Nynasskolan-Matsedel-Setup.exe)
- [Windows – MSI-installation](https://github.com/Kallekalsong/Nynasskolan-Matsedel-V2/releases/download/windows-latest/Nynasskolan-Matsedel.msi)
- **[Android – ladda ner APK](https://github.com/Kallekalsong/Nynasskolan-Matsedel-V2/releases/download/android-latest/Nynasskolan-Matsedel-Android.apk)**
- [Visa alla versioner och releaser](https://github.com/Kallekalsong/Nynasskolan-Matsedel-V2/releases)

Nedladdningslänkarna pekar alltid på den senaste lyckade byggda versionen för respektive plattform. Android-installation från APK kan kräva att du tillåter installation från den webbläsare eller filhanterare du använder.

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
