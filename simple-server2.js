const http = require('http');
const fs = require('fs');
const path = require('path');

// Use hardcoded paths to avoid __dirname issues
const APP_DIR = 'C:/Users/Lucas/nynasskolan-matsedel-v2';

console.log('Simple server starting...');

const server = http.createServer((req, res) => {
  console.log('Request:', req.method, req.url);
  
  if (req.url === '/data/data.json') {
    const dataPath = APP_DIR + '/data/menu.json';
    
    fs.readFile(dataPath, 'utf8', (err, data) => {
      if (err) {
        console.error('Error reading file:', err);
        res.writeHead(500);
        res.end('Internal server error');
        return;
      }
      
      // Check for issues before sending
      const firstLine = data.split('\n')[0];
      const lastLine = data.split('\n').slice(-1)[0];
      console.log('First line:', firstLine.trim());
      console.log('Last line:', lastLine.trim());
      
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(data);
    });
    
  } else if (req.url === '/') {
    const indexPath = APP_DIR + '/index.html';
    fs.readFile(indexPath, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error: ' + err.message);
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(data);
    });
    
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(3001, '::1', () => {
  console.log('\\n=== SERVER RUNNING ===');
});

process.on('SIGTERM', () => {
  console.log('\\nShutting down...');
  process.exit(0);
});
