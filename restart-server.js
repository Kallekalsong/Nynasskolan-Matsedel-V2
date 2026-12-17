const { execSync } = require('child_process');
const path = require('path');

console.log('Finding and killing processes on port 3001...');

try {
  // Use PowerShell to kill node processes
  execSync('taskkill /F /IM node.exe', { encoding: 'utf-8', stdio: 'pipe' });
  console.log('Killed all node.exe processes');
} catch (e) {
  console.log('No existing node processes found, or already killed:', e.message);
}

// Wait briefly for port to be released  
setTimeout(() => {
  console.log('Starting server...');
  const serverPath = path.join(__dirname, 'server-final.js');
  execSync(`node "${serverPath}"`, { 
    stdio: 'inherit',
    cwd: __dirname
  });
}, 2500);
