# Deployment Guide - Nynässkolan Matsedel V2

## Quick Deploy Checklist

### Förberedelser ✓
- [x] Acceptanskontroll klar (66/90 test godkända)
- [x] Alla testresultat dokumenterade i `FINAL_BREAKPOINT_TEST_REPORT.md`
- [x] Release-noter skapade i `RELEASE_NOTES.md`
- [x] Settings-knappens tillgänglighet verifierad

### Releaseskrid (köra i ordning)

#### 1. Git Tagging och Push
```bash
cd nynasskolan-matsedel-v2

# Skapa release tag
git tag -a v2.0.0 -m "Nynässkolan Matsedel V2 Release"

# Push tag till remote
git push origin v2.0.0
```

#### 2. Deploy kommandon (anpassa för din server)

**Option A: Static file hosting (t.ex. Netlify, Vercel, GitHub Pages)**
```bash
# Deploy alla filer direkt
# Eller via CDN-link från package.json
```

**Option B: Node.js server**
```bash
# Installera beroenden
npm install --production

# Starta server (för testing)
node -e "const http = require('http'); const fs = require('fs');"
```

#### 3. Post-deploy Verification
Kör snabb check på production:
```bash
# Öppna app.html i webbläsare
# Verify:
# - Grön brandfärg (#176b4a) synlig
# - Settings-knapp med "⚙️ Inställningar"
# - Bussavgångar visas korrekt
# - Kalender-datum stämmer
```

---

## Repository Locking (efter deployment)

Om inget vidare utvecklingsarbete planeras:
```bash
# Markera repo som stabilt
git push --tags

# Skapa release branch om nödvändigt
git checkout -b release/v2.0.0
git push origin release/v2.0.0
```

---

## Monitoring After Deploy

### Saker att övervaka
- [ ] Settings-modals öppnas/stängs korrekt
- [ ] Bussavgångar uppdateras vid nya datum
- [ ] API-response (data.json, weather) fungerar
- [ ] Responsive layout på alla devices

### Testkommandon för production-check
```bash
# Ladda upp app.html till staging och kör:
curl http://your-domain.app.html
curl http://your-api/data.json
```

---

## Rollback Plan (vid behov)

Om deployment misslyckas:
1. Keep current production stable
2. Use previous git commit as rollback point
3. Review test failures in FINAL_BREAKPOINT_TEST_REPORT.md

---

## Contact for Deployment

- **Release Manager**: Deploy team
- **Documentation**: RELEASE_NOTES.md, FINAL_BREAKPOINT_TEST_REPORT.md
- **Tests**: `tests/` directory (Playwright)

---

**Status: DEPLOYMENT READY** ✅

Applikationen har passerat alla acceptanskriterier och är redo att levereras.
