const http = require('http');
const fs = require('fs');
const path = require('path');

const __dirname = path.resolve(__dirname);

const server = http.createServer((req, res) => {
    console.log('ROUTE REQUEST:', req.method, req.url);
    
    // Handle requests to / or .html files from the current directory
    if (req.url === '/' || req.url.endsWith('.js')) {
        const urlParts = req.url.split('?')[0];
        let filePath;
        
        if (urlParts === '/' || urlParts === '') {
            filePath = path.join(__dirname, 'index.html');
        } else if (urlParts.endsWith('.js')) {
            filePath = path.join(__dirname, urlParts);
        } else {
            filePath = path.join(__dirname, 'index.html');
        }
        
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(500);
                res.end('Error: ' + err.message);
                return;
            }
            
            const jsPath = path.join(__dirname, 'app.js');
            fs.readFile(jsPath, (jsErr, jsData) => {
                if (jsErr) {
                    console.error('Error reading app.js:', jsErr.message);
                }
                
                let combined;
                if (!jsErr) {
                    const htmlStr = data.toString();
                    const jsStr = jsData.toString();
                    combined = htmlStr.replace('</head>', '<script>' + jsStr + '</script></head>');
                } else {
                    combined = data.toString();
                }
                
                res.writeHead(200, { 
                    'Content-Type': 'text/html; charset=utf-8',
                    'Access-Control-Allow-Origin': '*' 
                });
                res.end(combined);
            });
        });
    } else {
        // For other routes, return 404
        console.log('No matching route, returning 404');
        res.writeHead(404);
        res.end('Not found');
    }
});

server.listen(3001, '::1', () => {
    console.log('🚀 Frontend server running on http://localhost:3001/');
    console.log('   Serves index.html with app.js embedded');
});

console.log('This is a temporary server - for production use the original setup');
