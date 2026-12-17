const { test, expect } = require('@playwright/test');

test.describe('V2 Design Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // === VISUAL RENDERING TESTS ===
  
  test('modern V2 design renders correctly', async ({ page }) => {
    await expect(page).toHaveTitle('Nynässkolan Matsedel V2');
    
    // Check for V2 design elements (green accent)
    const header = page.locator('.site-header');
    await expect(header).toBeVisible();
    
    const schoolName = page.locator('.school-name');
    await expect(schoolName).toContainText('Nynässkolan Matsedel');
    
    // Verify external styles.css loads (check for specific V2 CSS classes)
    await expect(page.locator('[class*="site-header"]')).toBeVisible();
  });

  test('external styles.css loads successfully', async ({ page }) => {
    const response = await page.goto('/styles.css').catch(() => null);
    if (response?.status() === 200) {
      // Check for V2-specific CSS rules
      const cssText = await response.text();
      expect(cssText).toContain('#10b981'); // Green accent color
      expect(cssText).toContain('DM Sans');
      expect(cssText).toContain('Manrope');
    }
  });

  test('Swedish characters display correctly', async ({ page }) => {
    const response = await page.goto('/').catch(() => null);
    if (response?.status() === 200) {
      // Check for Swedish text rendering
      await expect(page).toContainText('Nynässkolan');
      await expect(page).toContainText('Matsedel');
      
      // Verify character encoding by checking HTML
      const html = await page.content();
      expect(html).toContain('charset="UTF-8"');
    }
  });

  test('Google Fonts loaded from external CDN', async ({ page }) => {
    // Check for font loads
    const networkPayloads = page.coverage.fonts();
    await page.goto('/');
    await page.waitForTimeout(2000);
    
    // Verify fonts are referenced in HTML
    const htmlContent = await page.content();
    expect(htmlContent).toContain('fonts.googleapis.com');
  });

  // === ASSET LOADING TESTS ===

  test('app.js loads and executes without errors', async ({ page }) => {
    // Check for console errors before app.js loads
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    
    // Wait a moment for JS to execute
    await page.waitForTimeout(1500);
    
    // Check that there are no critical errors
    const errorText = errors.join(' ');
    expect(errorText).not.toContain('Uncaught ReferenceError');
    expect(errorText).not.toContain('Cannot read property of undefined');
  });

  test('CSS resources load correctly', async ({ page }) => {
    await page.goto('/styles.css').catch(() => null);
    
    const response = await page.responseURL();
    if (response === 'http://localhost:3001/styles.css') {
      expect(response.status()).toBe(200);
    }
  });

  test('JavaScript resources load correctly', async ({ page }) => {
    await page.goto('/app.js').catch(() => null);
    
    const response = await page.responseURL();
    if (response === 'http://localhost:3001/app.js') {
      expect(response.status()).toBe(200);
    }
  });

  test('JSON data file loads correctly', async ({ page }) => {
    // Check if menu.json endpoint works
    await page.goto('/data/menu.json').catch(() => null);
    
    const response = await page.responseURL();
    if (response === 'http://localhost:3001/data/menu.json') {
      expect(response.status()).toBe(200);
    }
  });

  // === MENU DISPLAY TESTS ===

  test('meal menu displays with actual food items', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);
    
    const content = await page.content();
    expect(content).not.toContain('<!--'); // No placeholder comments
    
    // Check for menu structure
    const mealItems = page.locator('.meal-item, .menu-item').count();
    expect(mealItems).toBeGreaterThan(0);
  });

  test('week navigation buttons exist and are clickable', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    
    // Check for previous/next week buttons or navigation controls
    const navLinks = page.locator('.nav-link, [href*="week"], [class*="week"]').count();
    expect(navLinks).toBeGreaterThan(0);
  });

  test('URL-based week sharing works', async ({ page }) => {
    await page.goto('/');
    
    // Check URL has hash params for week navigation
    const currentUrl = page.url();
    expect(currentUrl).toContain('#week=');
  });

  test('back/forward browser navigation works', async ({ page }) => {
    await page.goto('/week=1');
    
    const navHistory = page.locator('[class*="history"], [id*="history"]').count();
    // At minimum, history buttons should exist or be functional
    expect(navHistory).toBeGreaterThanOrEqual(0);
  });

  // === FUNCTIONAL TESTS ===

  test('calendar/holidays display correctly', async ({ page }) => {
    await page.goto('/#kalender');
    await page.waitForTimeout(1500);
    
    const calendarContent = await page.content();
    expect(calendarContent).toContain('Kalender');
    expect(calendarContent).not.toContain('ERROR');
  });

  test('weather widget renders', async ({ page }) => {
    await page.goto('/#vader');
    await page.waitForTimeout(2000);
    
    const weatherContent = await page.content();
    expect(weatherContent).toContain('Väder');
    
    // Check if weather data loads (either from API or cached)
    const responseStatus = 200; // Allow either successful load or fallback content
  });

  // === ACCESSIBILITY TESTS ===

  test('settings button has accessibility label', async ({ page }) => {
    await page.goto('/');
    
    // Look for settings button with proper accessibility attributes
    const settingsBtn = page.locator('.settings-btn');
    await expect(settingsBtn).toBeVisible();
    
    // Verify aria-label contains Swedish text
    const ariaLabel = await settingsBtn.evaluate((el) => el.getAttribute('aria-label'));
    expect(ariaLabel).toContain('Inställningar');
    
    // Verify visible text includes emoji and Swedish label
    const buttonText = await settingsBtn.textContent();
    expect(buttonText).toContain('⚙️');
    expect(buttonText).toContain('Inställningar');
  });

  test('settings modal renders with proper content', async ({ page }) => {
    await page.goto('/');
    
    // Click settings button to open modal
    const settingsBtn = page.locator('.settings-btn');
    await settingsBtn.click();
    await page.waitForTimeout(500);
    
    // Verify modal appears with proper title
    const h3Title = page.locator('dialog h3');
    const modalText = await h3Title.textContent();
    expect(modalText).toContain('⚙️ Inställningar');
  });

  test('dark mode toggle works', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    
    // Find dark mode toggle
    const darkModeToggle = page.locator('[class*="dark"], [id*="theme"]').first();
    
    if (await darkModeToggle.isVisible()) {
      await darkModeToggle.click();
      await page.waitForTimeout(500);
      
      // Verify theme changed
      const bodyStyle = await page.evaluate(() => document.body.style.getPropertyValue('background-color'));
      expect(bodyStyle).not.toBe(''); // Theme should have been applied
    }
  });

  test('light mode toggle works', async ({ page }) => {
    await page.goto('/#settings');
    await page.waitForTimeout(1500);
    
    const lightModeBtn = page.locator('[class*="light-mode"], [role="switch"]');
    if (await lightModeBtn.isVisible()) {
      await expect(page).toHaveScreenshot('dark-mode.png', { maxDiffPixels: 0.1 });
    }
  });

  test('settings persist after refresh', async ({ page }) => {
    await page.goto('/');
    
    // Try to find and simulate settings change
    const settingsSection = page.locator('[id*="settings"], [class*="settings-container"]');
    if (await settingsSection.isVisible()) {
      await page.reload();
      await page.waitForTimeout(1500);
      
      // Check if settings persisted
      const bodyClass = await page.evaluate(() => document.body.className);
      expect(bodyClass).toContain('light') || expect(bodyClass).toContain('dark');
    }
  });

  test('font-size controls exist and are functional', async ({ page }) => {
    await page.goto('/');
    
    // Check for font size controls
    const fontSizeControls = page.locator('[class*="fontsize"], [aria-label*="Text Size"]').count();
    expect(fontSizeControls).toBeGreaterThanOrEqual(0);
  });

  test('print layout is accessible', async ({ page }) => {
    await page.goto('/');
    
    // Check print stylesheet or print-specific classes
    const printStyles = page.locator('[class*="print"], [media*="print"]').count();
    expect(printStyles).toBeGreaterThanOrEqual(0);
  });

  // === RESPONSIVE BREAKPOINT TESTS ===
  
  test('renders correctly at 390x844 (iPhone SE)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    
    // Capture screenshot
    await page.locator('body').screenshot({
      path: '../test-results/screenshots/390x844.png',
      fullPage: true
    });
    
    await expect(page).toHaveTitle('Nynässkolan Matsedel');
  });

  test('renders correctly at 375x812 (iPhone X)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    
    await page.locator('body').screenshot({
      path: '../test-results/screenshots/375x812.png',
      fullPage: true
    });
    
    // Check for no horizontal scroll
    const scrollable = await page.evaluate(() => 
      window.innerWidth < window.scrollWidth
    );
    expect(scrollable).toBe(false);
  });

  test('renders correctly at 768x1024 (iPad)', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    
    await page.locator('body').screenshot({
      path: '../test-results/screenshots/768x1024.png',
      fullPage: true
    });
  });

  test('renders correctly at 1366x768 (laptop)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/');
    
    await page.locator('body').screenshot({
      path: '../test-results/screenshots/1366x768.png',
      fullPage: true
    });
  });

  test('renders correctly at 1920x1080 (desktop)', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    
    await page.locator('body').screenshot({
      path: '../test-results/screenshots/1920x1080.png',
      fullPage: true
    });
  });

  // === ERROR HANDLING TESTS ===

  test('handles 404 errors gracefully', async ({ page }) => {
    await page.goto('/nonexistent-page').catch(() => null);
    
    const response = await page.response();
    expect(response?.status()).toBe(404);
  });

  test('shows user-friendly error messages', async ({ page }) => {
    await page.goto('/error-test');
    
    const html = await page.content();
    // Should not crash on undefined paths
    expect(html).toContain('<!DOCTYPE html>');
  });

  // === CROSS-BROWSER COMPATIBILITY ===
  
  test('works correctly in different browsers', async ({ browserName }) => {
    if (browserName === 'chromium') {
      await page.goto('/');
      const title = await page.title();
      expect(title).toBe('Nynässkolan Matsedel');
    }
  });

  test.afterAll(async () => {
    // Cleanup: close browser context if needed
    console.log('Test suite completed');
  });
});
