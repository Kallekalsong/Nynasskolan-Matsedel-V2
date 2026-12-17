const http = require('http');

console.log('=== Fetching current week data from server ===\n');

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
    
    try {
      const parsed = JSON.parse(data);
      
      if (parsed.weeks && parsed.weeks.length > 0) {
        console.log('\nWeeks available:');
        parsed.weeks.forEach(w => {
          console.log(`  Year ${w.year}, Week ${w.week} - Days: ${w.days?.length || 0}`);
          
          if (w.days && w.days.length > 0) {
            const firstDay = w.days[0];
            console.log(`    First day date: ${firstDay.date}`);
            
            const mandag = firstDay.meals?.mandag;
            console.log(`    Mandag type: ${typeof mandag || 'undefined'}`);
            
            if (mandag && typeof mandag === 'object') {
              console.log(`    Has portionText? ${!!mandag.portionText}`);
              if (mandag.portionText) {
                console.log(`    Sample: "${mandag.portionText.substring(0, 40)}..."`);
              }
            } else if (typeof mandag === 'string') {
              console.log('    ERROR: Mandag is corrupted string!');
            }
          }
        });
      }
    } catch (e) {
      console.error('\nJSON Parse error:', e.message);
    }
  });
});

req.on('error', (e) => console.error('Error:', e.message));
req.end();
