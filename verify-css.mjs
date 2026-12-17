import { readFileSync } from 'fs';
import { createServer } from 'http';

const server = createServer((req, res) => {
  if (req.url === '/test') {
    try {
      const cssContent = readFileSync('styles.css', 'utf8');
      res.writeHead(200, {'Content-Type': 'text/plain'});
      res.end(`CSS Loaded Successfully!\n\nFirst line: ${cssContent.split('\n')[0]}\nLength: ${cssContent.length} chars`);
    } catch (err) {
      res.writeHead(500);
      res.end('Error: ' + err.message);
    }
  } else if (req.url === '/') {
    res.writeHead(404);
    res.end('Use /test endpoint');
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(3002, '::1', () => {
  console.log('Test server running on http://localhost:3002/test');
  console.log('Reading styles.css directly...');
  
  const cssContent = readFileSync('styles.css', 'utf8');
  console.log('\n=== CSS FILE VERIFIED ===');
  console.log('First 500 chars:', cssContent.substring(0, 500));
  console.log(`\nTotal length: ${cssContent.length} characters`);
  
  server.close();
});
