const http = require('http');
const fs = require('fs');

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/data/data.json',
  method: 'GET'
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', chunk => { data += chunk; });
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Content-Type:', res.headers['content-type']);
    
    const rawData = data.substring(0, 500);
    console.log('\nRaw response preview:');
    console.log(rawData);
    
    try {
      const parsed = JSON.parse(data);
      console.log('\nParsed weeks length:', parsed.weeks ? parsed.weeks.length : 'NO WEEKS');
      
      if (parsed.weeks && parsed.weeks[0]) {
        console.log('First day object:', parsed.weeks[0].days[0]);
        console.log('Is string?:', typeof parsed.weeks[0].days[0] === 'string');
        
        // Check for PowerShell hashtable strings
        const hasPowerShell = data.includes('@{') || data.includes('meals=}');
        console.log('Has PowerShell markers?:', hasPowerShell);
      }
    } catch (e) {
      console.error('Parse error:', e.message);
    }
  });
});

req.on('error', (e) => console.error('Request error:', e));
req.end();
