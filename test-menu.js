const { launch } = require('playwright');

(async () => {
  console.log('🧪 Testing menu display...');
  
  const browser = await launch({ headless: false }); // Not headless so we can see errors
  const page = await browser.newPage();
  
  try {
    // Navigate to the menu view
    console.log('\nNavigating to http://localhost:3001/#menu');
    await page.goto('http://localhost:3001/#menu', { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });
    
    // Wait for the page to render
    await page.waitForSelector('#menu-grid', { timeout: 5000 });
    
    // Get innerHTML of menu grid
    const menuGrid = page.locator('#menu-grid');
    const innerHTML = await menuGrid.innerText();
    
    console.log('\n=== Menu Grid Content ===');
    console.log(innerHTML);
    
    // Check if we have any content (not just error message)
    if (innerHTML.includes('Inga matdata')) {
      console.log('\n❌ ERROR: Menu still shows "Inga matdata" (no data)');
    } else if (innerHTML.length > 100 && !innerHTML.includes('fel vid laddning')) {
      console.log('\n✅ SUCCESS: Menu grid has content!');
      console.log(`Content length: ${innerHTML.length} chars`);
    } else {
      console.log('\n⚠️  Menu grid state unclear, checking for specific patterns...');
    }
    
    // Check browser console
    const consoleMessages = [];
    page.on('console', msg => {
      consoleMessages.push(msg.text());
    });
    
    // Wait a bit then check console
    await new Promise(r => setTimeout(r, 2000));
    
    if (consoleMessages.length > 0) {
      console.log('\n=== Console Messages ===');
      for (const msg of consoleMessages) {
        console.log(msg);
      }
    }
    
  } catch (error) {
    console.error('Error during test:', error.message);
  } finally {
    await browser.close();
    console.log('\n🧪 Test complete');
  }
})();
