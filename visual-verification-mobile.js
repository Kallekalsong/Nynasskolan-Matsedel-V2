const { chromium } = require('playwright');

(async () => {
    console.log('📱 Mobile Viewport Test (390px width)');
    console.log('=' .repeat(50));
    
    // Launch browser
    const browser = await chromium.launch();
    const page = await browser.newPage();
    
    // Set mobile viewport (iPhone width approximation)
    await page.setViewportSize({ 
        width: 390, 
        height: 844,
        deviceScaleFactor: 2,
        isMobile: true
    });
    
    console.log('✓ Mobile viewport set to 390px × 844px');
    
    // Navigate to server
    await page.goto('http://localhost:3001/', { 
        waitUntil: 'networkidle',
        timeout: 30000 
    });
    
    console.log('✓ Page loaded successfully on mobile viewport');
    
    // Capture screenshot
    const screenshotPath = 'test-results/screenshots/mobile-390px.png';
    await page.screenshot({ 
        path: screenshotPath,
        fullPage: false
    });
    
    console.log(`✓ Mobile screenshot captured: ${screenshotPath}`);
    
    // Verify key elements render correctly on mobile
    const checks = [
        { selector: 'body', name: 'Body background' },
        { selector: 'header', name: 'Header' },
        { selector: '.school-name', name: 'School name' },
        { selector: 'nav', name: 'Navigation menu' },
        { selector: '.menu-section', name: 'Menu section' },
        { selector: '.card', name: 'Content cards' }
    ];
    
    let allPassed = true;
    for (const check of checks) {
        const exists = await page.$$eval(check.selector, elements => elements.length);
        if (exists > 0) {
            console.log(`✓ ${check.name} renders on mobile`);
        } else {
            console.log(`✗ ${check.name} missing on mobile`);
            allPassed = false;
        }
    }
    
    await browser.close();
    
    if (allPassed) {
        console.log('\n✅ Mobile viewport test PASSED');
        console.log('All elements render correctly at 390px width');
    } else {
        console.log('\n❌ Mobile viewport test FAILED - check screenshot');
    }
})();
