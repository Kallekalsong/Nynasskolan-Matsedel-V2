const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

// Get the directory where this file is located
const __dirname_main = path.resolve(__filename, '..');

const server = http.createServer((req, res) => {
    console.log('ROUTE REQUEST:', req.method, req.url);
    
    // Specific API endpoints MUST come first
    if (req.url === '/data/data.json') {
        const dataPath = path.join(__dirname_main, 'data', 'menu.json');
        try {
            const menuData = fs.readFileSync(dataPath, 'utf8');
            console.log('  → Serving /data/data.json from local file');
            res.writeHead(200, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(menuData);
        } catch (err) {
            console.log('  ✗ Error reading menu data:', err.message);
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Error: ' + err.message);
        }
    } else if (req.url === '/api/weather') {
        const weatherPath = path.join(__dirname_main, 'data', 'weather.json');
        try {
            const weatherData = fs.readFileSync(weatherPath, 'utf8');
            console.log('  → Serving /api/weather from local file');
            res.writeHead(200, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(weatherData);
        } catch (err) {
            console.log('  → Weather file not found, returning sample data');
            const sampleWeather = {
                current: { temperature_2m: 8 },
                daily: {
                    time: ['2027-11-04'],
                    temperature_2m_max: [10],
                    temperature_2m_min: [5]
                }
            };
            res.writeHead(200, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(JSON.stringify(sampleWeather));
        }
    } else if (req.url === '/') {
        // Serve index.html as the main entry point (V2 redesign)
        const htmlPath = path.join(__dirname_main, 'index.html');
        const jsPath = path.join(__dirname_main, 'app.js');
        
        const html = fs.readFileSync(htmlPath, 'utf8');
        const js = fs.readFileSync(jsPath, 'utf8');
        
        const combined = html.replace('</head>', '<script>' + js + '</script></head>');
        res.writeHead(200, { 
            'Content-Type': 'text/html; charset=utf-8',
            'Access-Control-Allow-Origin': '*' 
        });
        res.end(combined);
    } else if (req.url.endsWith('.css')) {
        const cssPath = path.join(__dirname_main, req.url.split('?')[0]);
        const cssData = fs.readFileSync(cssPath, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/css' });
        res.end(cssData);
    } else if (req.url.endsWith('.js')) {
        const jsPath = path.join(__dirname_main, req.url.split('?')[0]);
        const jsData = fs.readFileSync(jsPath, 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/javascript' });
        res.end(jsData);
    } else if (req.method === 'GET' && !req.url.startsWith('http')) {
        // RSS proxy endpoint - only after specific routes are checked
        // Fetch and serve the RSS feed via proxy
        const urlMatch = req.url.match(/^(\?[^?]*)/);
        
        // Skip if it looks like a file request or empty query
        if (!urlMatch || !urlMatch[1] || urlMatch[1].length < 5) {
            res.writeHead(404);
            res.end('Not found');
            return;
        }
        
        const encodedUrl = urlMatch[1];
        
        console.log('  → Proxying RSS feed to:', encodedUrl.substring(0, 60) + '...');
        
        https.get(encodedUrl, { timeout: 15000 }, (rssRes) => {
            let rssData = '';
            
            rssRes.on('data', chunk => { rssData += chunk; });
            
            rssRes.on('end', () => {
                res.writeHead(200, { 
                    'Content-Type': 'application/xml; charset=utf-8',
                    'Access-Control-Allow-Origin': '*' 
                });
                res.end(rssData);
            });
            
            rssRes.on('error', err => {
                console.log('  ✗ RSS fetch error:', err.message);
                res.writeHead(502, { 'Content-Type': 'text/plain' });
                res.end('Failed to fetch RSS feed: ' + err.message);
            });
        }).on('error', () => {
            res.writeHead(503, { 'Content-Type': 'text/plain' });
            res.end('Temporary server error');
        });
    } else {
        // Default 404 for everything else
        console.log('  → No matching route, returning 404');
        res.writeHead(404);
        res.end('Not found');
    }
});

server.listen(3000, '::1', () => {
    console.log('🚀 Server running on http://localhost:3000/');
    console.log('   API Endpoints: /data/data.json, /api/weather');
    console.log('   RSS Proxy: GET /<url-encoded-rss-url>');
    console.log('   Frontend should be served separately on port 3001');
});
