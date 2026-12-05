const fs = require('fs');

const menuPath = 'C:/Users/Lucas/nynasskolan-matsedel-v2/data/menu.json';

console.log('=== Reading menu.json ===\n');
const content = fs.readFileSync(menuPath, 'utf8');

// Check for markers
const hasPowerShell = /@\{/.test(content);
console.log('Has PowerShell hashtable markers:', hasPowerShell);

console.log('\n--- First 10 lines ---');
const lines = content.split('\n').slice(0, 10);
lines.forEach((line, i) => {
  console.log((i+1) + ': ' + line);
});

// Parse and check structure
try {
  const parsed = JSON.parse(content);
  console.log('\nJSON parsed OK');
  
  if (parsed.weeks && parsed.weeks.length > 0) {
    const firstWeek = parsed.weeks[0];
    console.log('First week - year:', firstWeek.year, 'week:', firstWeek.week);
    
    if (firstWeek.days && firstWeek.days.length > 0) {
      const firstDay = firstWeek.days[0];
      console.log('\nFirst day type:', typeof firstDay);
      console.log('First day keys:', Object.keys(firstDay));
      
      if (firstDay.meals) {
        console.log('Has meals object?', !!firstDay.meals);
        const mandag = firstDay.meals.mandag;
        console.log('Mandag type:', typeof mandag);
        
        if (mandag && typeof mandag === 'object') {
          console.log('Mandag keys:', Object.keys(mandag));
          if (mandag.portionText) {
            console.log('\nSample text:', mandag.portionText.substring(0, 40));
          }
        } else if (typeof mandag === 'string') {
          console.log('Mandag is a STRING! Content:', mandag);
        }
      }
    }
  }
} catch (e) {
  console.error('JSON Parse error:', e.message);
}
