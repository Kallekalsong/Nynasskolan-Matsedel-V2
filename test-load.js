const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Capture console messages
  page.on('console', msg => {
    console.log(`[Console]: ${msg.text()}`);
  });
  
  // Network requests interception
  page.on('response', async response => {
    const url = response.url();
    if (url.includes('/data/data.json')) {
      try {
        const body = await response.text();
        console.log('[Menu JSON Response]:');
        const parsed = JSON.parse(body);
        console.log(JSON.stringify(parsed, null, 2).substring(0, 500));
      } catch (e) {
        console.error('Failed to read response:', e.message);
      }
    }
  });
  
  // Navigate to the menu page
  console.log('Navigating to http://localhost:3001/#menu');
  await page.goto('http://localhost:3001/#menu', { waitUntil: 'networkidle' });
  
  // Wait for rendering
  await new Promise(r => setTimeout(r, 2000));
  
  // Get the visible menu grid content
  const menuGrid = await page.$('#menu-grid');
  if (menuGrid) {
    const gridText = await menuGrid.innerText();
    console.log('\n=== Menu Grid Content ===');
    console.log(gridText);
  } else {
    console.log('Menu grid element (#menu-grid) not found!');
    const content = await page.evaluate(() => window.appState?.menuData?.length || 'NOT LOADED');
    console.log('App state menu data length:', content);
  }
  
  // Get the appState values
  try {
    const year = await page.evaluate(() => window.appState?.currentYear || 'N/A');
    const week = await page.evaluate(() => window.appState?.currentWeek || 'N/A');
    console.log(`\nAppState - Current Year: ${year}, Week: ${week}`);
  } catch (e) {
    console.error('Error getting appState:', e.message);
  }
  
  // Take screenshot for debugging
  await page.screenshot({ path: 'debug-screenshot.png' });
  console.log('Screenshot saved to debug-screenshot.png');
  
  await browser.close();
})();
