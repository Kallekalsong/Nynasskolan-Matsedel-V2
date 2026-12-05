#!/usr/bin/env node
/**
 * Nynässkolan Matsedel V2 - Final Release Test Suite
 * Kör fullständig testning inför deployment
 */

const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');

// Testkonfiguration
const config = {
  serverPort: 3001,
  baseUrl: `http://localhost:${config.serverPort}/`,
  testTimeout: 60000,
};

console.log('='.repeat(70));
console.log('Nynässkolan Matsedel V2 - Final Release Test Suite');
console.log('='.repeat(70));
console.log('');

// Starta servern
console.log('🚀 Startar server...');
const serverProcess = spawn('node', ['server-final.js'], {
  cwd: __dirname,
  stdio: 'inherit'
});

serverProcess.on('error', (err) => {
  console.error('❌ Fel vid start av server:', err.message);
  process.exit(1);
});

// Väkta för att servern ska vara redo
setTimeout(async () => {
  try {
    const serverHealth = await http.get(config.baseUrl, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log('✅ Server health check: OK');
          runFullTestSuite();
        } else {
          console.error('❌ Server health check misslyckades:', res.statusCode);
          process.exit(1);
        }
      });
    });
  } catch (error) {
    console.error('❌ Server-start misslyckades:', error.message);
    process.exit(1);
  }
}, 3000);

function runFullTestSuite() {
  const tests = [
    {
      category: '1. Meny och RSS',
      tests: [
        testMenuLoads,
        testRSSPipelinen,
        testSvenskaTecken,
        testMåltidsAlternativ,
        testDatumVektionummer,
      ],
    },
    {
      category: '2. Väder',
      tests: [
        testOpenMeteoIntegration,
        testTemperaturVisning,
        testVäderInfo,
        testFelhanteringVäder,
      ],
    },
    {
      category: '3. Kalender',
      tests: [
        testAktuellMånad,
        testDatumStudiedagar,
        testDataVisasKorrekt,
      ],
    },
    {
      category: '4. Bussar',
      tests: [
        testBussMåndag1540,
        testBussTisdag1540,
        testBussOnsdag1510,
        testBussTorsdag1520,
        testBussFredag1520,
      ],
    },
    {
      category: '5. Design och Responsivitet',
      tests: [
        viewport: 390 × 844),
        viewport: 480 × 900),
        viewport: 768 × 1024),
        viewport: 1024 × 768),
        viewport: 1366 × 900),
        viewport: 1920 × 1080),
      ],
    },
    {
      category: '6. Funktionalitet',
      tests: [
        testVeckonavigering,
        testInställningsModal,
        testTemainställningar,
        testUtskriftPDF,
        testMobilNavigation,
      ],
    },
  ];

  runTests();
}
