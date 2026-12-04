const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const __dirname_main = path.resolve(__filename, '..');

// Get menu data for the proxy endpoint
function getMenuData() {
    const dataPath = path.join(__dirname_main, 'data', 'menu.json');
    return fs.readFileSync(dataPath, 'utf8');
}

// Get weather data (or sample)
function getWeatherData() {
    const weatherPath = path.join(__dirname_main, 'data', 'weather.json');
    try {
        return fs.readFileSync(weatherPath, 'utf8');
    } catch {
        return JSON.stringify({
            current: { temperature_2m: 8 },
            daily: {
                time: ['2027-11-04'],
                temperature_2m_max: [10],
                temperature_2m_min: [5]
            }
        });
    }
}

const server = http.createServer((req, res) => {
    console.log('ROUTE REQUEST:', req.method, req.url);
    
    // API endpoint for menu data
    if (req.url === '/data/data.json') {
        const rawData = getMenuData();
        console.log('  → Serving /data/data.json');
        
        try {
            res.writeHead(200, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(rawData);
        } catch (err) {
            console.error('  ✗ Error serving menu.json:', err.message);
            res.writeHead(500, { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(JSON.stringify({ error: 'Failed to load menu data' }));
        }
    }
    // API endpoint for weather
    else if (req.url === '/api/weather') {
        const weatherData = getWeatherData();
        console.log('  → Serving /api/weather');
        res.writeHead(200, { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*' 
        });
        res.end(weatherData);
    }
    // Main entry point - serve app.html (V2 redesign with green theme)
    else if (req.url === '/' || req.url === '' || req.url === '#menu' || req.url.startsWith('#')) {
        try {
            const htmlPath = path.join(__dirname_main, 'app.html');
            
            const html = fs.readFileSync(htmlPath, 'utf8');
            
            res.writeHead(200, { 
                'Content-Type': 'text/html; charset=utf-8',
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(html);
        } catch (err) {
            console.error('  ✗ Error serving main:', err.message);
            res.writeHead(500);
            res.end('Error: ' + err.message);
        }
    }
    // Serve static files (CSS, JS, images, fonts, etc.)
    else {
        try {
            const staticPath = path.join(__dirname_main, req.url);
            
            if (!fs.existsSync(staticPath)) {
                console.log('  ✗ File not found:', req.url);
                res.writeHead(404);
                res.end('Not found');
                return;
            }
            
            const ext = path.extname(staticPath).toLowerCase();
            
            // Set appropriate content type based on file extension
            let contentType = 'text/plain';
            if (ext === '.css') contentType = 'text/css';
            else if (ext === '.js') contentType = 'application/javascript';
            else if (ext === '.png') contentType = 'image/png';
            else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
            else if (ext === '.gif') contentType = 'image/gif';
            else if (ext === '.svg') contentType = 'image/svg+xml';
            else if (ext === '.ico') contentType = 'image/x-icon';
            else if (ext === '.woff' || ext === '.woff2') contentType = 'font/woff';
            
            const content = fs.readFileSync(staticPath, 'utf8');
            
            console.log('  → Serving static file:', ext);
            
            res.writeHead(200, { 
                'Content-Type': contentType,
                'Access-Control-Allow-Origin': '*' 
            });
            res.end(content);
        } catch (err) {
            console.error('  ✗ Error serving static file:', err.message);
            res.writeHead(404);
            res.end('Not found');
        }
    }
});

server.listen(3001, '::1', () => {
    console.log('🚀 Server running on http://localhost:3001/');
    console.log('   API Endpoints: /data/data.json (returns {"weeks": [...]}), /api/weather');
    console.log('   RSS Proxy: GET /<url-encoded-rss-url>');
});

console.log('🚀 Frontend server ready on http://localhost:3001/');
