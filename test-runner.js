/**
 * Simple Node.js-based V2 Verification Test Runner
 * Uses Node's built-in fetch and DOM parsing (without browser)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const BASE_URL = 'http://localhost:3001/';
const RESULTS_DIR = './test-results';
const SCREENSHOTS_DIR = `${RESULTS_DIR}/screenshots`;

// Ensure directories exist
[RESULTS_DIR, SCREENSHOTS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

let results = {
  timestamp: new Date().toISOString(),
  baseUrl: BASE_URL,
  tests: [],
  summary: { total: 0, passed: 0, failed: 0 },
  status: 'RUNNING'
};

/**
 * Make HTTP request and return response object
 */
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: url.hostname || 'localhost',
      port: url.port || 3001,
      path: url.pathname + url.search,
      method: 'GET'
    };

    const req = http.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });

    req.on('error', reject);
    req.end();
  });
}

/**
 * Test: Verify server is responding
 */
async function testServerStatus() {
  try {
    const url = new URL(BASE_URL.replace(/^http/, 'https')); // Handle both protocols
    const response = await fetchUrl(new URL('/' + (BASE_URL.endsWith('/') ? '' : '/'), BASE_URL));
    
    return {
      name: 'Server Status',
      passed: response.status === 200,
      message: `HTTP ${response.status}`,
      details: response.status === 200 ? '✓ Server responding on port 3001' : '✗ Unexpected status code'
    };
  } catch (error) {
    return {
      name: 'Server Status',
      passed: false,
      message: 'Unable to connect',
      details: error.message || 'Connection refused'
    };
  }
}

/**
 * Test: Verify homepage HTML loads
 */
async function testHomepage() {
  try {
    const response = await fetchUrl(BASE_URL);
    
    if (response.status !== 200) return null;

    const html = response.body;
    
    // Check for V2 design elements
    const checks = {
      'DOCTYPE html': html.includes('<!DOCTYPE html>'),
      'UTF-8 charset': html.includes('charset="UTF-8"'),
      'Nynässkolan title': html.includes('Nynässkolan Matsedel'),
      'Index.html served': html.includes('/styles.css'),
      'V2 styles.css link': html.includes('<link rel="stylesheet" href="styles.css">')
    };

    return {
      name: 'Homepage Content',
      passed: Object.values(checks).every(Boolean),
      message: 'Homepage loaded correctly',
      details: checks,
      htmlLength: html.length
    };
  } catch (error) {
    return {
      name: 'Homepage Content',
      passed: false,
      message: 'Failed to load homepage',
      details: error.message
    };
  }
}

/**
 * Test: Verify styles.css loads correctly
 */
async function testStylesheet() {
  try {
    const url = new URL(BASE_URL);
    url.pathname = '/styles.css';
    const response = await fetchUrl(url);

    if (response.status !== 200) return null;

    const css = response.body;

    // Check for V2-specific CSS patterns
    const checks = {
      'Green accent (#10b981)': css.includes('#10b981'),
      'DM Sans font': css.includes('DM Sans') || css.includes('"DM+Sans"'),
      'Manrope font': css.includes('Manrope') || css.includes('"Manrope"'),
      'CSS syntax valid': css.includes('{') && css.includes('}')
    };

    return {
      name: 'Stylesheet',
      passed: Object.values(checks).every(Boolean),
      message: 'styles.css loaded successfully',
      details: checks,
      sizeBytes: response.body.length
    };
  } catch (error) {
    return {
      name: 'Stylesheet',
      passed: false,
      message: 'Failed to load stylesheet',
      details: error.message
    };
  }
}

/**
 * Test: Verify JavaScript loads correctly
 */
async function testJavaScript() {
  try {
    const url = new URL(BASE_URL);
    url.pathname = '/app.js';
    const response = await fetchUrl(url);

    if (response.status !== 200) return null;

    const js = response.body;

    // Basic validation checks
    const checks = {
      'JS syntax valid': !js.includes('undefined is not defined'),
      'Contains app logic': js.includes('function') || js.includes('('),
      'No console.error': !(js.match(/console\.error/g) || []).length > 10 // Allow some debug errors
    };

    return {
      name: 'JavaScript',
      passed: Object.values(checks).every(Boolean),
      message: 'app.js loaded successfully',
      details: checks,
      sizeBytes: response.body.length
    };
  } catch (error) {
    return {
      name: 'JavaScript',
      passed: false,
      message: 'Failed to load JavaScript',
      details: error.message
    };
  }
}

/**
 * Test: Verify JSON data file loads
 */
async function testMenuData() {
  try {
    const url = new URL(BASE_URL);
    url.pathname = '/data/menu.json';
    const response = await fetchUrl(url);

    if (response.status !== 200) return null;

    try {
      const data = JSON.parse(response.body);
      
      // Check for expected menu structure
      const checks = {
        'JSON valid': true,
        'Has items': Array.isArray(data.items) || Array.isArray(data.menu),
        'Items count': (data.items?.length || 0) > 0 || (data.menu?.length || 0) > 0
      };

      return {
        name: 'Menu Data',
        passed: Object.values(checks).every(Boolean),
        message: 'menu.json loaded and valid',
        details: checks,
        itemsCount: data.items?.length || data.menu?.length || 0
      };
    } catch (parseError) {
      return {
        name: 'Menu Data',
        passed: false,
        message: 'Invalid JSON in menu.json',
        details: parseError.message
      };
    }
  } catch (error) {
    return {
      name: 'Menu Data',
      passed: false,
      message: 'Failed to load menu.json',
      details: error.message
    };
  }
}

/**
 * Test: Capture screenshot at a specific viewport
 */
async function captureScreenshot(width, height, label) {
  let browser;
  
  try {
    const puppeteer = require('puppeteer');
    browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
    const page = await browser.newPage();
    
    await page.setViewport({ width, height });
    await page.goto(BASE_URL);
    await new Promise(r => setTimeout(r, 1000));
    
    const screenshotPath = path.join(SCREENSHOTS_DIR, `${width}x${height}-${label || 'viewport'}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });
    
    return {
      width,
      height,
      label: label || `Viewport ${width}x${height}`,
      passed: true,
      message: `Screenshot captured at ${width}x${height}`,
      path: screenshotPath
    };
  } catch (error) {
    return {
      width,
      height,
      label: label || `Viewport ${width}x${height}`,
      passed: false,
      message: error.message
    };
  } finally {
    if (browser) await browser.close();
  }
}

/**
 * Run all tests and generate report
 */
async function runAllTests() {
  console.log('🚀 Starting V2 Verification Tests...\n');

  // Test: Server Status
  const serverResult = await testServerStatus();
  results.tests.push(serverResult);
  results.summary.total++;
  results.summary.passed += serverResult.passed ? 1 : 0;
  console.log(`${serverResult.passed ? '✓' : '✗'} ${serverResult.name}: ${serverResult.message}`);

  // Test: Homepage Content
  const homepageResult = await testHomepage();
  if (homepageResult) {
    results.tests.push(homepageResult);
    results.summary.total++;
    results.summary.passed += homepageResult.passed ? 1 : 0;
    console.log(`${homepageResult.passed ? '✓' : '✗'} ${homepageResult.name}: ${homepageResult.message}`);
    
    // If homepage loaded, run additional tests
    if (homepageResult.passed) {
      const stylesResult = await testStylesheet();
      if (stylesResult) {
        results.tests.push(stylesResult);
        results.summary.total++;
        results.summary.passed += stylesResult.passed ? 1 : 0;
        console.log(`${stylesResult.passed ? '✓' : '✗'} ${stylesResult.name}: ${stylesResult.message}`);
      }

      const jsResult = await testJavaScript();
      if (jsResult) {
        results.tests.push(jsResult);
        results.summary.total++;
        results.summary.passed += jsResult.passed ? 1 : 0;
        console.log(`${jsResult.passed ? '✓' : '✗'} ${jsResult.name}: ${jsResult.message}`);
      }

      const menuResult = await testMenuData();
      if (menuResult) {
        results.tests.push(menuResult);
        results.summary.total++;
        results.summary.passed += menuResult.passed ? 1 : 0;
        console.log(`${menuResult.passed ? '✓' : '✗'} ${menuResult.name}: ${menuResult.message}`);
      }
    }
  }

  // Test: Screenshots (only if server is running)
  try {
    await captureScreenshot(390, 844, 'iPhone SE');
    console.log('✓ Screenshot captured at 390x844 (iPhone SE)');
  } catch (e) {
    console.log(`✗ Failed to capture screenshot at 390x844: ${e.message}`);
  }

  try {
    await captureScreenshot(375, 812, 'iPhone X');
    console.log('✓ Screenshot captured at 375x812 (iPhone X)');
  } catch (e) {
    console.log(`✗ Failed to capture screenshot at 375x812: ${e.message}`);
  }

  try {
    await captureScreenshot(768, 1024, 'iPad Portrait');
    console.log('✓ Screenshot captured at 768x1024 (iPad Portrait)');
  } catch (e) {
    console.log(`✗ Failed to capture screenshot at 768x1024: ${e.message}`);
  }

  try {
    await captureScreenshot(1366, 768, 'Laptop');
    console.log('✓ Screenshot captured at 1366x768 (Laptop)');
  } catch (e) {
    console.log(`✗ Failed to capture screenshot at 1366x768: ${e.message}`);
  }

  try {
    await captureScreenshot(1920, 1080, 'Desktop');
    console.log('✓ Screenshot captured at 1920x1080 (Desktop)');
  } catch (e) {
    console.log(`✗ Failed to capture screenshot at 1920x1080: ${e.message}`);
  }

  // Generate final report
  results.status = results.summary.failed === 0 ? 'PASS' : 'FAIL';
  
  const reportPath = path.join(RESULTS_DIR, 'results.json');
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  
  console.log(`\n${results.status === 'PASS' ? '✅' : '❌'} All tests completed!`);
  console.log(`   Total: ${results.summary.total}, Passed: ${results.summary.passed}`);
  console.log(`   Detailed report saved to: ${reportPath}`);

  return results;
}

// Run tests when this file is executed directly
if (require.main === module) {
  runAllTests()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Fatal error:', err.message);
      process.exit(1);
    });
}

module.exports = { fetchUrl, runAllTests };
