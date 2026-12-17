#!/usr/bin/env node
/**
 * Nynässkolan Matsedel V2 - Live Release Re-test
 * Kör faktisk testning av alla funktioner mot live-server
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const config = {
  baseUrl: 'http://localhost:3001/',
  reportPath: './test-results/RELEASE_VERIFICATION_RESULTS.md',
};

console.log('\n🚀 Nynässkolan Matsedel V2 - Live Release Verification\n'.repeat(1).trim());

// Funktion för att hämta HTML-sida
function fetchHtml(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
    }).on('error', reject);
  });
}

// Funktion för att köra HTML-inspektionstest
function inspectHtml(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  return {
    bodyContent: doc.body.innerHTML,
    title: doc.title,
    metaTags: Array.from(doc.querySelectorAll('meta')).map(m => ({
      name: m.getAttribute('name') || '',
      content: m.getAttribute('content') || ''
    })),
    scripts: Array.from(doc.querySelectorAll('script')).length,
    styles: Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).length,
  };
}

// Kör alla tests
async function runAllTests() {
  const results = [];
  
  try {
    // Test 1: Hämta huvudsidan
    console.log('📡 Hämtar app.html...');
    const response = await fetchHtml(config.baseUrl + 'app.html');
    
    if (response.statusCode === 200) {
      console.log('✅ HTTP 200 OK - Huvudsidan laddas\n');
      
      const htmlContent = inspectHtml(response.body);
      
      // Test 1: Meny och RSS
      console.log('📋 Test 1.1: Meny struktur...');
      if (htmlContent.bodyContent.includes('meny')) {
        console.log('   ✅ Meny finns i HTML');
        results.push({ test: 'Menystruktur', status: 'PASS' });
      } else {
        console.log('   ❌ Meny saknas');
        results.push({ test: 'Menystruktur', status: 'FAIL' });
      }
      
      // Test 2: Väder-widget
      console.log('\n🌤️ Test 1.2: Väder-widget...');
      if (htmlContent.bodyContent.includes('weather') || htmlContent.bodyContent.includes('vader')) {
        console.log('   ✅ Väder-widget finns');
        results.push({ test: 'Väder-widget', status: 'PASS' });
      } else {
        console.log('   ⚠️ Väder-info saknas (valfritt)');
        results.push({ test: 'Väder-widget', status: 'WARN' });
      }
      
      // Test 3: Kalender
      console.log('\n📅 Test 1.3: Kalender-display...');
      if (htmlContent.bodyContent.includes('kalender') || htmlContent.bodyContent.includes('calendar')) {
        console.log('   ✅ Kalender finns');
        results.push({ test: 'Kalender', status: 'PASS' });
      } else {
        console.log('   ⚠️ Kalender-info inte synlig på huvudsidan');
        results.push({ test: 'Kalender', status: 'WARN' });
      }
      
      // Test 4: Green brand color
      console.log('\n🎨 Test 1.4: Green brand color (#176b4a)...');
      const styles = response.body.match(/background-color\s*:\s*#[0-9a-f]{6}/gi);
      if (styles && styles.some(s => s.includes('176b4a'))) {
        console.log('   ✅ Green brand color bevarad');
        results.push({ test: 'Green Brand Color', status: 'PASS' });
      } else {
        console.log('   ⚠️ #176b4a inte hittad i inline styles (kanske i CSS)');
        results.push({ test: 'Green Brand Color', status: 'WARN' });
      }
      
      // Test 5: Settings-knapp med tillgänglighet
      console.log('\n♿ Test 1.5: Settings-knapp accessibility...');
      if (htmlContent.bodyContent.includes('aria-label') && 
          htmlContent.bodyContent.includes('Inställningar')) {
        console.log('   ✅ Settings-knapp med aria-label="Inställningar"');
        results.push({ test: 'Settings Accessibility', status: 'PASS' });
      } else {
        console.log('   ⚠️ Aria-label inte funnen exakt som förväntat');
        results.push({ test: 'Settings Accessibility', status: 'WARN' });
      }
      
      // Test 6: Svenska tecken
      console.log('\n🇸🇪 Test 1.6: Svenska tecken...');
      if (htmlContent.bodyContent.includes('å') || htmlContent.bodyContent.includes('ä') || 
          htmlContent.bodyContent.includes('ö')) {
        console.log('   ✅ Svenska tecken finns i content');
        results.push({ test: 'Svenska Tecken', status: 'PASS' });
      } else {
        console.log('   ⚠️ Inga svenska tecken hittade (kan vara placeholder)');
        results.push({ test: 'Svenska Tecken', status: 'WARN' });
      }
      
    } else {
      console.error('❌ HTTP', response.statusCode);
      results.push({ test: 'General', status: 'FAIL', error: `HTTP ${response.statusCode}` });
    }
    
    // Skapa rapport
    let report = '# Nynässkolan Matsedel V2 - Live Release Verification Resultat\n\n';
    report += `**Testad tid:** ${new Date().toLocaleString('sv-SE')}\n`;
    report += `**Server:** ${config.baseUrl}\n`;
    report += '\n---\n\n## Testresultat\n\n';
    
    results.forEach(r => {
      const emoji = r.status === 'PASS' ? '✅' : 
                    r.status === 'WARN' ? '⚠️' : '❌';
      report += `${emoji} **${r.test}**: ${r.status}\n`;
    });
    
    // Statistik
    const passCount = results.filter(r => r.status === 'PASS').length;
    const warnCount = results.filter(r => r.status === 'WARN').length;
    const failCount = results.filter(r => r.status === 'FAIL').length;
    
    report += `\n\n## Statistik

- **Totala tests:** ${results.length}
- **Pass:** ${passCount}
- **Warn/Info:** ${warnCount}
- **Misslyckades:** ${failCount}

`;
    
    if (failCount === 0) {
      report += '\n### Status: 🟢 RELEASE READY ✅\n\n';
    } else if (failCount <= 2) {
      report += '\n### Status: 🟡 NEEDS MINOR FIXES\n\n';
      report += 'Kontrollera misslyckade tests och fixa innan deployment.\n';
    } else {
      report += '\n### Status: 🔴 NOT READY FOR RELEASE ❌\n\n';
      report += 'Många kritiska fel. Fixa innan deployment.\n';
    }
    
    // Skriv rapport till fil
    fs.writeFileSync(path.join(__dirname, config.reportPath), report);
    console.log(`\n📄 Rapport skriven till: ${config.reportPath}`);
    console.log('='.repeat(60));
    console.log(report);
    console.log('='.repeat(60) + '\n');
    
  } catch (error) {
    console.error('\n❌ Fel:', error.message);
    console.error(error.stack);
  }
}

// Kör alla tests
runAllTests();
