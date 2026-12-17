import fetch from 'node-fetch';

const url = 'https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv';

console.log('Fetching RSS feed...');
const response = await fetch(url, { timeout: 15000 });

console.log('\n=== CORS Headers ===');
console.log('Access-Control-Allow-Origin:', response.headers.get('access-control-allow-origin'));
console.log('Content-Type:', response.headers.get('content-type'));
console.log('Status:', response.status);

if (response.ok) {
    const text = await response.text();
    console.log('\n=== RSS Content (first 600 chars) ===');
    console.log(text.substring(0, 600));
} else {
    console.error('\nError:', response.statusText);
}
