const http = require('http');

console.log('=== Quick Endpoint Tests ===\n');

// Check main endpoint
http.get('http://localhost:3001/', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        console.log('Main endpoint status:', res.statusCode);
        console.log('Response length:', data.length, 'bytes');
    });
}).on('error', err => {
    console.error('Main endpoint error:', err.message);
});

// Check /data/data.json endpoint
http.get('http://localhost:3001/data/data.json', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        console.log('\n/data/data.json status:', res.statusCode);
        if (res.statusCode === 200) {
            const json = JSON.parse(data);
            console.log('Menu weeks available:', json.map(w => `Week ${w.week} (${w.year})`).join(', '));
        } else {
            console.log('Response:', data.substring(0, 100));
        }
    });
}).on('error', err => {
    console.error('/data/data.json error:', err.message);
});

// Check /api/weather endpoint
http.get('http://localhost:3001/api/weather', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        console.log('\n/api/weather status:', res.statusCode);
        if (res.statusCode === 200) {
            const json = JSON.parse(data);
            console.log('Weather data loaded successfully');
            console.log('Current temp:', json.current?.temperature_2m || 'N/A');
        } else {
            console.log('Response:', data.substring(0, 100));
        }
    });
}).on('error', err => {
    console.error('/api/weather error:', err.message);
});

// Check /styles.css
http.get('http://localhost:3001/styles.css', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        console.log('\n/styles.css status:', res.statusCode);
    });
}).on('error', err => {
    console.error('/styles.css error:', err.message);
});

setTimeout(() => {
    console.log('\n=== Tests Complete ===');
    process.exit(0);
}, 5000);
