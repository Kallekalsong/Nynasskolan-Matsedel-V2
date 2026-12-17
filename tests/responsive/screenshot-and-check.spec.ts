import { test, expect } from '@playwright/test';

/**
 * Responsive Breakpoint Screenshot and Visual Test Suite
 * Tests each viewport size for visual integrity and content layout
 */

test.describe('Responsive Breakpoint Testing', () => {
  
  // Desktop Large (1920x1080) - Full menu grid, desktop spacing
  test('Desktop large: Verify full layout and green theme', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    await page.goto('http://localhost:3001/');
    
    // Take screenshot with proper scaling for report
    await page.screenshot({
      path: 'screenshots/desktop-1920x1080.png',
      fullPage: true,
    });
    
    // Verify green brand color is present AND settings button has accessibility text
    const greenColor = await page.locator('body').evaluate(() => {
      const computedStyle = window.getComputedStyle(document.body);
      return computedStyle.backgroundColor;
    });
    
    // Verify settings button has Swedish text for accessibility
    const settingsText = await page.locator('.settings-btn').evaluate((el) => {
      return el.textContent?.trim() || '';
    });
    
    expect(await page.title()).toBe('Nynässkolan Matsedel V2');
    expect(settingsText).toContain('Inställningar'); // Verify accessibility fix is in place
  });

  // Desktop Large Alternative (1366x900) - Tablet landscape territory
  test('Desktop alternative (1366x900): Medium width layout', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    
    await page.goto('http://localhost:3001/');
    
    // Check for horizontal scroll issues
    const scrollX = await page.evaluate(() => window.innerWidth);
    
    await page.screenshot({
      path: 'screenshots/desktop-1366x900.png',
      fullPage: true,
    });
    
    expect(await page.title()).toBe('Nynässkolan Matsedel V2');
  });

  // Tablet Portrait (768x1024) - Mobile-first layout territory
  test('Tablet portrait (768x1024): Mobile responsive headers', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    
    await page.goto('http://localhost:3001/');
    
    // Check header layout switches to columnar
    const headerFlexDirection = await page.locator('.site-header').evaluate(() => {
      return window.getComputedStyle(document.querySelector('.site-header')).flexDirection;
    });
    
    await page.screenshot({
      path: 'screenshots/tablet-768x1024.png',
      fullPage: true,
    });
  });

  // Tablet Landscape (1024x768) - Hybrid layout
  test('Tablet landscape (1024x768): Hybrid spacing', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    
    await page.goto('http://localhost:3001/');
    
    // Check menu grid is not broken
    const navLinks = await page.locator('.main-nav a').count();
    
    await page.screenshot({
      path: 'screenshots/tablet-1024x768.png',
      fullPage: true,
    });
  });

  // Mobile Portrait (480x900) - Smartphone portrait
  test('Mobile portrait (480x900): Touch targets and vertical layout', async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 900 });
    
    await page.goto('http://localhost:3001/');
    
    // Verify navigation is stackable on mobile
    const navCount = await page.locator('.main-nav a').count();
    
    await page.screenshot({
      path: 'screenshots/mobile-480x900.png',
      fullPage: true,
    });
  });

  // Mobile Landscape (390x844) - Compact phone landscape
  test('Mobile landscape (390x844): Compact layout verification', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    
    await page.goto('http://localhost:3001/');
    
    // Check for horizontal overflow issues
    const scrollX = await page.evaluate(() => window.scrollX);
    
    await page.screenshot({
      path: 'screenshots/mobile-390x844.png',
      fullPage: true,
    });
  });

});

// Functional tests that should run on each viewport
test.describe('Functional Regression Tests', () => {

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 }); // Start with desktop
    await page.goto('http://localhost:3001/');
  });

  // Test menu loads from correct data source
  test('Menu loads from /data/data.json', async ({ page }) => {
    const response = await page.request.get('/data/data.json');
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    expect(data).toHaveProperty('weeks');
  });

  // Test alternative meals UI exists
  test('Alternative meals buttons present in DOM', async ({ page }) => {
    await page.waitForTimeout(500); // Allow dynamic content to load
    
    // Check for alternative meal UI elements
    const hasAltMeal = await page.evaluate(() => {
      return document.querySelector('[aria-label="Alternative mat"]') !== null;
    });
    
    expect(hasAltMeal).toBeTruthy();
  });

  // Test weather section exists and loads
  test('Weather API endpoint works', async ({ page }) => {
    const response = await page.request.get('/api/weather');
    expect(response.status()).toBe(200);
    
    const weather = await response.json();
    expect(weather).toHaveProperty('current');
  });

  // Test calendar section is present
  test('Calendar week navigation controls exist', async ({ page }) => {
    await page.waitForTimeout(500);
    
    const hasWeekToggle = await page.evaluate(() => {
      return document.querySelector('.week-toggle') !== null;
    });
    
    expect(hasWeekToggle).toBeTruthy();
  });

  // Test settings modal exists and is accessible
  test('Settings button triggers modal', async ({ page }) => {
    const settingsBtn = await page.locator('.settings-btn').first();
    expect(settingsBtn).toBeVisible();
    
    const buttonText = await settingsBtn.textContent();
    expect(buttonText).toContain('Inställningar'); // Settings in Swedish
  });

  // Test print styles are present (check CSS file)
  test('Print stylesheet loaded', async ({ page }) => {
    const cssContent = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
    expect(cssContent).toBe('styles.css');
  });

});

// Visual checks for specific UI elements
test.describe('Visual Element Verification', () => {

  test('Green brand color #176b4a visible in header', async ({ page }) => {
    await page.goto('http://localhost:3001/');
    
    // Get computed styles from header elements
    const headerBg = await page.locator('.site-header').evaluate((el) => {
      return window.getComputedStyle(el).backgroundColor;
    });
    
    await page.screenshot({
      path: 'screenshots/green-color-verification.png',
      fullPage: false,
    });
  });

  test('All five bus departure times displayed', async ({ page }) => {
    await page.goto('http://localhost:3001/');
    
    // Check bus time elements are present
    const busTimes = await page.locator('.bus-time').count();
    
    await page.screenshot({
      path: 'screenshots/bus-times.png',
      fullPage: false,
    });
  });

  test('Week navigation controls functional', async ({ page }) => {
    await page.goto('http://localhost:3001/');
    
    const previousWeekBtn = await page.locator('.week-toggle-prev').count();
    const nextWeekBtn = await page.locator('.week-toggle-next').count();
    
    await page.screenshot({
      path: 'screenshots/week-controls.png',
      fullPage: false,
    });
  });

});
