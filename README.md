# Nynässkolan Matsedel V2

Veckomeny för Nynässkolan med integration till Skolmatens API.

## Funktioner

- 📅 Veckomeny från Skolmaten.se
- 🌤️ Väderinformation för dagen
- 🚌 Bussavgångstider
- 📱 Responsiv design (mobil och desktop)
- 🎨 Grön brandfärg (#176b4a)

## Installation

### För produktion (standalone HTML):

Eftersom detta är en statisk hemsida med Server-Side Rendering, behöver du **inte** köra servern i production. Endast `app.html` behövs för distribution via GitHub Pages.

### Utveckling:

```bash
npm install  # Installera dependencies
node server-final.js  # Starta proxy-server på port 3001
```

## Projektstruktur

```
nynasskolan-matsedel-v2/
├── app.html              # Huvud HTML (entry point)
├── app.js                # Applikationslogik
├── styles.css            # CSS-stilar
├── server-final.js       # Proxy-server för development
├── package.json          # Dependencies och scripts
└── data/
    └── menu_fixed.json   # Produktionsmenydata
```

## GitHub Pages Deployment

Denna repo är avsedd att publiceras som ett separat GitHub Pages-repository.

### Konfiguration:

- **Repository**: `Nynasskolan-Matsedel-V2` (privat, blir public på Github Pages)
- **Branch**: `main` (eller `master`)
- **Pages-källa**: Root av main-branch (`/`)
- **Distribution**: Static HTML via GitHub Pages

## Övning

Serveren används i development-miljö för att servera `app.html` från rotvägen och hantera API-calls med CORS. För production/GitHub Pages är endast `app.html` nödvändig - sidan renderas direkt i webbläsaren.

## Version

V2 - Green theme with Skolmaten integration
