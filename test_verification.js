// Test verification script for V2 redesign
const http = require('http');
const fs = require('fs');

const testUrl = 'http://localhost:3001/';

console.log('🚀 Testing Nynässkolan Matsedel V2 Redesign...\n');

http.get(testUrl, (res) => {
  let data = '';
  
  res.on('data', chunk => { data += chunk; });
  
  res.on('end', () => {
    console.log('✅ Server responded with status:', res.statusCode);
    
    // Check if index.html content is present
    if (data.includes('<link rel="stylesheet" href="styles.css">')) {
      console.log('✅ Using external styles.css (V2 design)');
    } else {
      console.log('⚠️  External CSS not found');
    }
    
    if (data.includes('<nav class="main-nav">')) {
      console.log('✅ Modern navigation detected');
    }
    
    // Save full HTML for inspection
    fs.writeFileSync('C:\\Users\\Lucas\\nynasskolan-matsedel-v2\\latest_load.html', data);
    console.log('📄 Full page saved to latest_load.html');
  });
}).on('error', (err) => {
  console.error('❌ Error:', err.message);
});
