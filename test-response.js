const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/data/data.json',
  method: 'GET'
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Content-Type:', res.headers['content-type']);
    
    // Check for PowerShell markers
    const hasPowerShell = data.includes('@{') || data.includes('meals=}') || /@\{/.test(data);
    console.log('Has PowerShell markers?', hasPowerShell);
    
    // Show first 500 chars
    console.log('\\nFirst 600 chars:');
    for (let i = 0; i < Math.min(600, data.length); i++) {
      process.stdout.write(data[i]);
    }
    console.log('...\\n');
    
    // Try parsing
    try {
      const parsed = JSON.parse(data);
      console.log('\\nParsed successfully!');
      console.log('Weeks length:', parsed.weeks ? parsed.weeks.length : 'NO WEEKS');
      
      if (parsed.weeks && parsed.weeks[0]) {
        const firstDay = parsed.weeks[0].days[0];
        console.log('First day type:', typeof firstDay);
        console.log('First day keys:', Object.keys(firstDay).join(', '));
        
        if (firstDay.meals) {
          const mandag = firstDay.meals.mandag;
          console.log('Has mandag?', !!mandag);
          if (mandag) {
            console.log('Mandag has portionText?', !!(mandag.portionText && typeof mandag.portionText === 'string'));
          }
        }
      }
      
    } catch (e) {
      console.error('\\nJSON Parse error:', e.message);
    }
  });
});

req.on('error', (e) => console.error('Error:', e.message));
req.end();
