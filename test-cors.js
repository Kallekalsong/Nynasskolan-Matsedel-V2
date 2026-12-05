const http = require('http');

const url = new URL('https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv');

http.get(url, (res) => {
    console.log('Status:', res.statusCode);
    console.log('Headers:');
    for (const [key, value] of Object.entries(res.headers)) {
        console.log(`  ${key}: ${value}`);
    }
    
    let data = '';
    res.on('data', chunk => { data += chunk; });
    res.on('end', () => {
        console.log('\nContent-Type:', res.headers['content-type']);
        console.log('\nRSS Content (first 500 chars):');
        console.log(data.substring(0, 500));
    });
}).on('error', err => {
    console.error('Error:', err.message);
});
