const http = require('http');
const fs = require('fs');

console.log('=== Fetching current week data from server ===\n');

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/data/data.json?year=2026&week=49',
  method: 'GET'
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Content-Type:', res.headers['content-type']);
    
    try {
      const parsed = JSON.parse(data);
      console.log('\nParsed successfully!');
      console.log('Weeks length:', parsed.weeks?.length || 0);
      
      if (parsed.weeks && parsed.weeks[0]) {
        console.log('First week - year:', parsed.weeks[0].year, 'week:', parsed.weeks[0].week);
        
        if (parsed.weeks[0].days) {
          console.log('Days length:', parsed.weeks[0].days.length);
          
          const firstDay = parsed.weeks[0].days[0];
          console.log('\nFirst day date:', firstDay.date);
          console.log('First day meals:', typeof firstDay.meals);
          
          if (firstDay.meals) {
            const mandag = firstDay.meals.mandag;
            console.log('Has mandag?', !!mandag);
            
            if (mandag && typeof mandag === 'object') {
              console.log('Mandag has portionText?', !!(mandag.portionText && typeof mandag.portionText === 'string'));
              if (mandag.portionText) {
                console.log('Sample:', mandag.portionText.substring(0, 50));
              }
            } else if (typeof mandag === 'string') {
              console.log('ERROR: Mandag is a string (PowerShell corruption):', mandag);
            }
          }
        }
      }
    } catch (e) {
      console.error('\nJSON Parse error:', e.message);
      console.log('Raw response first 500 chars:');
      for (let i = 0; i < Math.min(500, data.length); i++) {
        process.stdout.write(data[i]);
      }
    }
  });
});

req.on('error', (e) => console.error('Error:', e.message));
req.end();
