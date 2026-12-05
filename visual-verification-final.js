const { chromium } = require('playwright');

(async () => {
    console.log('🎨 Final Visual Verification for Nynässkolan Matsedel V2');
    console.log('=' .repeat(60));
    
    // Launch browser
    const browser = await chromium.launch();
    const page = await browser.newPage();
    
    // Test 1: Desktop viewport (1366x900)
    console.log('\n🖥️  Desktop Test (1366x900)');
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('http://localhost:3001/', { waitUntil: 'networkidle', timeout: 30000 });
    
    // Verify green background on desktop
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    console.log(`   Body background color: ${bodyBg}`);
    
    await page.screenshot({ 
        path: 'test-results/screenshots/final-desktop-1366x900.png',
        fullPage: false
    });
    console.log('   ✓ Desktop screenshot captured');
    
    // Check weather status
    const weatherStatus = await page.locator('text=Väder Gävle').textContent();
    console.log(`   Weather status: ${weatherStatus || 'loading'}`);
    
    // Test 2: Mobile viewport (390x844)
    console.log('\n📱 Mobile Test (390x844)');
    await page.setViewportSize({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
    await page.waitForTimeout(500); // Allow mobile UA headers to refresh
    
    const mobileBodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    console.log(`   Body background color: ${mobileBodyBg}`);
    
    await page.screenshot({ 
        path: 'test-results/screenshots/final-mobile-390x844.png',
        fullPage: false
    });
    console.log('   ✓ Mobile screenshot captured');
    
    // Final summary
    const hasGreenBackground = bodyBg === '#176b4a' || bodyBg.includes('#176b4a');
    const weatherLoaded = weatherStatus && !weatherStatus.includes('Laddar');
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 VERIFICATION SUMMARY:');
    console.log(`   ✓ Green brand color (#176b4a): ${hasGreenBackground ? 'YES' : 'NO'}`);
    console.log(`   ✓ Weather API loaded: ${weatherLoaded ? 'YES' : 'NO'}`);
    console.log(`   ✓ Desktop screenshot: test-results/screenshots/final-desktop-1366x900.png`);
    console.log(`   ✓ Mobile screenshot: test-results/screenshots/final-mobile-390x844.png`);
    
    if (hasGreenBackground && weatherLoaded) {
        console.log('\n✅ ALL TESTS PASSED');
    } else {
        console.log('\n⚠️  Some tests need attention - review screenshots');
    }
    
    await browser.close();
})();
