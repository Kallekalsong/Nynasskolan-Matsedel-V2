/**
 * Standalone Screenshot Tester for V2 Verification
 * Captures screenshots at various responsive breakpoints using Puppeteer
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3001/';
const SCREENSHOTS_DIR = './test-results/screenshots';

// Breakpoints to test
const BREAKPOINTS = [
  { width: 390, height: 844, name: 'iPhone SE' },
  { width: 375, height: 812, name: 'iPhone X' },
  { width: 375, height: 667, name: 'iPhone 8' },
  { width: 768, height: 1024, name: 'iPad Portrait' },
  { width: 834, height: 1112, name: 'iPad Pro 12.9' },
  { width: 1366, height: 768, name: 'Laptop' },
  { width: 1920, height: 1080, name: 'Desktop' }
];

async function runTests() {
  console.log('🚀 Starting V2 Screenshot Test Suite...\n');
  
  let browser;
  
  try {
    // Launch browser
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    const results = [];

    // Set initial viewport and capture base screenshot
    console.log('📸 Setting initial viewport...');
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto(BASE_URL);
    
    // Wait for page to fully load
    await new Promise(r => setTimeout(r, 3000));

    console.log('✅ Base page loaded\n');
    
    // Capture initial full-page screenshot (desktop)
    const desktopPath = path.join(SCREENSHOTS_DIR, '1920x1080-desktop.png');
    await page.screenshot({
      path: desktopPath,
      fullPage: true
    });
    console.log(`✅ Captured desktop screenshot → ${desktopPath}`);

    // Now test each breakpoint
    for (const bp of BREAKPOINTS) {
      try {
        console.log(`\n📱 Testing breakpoint: ${bp.width}x${bp.height} (${bp.name})...`);
        
        // Set viewport
        await page.setViewport({ width: bp.width, height: bp.height });
        
        // Navigate (same URL)
        await page.goto(BASE_URL, { waitUntil: 'networkidle2', timeout: 30000 });
        
        // Wait for dynamic content to load
        await new Promise(r => setTimeout(r, 2000));

        // Capture screenshot
        const screenshotPath = path.join(SCREENSHOTS_DIR, `${bp.width}x${bp.height}-${bp.name}.png`);
        await page.screenshot({
          path: screenshotPath,
          fullPage: true
        });

        console.log(`  ✅ ${screenshotPath}`);
        
        results.push({
          width: bp.width,
          height: bp.height,
          name: bp.name,
          passed: true,
          screenshot: screenshotPath
        });

      } catch (error) {
        console.error(`  ❌ ${bp.name} failed: ${error.message}`);
        results.push({
          width: bp.width,
          height: bp.height,
          name: bp.name,
          passed: false,
          error: error.message
        });
      }
    }

    // Generate test report
    console.log('\n' + '='.repeat(60));
    console.log('📊 Generating Test Report...');
    
    const reportPath = path.join(SCREENSHOTS_DIR, 'test-report.json');
    const report = {
      timestamp: new Date().toISOString(),
      baseUrl: BASE_URL,
      overallStatus: results.every(r => r.passed) ? 'PASS' : 'MIXED',
      tests: results,
      summary: {
        total: results.length,
        passed: results.filter(r => r.passed).length,
        failed: results.filter(r => !r.passed).length
      }
    };

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log(`✅ Report saved to: ${reportPath}`);

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('🎯 Test Summary');
    console.log('='.repeat(60));
    console.log(`Total tests: ${results.length}`);
    console.log(`Passed: ${results.filter(r => r.passed).length} ✅`);
    console.log(`Failed: ${results.filter(r => !r.passed).length} ❌`);
    
    if (report.overallStatus === 'PASS') {
      console.log('\n✅ All viewport tests passed!');
    } else {
      console.log('\n⚠️ Some tests failed. Review the detailed report.');
    }

    return results;

  } catch (error) {
    console.error('\n❌ Fatal error:', error.message);
    throw error;
  } finally {
    if (browser) await browser.close();
  }
}

// Run tests when executed directly
if (require.main === module) {
  runTests()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('\n❌ Tests failed:', err.message);
      process.exit(1);
    });
}

module.exports = { runTests };
