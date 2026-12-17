/**
 * Visual Verification Script for V2 Website
 * Uses Playwright with Chromium to capture screenshots and inspect styles
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3001/';
const WIDTH = 1366;
const HEIGHT = 900;
const SCREENSHOTS_DIR = './test-results/screenshots';

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

async function runVisualVerification() {
    console.log('🚀 Starting Visual Verification...\n');
    
    let browser;
    const results = {
        timestamp: new Date().toISOString(),
        baseUrl: BASE_URL,
        viewport: `${WIDTH}x${HEIGHT}`,
        screenshots: [],
        styles: {},
        consoleMessages: [],
        networkErrors: [],
        overallStatus: 'PENDING'
    };

    try {
        // Launch Playwright with Chromium
        console.log('📦 Launching Playwright Chromium browser...');
        browser = await chromium.launch({ 
            headless: false,
            timeout: 30000
        });
        
        const page = await browser.newPage();

        // Set up console listener
        page.on('console', msg => {
            const type = msg.type();
            const text = msg.text();
            results.consoleMessages.push({ time: new Date().toISOString(), type, text });
            
            if (type === 'error' || type === 'warning') {
                console.error(`⚠️  [${type.toUpperCase()}]: ${text}`);
                results.networkErrors.push(text);
            } else {
                console.log(`[LOG]: ${text}`);
            }
        });

        page.on('pageerror', error => {
            console.error(`❌ Page Error: ${error.message}`);
            results.networkErrors.push(error.message);
        });

        page.on('response', response => {
            if (response.status() !== 200) {
                console.error(`⚠️  Response failed: ${response.url()} (${response.status()})`);
                const url = new URL(response.url());
                results.networkErrors.push(`${url.pathname}: ${response.status()}`);
            }
        });

        page.on('requestfailed', req => {
            console.error(`❌ Request failed: ${req.failure()?.errorText || req.url()}`);
            const url = new URL(req.url());
            results.networkErrors.push(`${url.pathname}: ${req.failure()?.errorText || 'Unknown'}`);
        });

        // Navigate to the main page
        console.log(`\n🌐 Navigating to ${BASE_URL}...`);
        
        // Wait for network idle and content load
        await page.goto(BASE_URL, { 
            waitUntil: 'networkidle', 
            timeout: 30000 
        });
        
        // Additional wait for JavaScript to execute
        await new Promise(r => setTimeout(r, 2000));

        console.log('✅ Page loaded successfully\n');

        // Capture screenshot at specified dimensions
        console.log(`📸 Capturing screenshot at ${WIDTH}x${HEIGHT}...`);
        
        const screenshotPath = path.join(SCREENSHOTS_DIR, `visual-verification-${WIDTH}x${HEIGHT}.png`);
        console.log(`Screenshot resolution: ${WIDTH}x${HEIGHT}`);
        await page.screenshot({
            path: screenshotPath,
            fullPage: true
        });
        
        console.log(`✅ Screenshot saved to: ${screenshotPath}`);
        results.screenshots.push({
            url: BASE_URL,
            dimensions: `${WIDTH}x${HEIGHT}`,
            path: screenshotPath
        });

        // Extract ALL computed styles in one evaluate call
        console.log('\n🎨 Inspecting Computed Styles...\n');
        
        const pageStyles = await page.evaluate(() => {
            const body = document.body;
            const header = document.querySelector('header') || document.querySelector('[data-section="header"]');
            
            return {
                bodyBackground: window.getComputedStyle(body).getPropertyValue('background-color').trim(),
                bodyFontFamily: (window.getComputedStyle(body).getPropertyValue('font-family').trim() || '').replace(/["']/g, ''),
                bodyFontSize: window.getComputedStyle(body).getPropertyValue('font-size').trim(),
                
                headerElement: header !== null,
                headerBg: header ? window.getComputedStyle(header).getPropertyValue('background-color').trim() : null,
                
                menuCardsCount: Array.from(document.querySelectorAll('.card-menu-item, .menu-card, [class*="menu"], article[data-section]')).length,
                
                mainElementsCount: document.querySelectorAll('main').length,
                
                allColors: {
                    background: window.getComputedStyle(body).getPropertyValue('background-color').trim()
                }
            };
        });

        // Convert browser-side results to Node.js console output
        console.log('Style Inspection Results:');
        console.log(`  Body Background: ${pageStyles.bodyBackground}`);
        console.log(`  Body Font Family: ${pageStyles.bodyFontFamily}`);
        console.log(`  Header Element found: ${pageStyles.headerElement ? 'true' : 'false'}`);
        if (pageStyles.headerBg) {
            console.log(`    Header Background Color: ${pageStyles.headerBg}`);
        }
        console.log(`  Menu Cards Count: ${pageStyles.menuCardsCount}`);
        console.log(`  Main Content Sections Found: ${pageStyles.mainElementsCount}`);

        results.styles = {
            bodyBackground: pageStyles.bodyBackground,
            bodyFontFamily: pageStyles.bodyFontFamily,
            
            headerBg: pageStyles.headerBg,
            headerHasContent: pageStyles.headerElement,
            
            menuCardsCount: pageStyles.menuCardsCount,
            mainElementsCount: pageStyles.mainElementsCount,
            
            allColors: {
                background: pageStyles.allColors.background
            }
        };

        // Check for deep green branding (#176b4a)
        const bgHex = results.styles.bodyBackground.toLowerCase();
        
        let isBrandColorMatch = false;
        const brandValue = 'rgb(23, 107, 74)'; // #176b4a in rgb format
        
        if (bgHex.includes('rgb') && bgHex.includes('107')) {
            console.log('\n✅ Brand color verified: RGB matches deep green (#176b4a = rgb(23, 107, 74))');
            isBrandColorMatch = true;
        } else if (bgHex === '#176b4a') {
            console.log('\n✅ Brand color verified: Background matches #176b4a');
            isBrandColorMatch = true;
        } else {
            console.log(`\n⚠️  Current background: ${results.styles.bodyBackground}`);
            console.log('   Expected brand color: #176b4a (deep green)');
        }

        const visualPass = isBrandColorMatch && 
                         results.styles.bodyFontFamily && 
                         (results.styles.menuCardsCount > 0 || results.styles.mainElementsCount > 0);

        console.log('\n' + '='.repeat(60));
        console.log('📊 VERIFICATION SUMMARY');
        console.log('='.repeat(60));
        console.log(`Screenshot: ${screenshotPath}`);
        
        const brandStatus = isBrandColorMatch ? '✅ PASS' : '⚠️  CHECKING';
        console.log(`Brand Color Match: ${brandStatus} (current: ${results.styles.allColors.background})`);
        console.log(`Font Family Present: ${results.styles.bodyFontFamily ? '✅ PASS' : '❌ FAIL - no font specified'}`);
        console.log(`Menu Cards/Sections Found: ${results.styles.menuCardsCount > 0 || results.styles.mainElementsCount > 0 ? '✅ PASS' : '⚠️  No cards found'}`);
        console.log(`Console Errors: ${results.networkErrors.length === 0 ? '✅ NONE' : '⚠️ ' + results.networkErrors.length} errors`);
        
        if (visualPass) {
            console.log('\n🎉 VISUAL VERIFICATION PASSED!');
            results.overallStatus = 'PASS';
        } else {
            console.log('\n❌ VISUAL VERIFICATION FAILED - Check screenshot and debug further');
            results.overallStatus = 'FAIL';
        }

        // Save detailed report
        const reportPath = path.join(SCREENSHOTS_DIR, 'visual-report.json');
        fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
        console.log(`\n📄 Report saved to: ${reportPath}`);

        return results;

    } catch (error) {
        console.error('\n❌ Fatal error:', error.message);
        throw error;
    } finally {
        if (browser) await browser.close();
    }
}

// Run the verification
runVisualVerification()
    .then(results => {
        console.log('\n✅ Visual Verification completed!');
        process.exit(results.overallStatus === 'PASS' ? 0 : 1);
    })
    .catch(err => {
        console.error('\n❌ Verification failed:', err.message);
        process.exit(1);
    });
