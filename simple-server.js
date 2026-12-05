const http = require('http');
const fs = require('fs');
const path = require('path');

const __dirname = __filename.replace('\\server-final.js', '');

console.log('Simple server starting...');

const server = http.createServer((req, res) => {
  console.log('Request:', req.method, req.url);
  
  if (req.url === '/data/data.json') {
    // Read the menu file and serve it EXACTLY as-is
    const dataPath = path.join(__dirname, 'data', 'menu.json');
    
    fs.readFile(dataPath, 'utf8', (err, data) => {
      if (err) {
        console.error('Error reading file:', err);
        res.writeHead(500);
        res.end('Internal server error: ' + err.message);
        return;
      }
      
      console.log('Serving menu.json - size:', data.length, 'bytes');
      
      // Send raw text with proper JSON headers
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(data);
    });
    
  } else if (req.url === '/') {
    const indexPath = path.join(__dirname, 'index.html');
    fs.readFile(indexPath, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error: ' + err.message);
        return;
      }
      
      console.log('Serving index.html');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(data);
    });
    
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(3001, '::1', () => {
  console.log('\\n=== SERVER RUNNING ON http://localhost:3001/ ===');
  console.log('Endpoints: /data/data.json, /');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\\nShutting down server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
